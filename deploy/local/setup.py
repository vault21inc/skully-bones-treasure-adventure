"""Start only the isolated local database and Google Auth. Never use remote Docker contexts."""
import json
import os
import secrets
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
base = Path.home()/'.skully-bones'/'google-local'
os.umask(0o077)
base.mkdir(mode=0o700,parents=True,exist_ok=True)
credentials = base/'development.json'
if not credentials.exists():
    candidates = list(root.glob('client_secret_*.apps.googleusercontent.com.json'))
    candidates = [p for p in candidates if json.loads(p.read_text()).get('web',{}).get('redirect_uris') == ['http://127.0.0.1:54324/auth/v1/callback']]
    if len(candidates)!=1:
        sys.exit('Provide the development credential at '+str(credentials))
    with credentials.open('xb') as file:
        file.write(candidates[0].read_bytes())
web=json.loads(credentials.read_text())['web']
if web['project_id']!='skully-bones-game' or web['redirect_uris']!=['http://127.0.0.1:54324/auth/v1/callback'] or not web.get('client_secret'):
    sys.exit('Expected the Skully Bones development web credential')
keys=base/'keys.json'
if not keys.exists():
    with keys.open('x') as file:
        json.dump({k:secrets.token_hex(32) for k in ('DB_PASS','AUTH_PASS','GAME_PASS','JWT_SECRET')},file)
values=json.loads(keys.read_text())
environment={k:v for k,v in os.environ.items() if not k.startswith(('DOCKER_','COMPOSE_'))}
environment.update(values,GOOGLE_ID=web['client_id'],GOOGLE_SECRET=web['client_secret'])
context=['docker','--context','desktop-linux']
host=subprocess.check_output(context+['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'],text=True,env=environment).strip()
if host!='unix://'+str(Path.home()/'.docker/run/docker.sock'):
    sys.exit('Expected local Docker Desktop socket')
command=context+['compose','--env-file','/dev/null','-f',str(root/'deploy/local/compose.yaml'),'-p','skully-google-local']

def compose(*args,sql=None):
    """Pass secrets only via environment or stdin to the isolated project."""
    return subprocess.run(command+list(args),env=environment,input=sql,text=True,check=True,stdout=subprocess.PIPE if sql else None).stdout

def query(sql):
    """Run fixed initialization SQL inside the local database only."""
    return compose('exec','-T','db','psql','-XAt','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres',sql=sql).strip()

if sys.argv[1:]==['stop']:
    compose('stop')
    sys.exit()
if sys.argv[1:]:
    sys.exit('Expected no arguments or stop')
compose('up','-d','--wait','db')
if query("SELECT to_regnamespace('auth') IS NULL")=='t':
    query(f"""BEGIN;
    CREATE ROLE supabase_auth_admin LOGIN PASSWORD '{values['AUTH_PASS']}';
    CREATE SCHEMA auth AUTHORIZATION supabase_auth_admin;
    ALTER ROLE supabase_auth_admin SET search_path TO auth, public;
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE ROLE skully_local LOGIN PASSWORD '{values['GAME_PASS']}';
    COMMIT;""")
compose('up','-d','--wait','--wait-timeout','65','auth')
if query("SELECT to_regclass('auth.users') IS NULL")=='t':
    sys.exit('Auth migration incomplete')
if query("SELECT to_regnamespace('private') IS NULL")=='t':
    sql=(root/'server/tables.sql').read_text()
    for line in sql.splitlines():
        if line.startswith('\\ir '):
            sql=sql.replace(line,(root/'server'/line[4:]).read_text())
    roles=(root/'tests/runtime-roles.sql').read_text()
    query(sql.replace('\nCOMMIT;', '\n'+roles+'\nGRANT skully_game TO skully_local;\nCOMMIT;'))
query((root/'server/check.sql').read_text())
if query("SELECT to_regnamespace('game_crew') IS NULL")=='t':
    query((root/'server/migrations/004_crews.sql').read_text())
if query("SELECT to_regclass('game_crew.memberships') IS NULL")=='t':
    query((root/'server/migrations/005_multi_crew.sql').read_text())
query((root/"deploy/local/sessions.sql").read_text())
print('Local Auth and Skully schema ready.')
