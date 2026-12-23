"""Local smoke test. Only Auth gets egress to fetch public Google discovery metadata."""
import json
import os
from pathlib import Path
import secrets
import runpy
import subprocess
import tempfile

here = Path(__file__).resolve().parent
root = here.parents[1]
docker = ["docker", "--context", "desktop-linux"]
project = "skully-test-" + secrets.token_hex(6)


def run(*args, data=None):
    return subprocess.run(
        [*docker, *args], text=True, input=data, check=True, stdout=subprocess.PIPE
    ).stdout.strip()


def check(condition, message):
    if not condition:
        raise SystemExit(message)


def smoke(folder):
    check(
        run(
            "context",
            "inspect",
            "desktop-linux",
            "--format",
            "{{.Endpoints.docker.Host}}",
        )
        == "unix://" + str(Path.home() / ".docker/run/docker.sock"),
        "Expected local Docker Desktop",
    )
    check(
        run(
            "image",
            "inspect",
            "skully-bones:app-008",
            "--format",
            "{{.Os}}/{{.Architecture}} {{.Config.User}}",
        )
        == "linux/amd64 node",
        "Wrong app image",
    )
    release = folder / "releases/app-008"
    release.mkdir(parents=True)
    config = release / "compose.yaml"
    config.write_bytes((here / "compose.yaml").read_bytes())
    keys = folder / "app-secrets"
    keys.mkdir()
    for role in ("game", "mail"):
        (keys / (role + ".env")).write_text(role.upper() + "_PASS=" + "a" * 64 + "\n")
    app = json.loads(
        run("compose", "-f", config, "--profile", "*", "config", "--format", "json")
    )
    check(
        app["name"] == "skully-bones-app"
        and app["networks"]["origin"]["internal"]
        and app["networks"]["backend"]["name"] == "skully-bones-prod_backend",
        "App isolation failed",
    )
    for name, limit, networks in [
        ("web", 384, {"backend", "origin"}),
        ("worker", 128, {"backend", "mail_egress"}),
        ("tunnel", 128, {"origin", "tunnel_egress"}),
    ]:
        service = app["services"][name]
        check(
            not service.get("ports")
            and not service.get("volumes")
            and service["read_only"]
            and int(service["mem_limit"]) == limit * 1024 * 1024
            and set(service["networks"]) == networks,
            "Unexpected service exposure or limits",
        )
    enabled_app = json.loads(
        run(
            "compose",
            "-f",
            config,
            "-f",
            here / "apple-web.yaml",
            "--profile",
            "*",
            "config",
            "--format",
            "json",
        )
    )
    for name in ("worker", "tunnel"):
        check(app["services"][name] == enabled_app["services"][name], "Changed " + name)
    check(
        app["services"]["web"]["environment"]["SKULLY_APPLE_SIGN_IN"] == "disabled",
        "Apple must default off",
    )
    enabled_web = enabled_app["services"]["web"]["environment"]
    check(
        enabled_web
        == {**app["services"]["web"]["environment"], "SKULLY_APPLE_SIGN_IN": "enabled"},
        "Unexpected Apple web settings",
    )
    base = ["compose", "-f", here.parent / "supabase/compose.yaml"]
    original = json.loads(run(*base, "config", "--format", "json"))
    merged = json.loads(
        run(*base, "-f", here / "auth.yaml", "config", "--format", "json")
    )
    for name in ("db", "rest", "gateway"):
        check(
            original["services"][name] == merged["services"][name],
            "Unexpected change to " + name,
        )
    enabled_auth = json.loads(
        run(
            *base,
            "-f",
            here / "auth.yaml",
            "-f",
            here / "apple.yaml",
            "config",
            "--format",
            "json"
        )
    )
    for name in ("db", "rest", "gateway"):
        check(
            original["services"][name] == enabled_auth["services"][name],
            "Changed " + name,
        )
    auth = merged["services"]["auth"]
    check(
        "GOTRUE_EXTERNAL_APPLE_ENABLED" not in auth["environment"],
        "Unexpected Apple default",
    )
    check(
        set(auth["networks"]) == {"backend", "auth_egress"} and not auth.get("ports"),
        "Auth isolation failed",
    )
    web = app["services"]["web"]
    for service in (auth, web):
        service["networks"] = ["isolated"]
        service["restart"] = "no"
        service["healthcheck"]["interval"] = "2s"
        service.pop("depends_on", None)
    auth["networks"].append("discovery")
    config.write_text(
        json.dumps(
            {
                "networks": {"isolated": {"internal": True}, "discovery": {}},
                "services": {
                    "db": {
                        "image": "postgres:17-alpine",
                        "environment": {"POSTGRES_PASSWORD": "testonly"},
                        "networks": ["isolated"],
                        "tmpfs": ["/var/lib/postgresql/data"],
                        "healthcheck": {
                            "test": [
                                "CMD",
                                "pg_isready",
                                "-h",
                                "127.0.0.1",
                                "-U",
                                "postgres",
                            ],
                            "interval": "2s",
                            "retries": 20,
                        },
                    },
                    "auth": auth,
                    "web": web,
                },
            }
        )
    )
    cmd = ["compose", "-p", project, "-f", config]

    def sql(statement):
        return run(
            *cmd,
            "exec",
            "-T",
            "db",
            "psql",
            "-XAt",
            "-v",
            "ON_ERROR_STOP=1",
            "-U",
            "postgres",
            data=statement
        )

    try:
        for name in ["db", "auth", "web"]:
            run(
                *cmd,
                "up",
                "--pull",
                "never",
                "--no-deps",
                "-d",
                "--wait",
                "--wait-timeout",
                "90",
                name
            )
            if name == "db":
                sql(
                    """CREATE ROLE supabase_auth_admin LOGIN PASSWORD 'testonly';
                CREATE SCHEMA auth AUTHORIZATION supabase_auth_admin;
                ALTER ROLE supabase_auth_admin SET search_path TO auth,public;
                CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;"""
                )
            if name == "auth":
                server = root / "server"
                entry = (server / "tables.sql").read_text()
                for line in entry.splitlines():
                    if line.startswith("\\ir "):
                        entry = entry.replace(line, (server / line[4:]).read_text())
                sql(entry)
                runtime = runpy.run_path(str(here / "ops"))
                sql(
                    runtime["login_sql"](
                        (server / "migrations/002_runtime.sql").read_text(),
                        {
                            role: {"game": "a", "reports": "b", "mail": "c"}[role] * 64
                            for role in ("game", "reports", "mail")
                        },
                    )
                )
                sql((server / "check.sql").read_text())
                check(
                    sql(
                        "SELECT count(*) FROM pg_roles WHERE rolname LIKE 'skully_%' AND rolcanlogin"
                    )
                    == "3",
                    "Login provisioning failed",
                )
        sql(
            "INSERT INTO auth.users(id) VALUES ('00000000-0000-4000-8000-000000000001');"
        )
        print(
            run(
                *cmd,
                "exec",
                "-T",
                "web",
                "node",
                "--input-type=module",
                "-",
                data="""
import http from 'node:http';
import assert from 'node:assert/strict';
const host='skullybonesgame.com';
async function request(path, payload) {
 return new Promise((resolve,reject)=>{
 const req=http.request({host:'127.0.0.1',port:3100,path,method:payload?'POST':'GET',
 headers:{host,origin:'https://'+host,...(payload?{'content-type':'application/json'}:{})}},res=>{
 let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve([res.statusCode,data]));
 });req.on('error',reject);req.end(payload && JSON.stringify(payload));
 });
}
const [homeStatus,home]=await request('/');
assert.equal(homeStatus,200);
assert.ok(home.includes('id="myCrew"'));
assert.ok(home.includes('https://skullybonesgame.com/skully-bones-share.jpg'));
for(const file of ['/favicon.svg','/favicon.ico','/apple-touch-icon.png','/skully-bones-share.jpg'])
  assert.equal((await request(file))[0],200);
assert.equal((await request('/apple-sign-in.png'))[0],200);
for(const file of ['/my-record.webp','/my-crew.webp','/crew-badges.webp','/skelly/ledger.webp'])
  assert.equal((await request(file))[0],200);
assert.equal((await request('/api/v1/crew'))[0],401);
assert.equal((await request('/api/v1/auth/apple',{}))[0],404);
assert.equal((await request('/admin'))[0],403);
assert.equal((await request('/api/v1/guests',{guestId:crypto.randomUUID()}))[0],201);
const [code,body]=await request('/api/v1/auth/google',{});
assert.equal(code,200);
const target=new URL(JSON.parse(body).url);
assert.equal(target.origin,'https://accounts.google.com');
assert.equal(target.searchParams.get('redirect_uri'),'https://'+host+'/auth/v1/callback');
import { pool,origin } from './server/production.mjs';
import { noteSignIn,notifyOwner } from './server/notifications.mjs';
process.env.REPORTS_PASS='b'.repeat(64);
process.env.MAIL_PASS='c'.repeat(64);
const game=pool('game'), reports=pool('reports'), a=pool('mail'), b=pool('mail');
const event={type:'signed-in',accountId:'00000000-0000-4000-8000-000000000001',provider:'google',at:new Date().toISOString()};
await Promise.all([noteSignIn(game,event),noteSignIn(game,event)]);
let count=0;
const deliver=async()=>{count++;return 'test-receipt'};
await Promise.all([notifyOwner(a,deliver,origin),notifyOwner(b,deliver,origin)]);
assert.equal(count,1);
assert.equal((await reports.query('SELECT sent_at FROM private.account_visits WHERE sent_at IS NOT NULL')).rowCount,1);
await assert.rejects(reports.query('SELECT * FROM game_login.sessions'),{code:'42501'});
await assert.rejects(a.query('SELECT * FROM private.players'),{code:'42501'});
await Promise.all([game.end(),reports.end(),a.end(),b.end()]);
console.log('Concurrent first login and mail claims, reporting and restricted roles passed');
console.log('AMD64 web, DB health, guest, owner denial and GoTrue Google redirect passed');
"""
            )
        )
        # Upgrade an existing Google session, then exercise both provider switches.
        sql(
            """INSERT INTO game_login.sessions VALUES
            ('old','00000000-0000-4000-8000-000000000001','dummy','dummy',now(),now())"""
        )
        sql((server / "migrations/003_session_provider.sql").read_text())
        # Run the same permission checks as the staged release against this DB.
        ready = runtime["crew_schema"]
        check(not ready(sql), "Unexpected pre-existing crew schema")
        sql((server / "migrations/004_crews.sql").read_text())
        check(not ready(sql), "Single-crew schema accepted")
        sql((server / "migrations/005_multi_crew.sql").read_text())
        check(ready(sql), "Check private crew grants")
        print("Migrations 004 and 005 and private crew grants passed")
        # Use the packaged code and separate PostgreSQL connections for a group invite.
        sql(
            """WITH accounts AS (
                INSERT INTO auth.users(id) SELECT gen_random_uuid() FROM generate_series(1,3)
                RETURNING id
            ) INSERT INTO private.players(auth_user_id,registered_at,display_name)
              SELECT id,now(),'Crew tester' FROM accounts"""
        )
        print(run(
            *cmd, "exec", "-T", "web", "node", "--input-type=module", "-",
            data="""
import assert from 'node:assert/strict';
import { pool } from './server/production.mjs';
import { store } from './server/app.mjs';
import { changeCrew, crewState } from './server/crews.ts';
const game=pool('game'), db=store(game);
try {
  const {rows}=await db.query("SELECT id FROM private.players WHERE display_name='Crew tester'");
  assert.equal(rows.length,3);
  const [sender,...friends]=rows.map(({id})=>({kind:'account', playerId:id}));
  const change=(owner,action,body)=>db.transaction(tx=>changeCrew(tx,owner,action,body));
  const {crew}=await change(sender,'create',{name:'Group',nickname:'Captain',avatar:0});
  const {code}=await change(sender,'invite',{crewId:crew.id});
  await Promise.all(friends.map((friend,i)=>
    change(friend,'join',{code,nickname:'Pirate '+i,avatar:i+1})));
  assert.equal((await crewState(db,sender)).crew.members.length,3);
  await change(sender,'revoke',{crewId:crew.id});
  await assert.rejects(change(sender,'preview',{code}),{statusCode:404});
  assert.equal((await crewState(db,friends[0])).crew.members.length,3);
  console.log('Concurrent group joins and link revocation passed');
} finally { await game.end(); }
"""
        ))
        check(
            sql("SELECT provider FROM game_login.sessions WHERE digest='old'")
            == "google",
            "Lost original Google session",
        )
        sql(
            """INSERT INTO game_login.sessions VALUES
            ('test','00000000-0000-4000-8000-000000000001','dummy','dummy',now(),now(),'apple')"""
        )
        stack = json.loads(config.read_text())
        original_env = {
            name: stack["services"][name]["environment"] for name in ("auth", "web")
        }

        def switch(name, environment):
            stack["services"][name]["environment"] = environment
            config.write_text(json.dumps(stack))
            run(
                *cmd,
                "up",
                "-d",
                "--no-deps",
                "--wait",
                "--wait-timeout",
                "90",
                "--pull",
                "never",
                name
            )

        probe = """
import assert from 'node:assert/strict';
import http from 'node:http';
const host = 'skullybonesgame.com';
for (const provider of ['google','apple']) {
  const response = await new Promise((resolve,reject)=>{
    const req=http.request({host:'127.0.0.1',port:3100,path:'/api/v1/auth/'+provider,
      method:'POST',headers:{host,origin:'https://'+host,'content-type':'application/json'}},res=>{
      let body='';res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve([res.statusCode,body]));
    });req.on('error',reject);req.end('{}');
  });
  if(provider==='apple' && process.env.SKULLY_APPLE_SIGN_IN!=='enabled'){
    assert.equal(response[0],404);continue;
  }
  assert.equal(response[0],200);
  const dest=new URL(JSON.parse(response[1]).url);
  assert.equal(dest.origin,provider==='apple'?'https://appleid.apple.com':'https://accounts.google.com');
  assert.equal(dest.searchParams.get('redirect_uri'),'https://'+host+'/auth/v1/callback');
  if (provider==='apple') {
    assert.equal(dest.searchParams.get('client_id'),'com.skullybonesgame.web');
    assert.equal(dest.searchParams.get('response_mode'),'form_post');
    assert.ok(dest.searchParams.get('state'));
  }
}
"""
        switch("auth", enabled_auth["services"]["auth"]["environment"])
        switch("web", enabled_web)
        run(*cmd, "exec", "-T", "web", "node", "--input-type=module", "-", data=probe)
        switch("web", original_env["web"])
        sql("DELETE FROM game_login.sessions WHERE provider='apple'")
        switch("auth", original_env["auth"])
        run(*cmd, "exec", "-T", "web", "node", "--input-type=module", "-", data=probe)
        check(
            sql("SELECT string_agg(digest, ',') FROM game_login.sessions") == "old",
            "Rollback changed Google sessions",
        )
        print("Migration 003, Google + Apple redirects and Google-only rollback passed")
    finally:
        run(*cmd, "down", "--timeout", "10")


if __name__ == "__main__":
    os.environ.update(
        POSTGRES_PASSWORD="testonly",
        JWT_SECRET="x" * 64,
        GOOGLE_ID="test.apps.googleusercontent.com",
        GOOGLE_SECRET="offline",
        APPLE_SERVICES_ID="com.skullybonesgame.web",
        APPLE_CLIENT_SECRET="offline",
    )
    with tempfile.TemporaryDirectory() as directory:
        smoke(Path(directory))
