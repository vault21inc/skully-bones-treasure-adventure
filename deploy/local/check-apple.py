"""Check the pinned GoTrue Apple redirect using disposable local containers.
Only public provider discovery needs egress. Never follow the redirect or use real keys.
"""
import base64
import hashlib
import http.client
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
from urllib.parse import urlencode, urlsplit, parse_qs

here = Path(__file__).resolve().parent
origin = "https://game.example.invalid"
project = "skully-apple-test-" + secrets.token_hex(6)
env = dict(PATH=os.environ["PATH"], HOME=os.environ["HOME"],
           DB_PASS="testonly", AUTH_PASS="testonly", JWT_SECRET=secrets.token_hex(32),
           GOOGLE_ID="unused", GOOGLE_SECRET="unused",
           APPLE_SERVICES_ID="invalid.example.game.web",
           APPLE_CLIENT_SECRET="simulation", APPLE_GAME_ORIGIN=origin)


def docker(*args, data=None):
    """Use only the local Docker Desktop socket and synthetic test settings."""
    return subprocess.run(["docker", "--context", "desktop-linux", *args],
                          input=data, env=env, check=True, text=True,
                          stdout=subprocess.PIPE).stdout.strip()


def check(directory):
    """Use a temporary Compose project with memory-only data and a random loopback port."""
    socket = docker("context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}")
    if socket != "unix://" + str(Path.home() / ".docker/run/docker.sock"):
        raise SystemExit("Expected local Docker Desktop")
    config = json.loads(docker("compose", "--env-file", "/dev/null",
                               "-f", here/"compose.yaml", "-f", here/"apple.yaml",
                               "config", "--format", "json"))
    db, auth = (config["services"][key] for key in ("db", "auth"))
    auth["environment"].update(GOTRUE_EXTERNAL_GOOGLE_ENABLED="false",
                               API_EXTERNAL_URL=origin+"/auth/v1", GOTRUE_SITE_URL=origin,
                               GOTRUE_URI_ALLOW_LIST=origin+"/api/v1/auth/callback")
    for service in [db, auth]:
        for key in ["ports", "volumes", "networks", "depends_on"]:
            service.pop(key, None)
        service["healthcheck"]["interval"] = "2s"
    db["tmpfs"] = ["/var/lib/postgresql/data"]
    auth["ports"] = ["127.0.0.1::9999"]
    file = Path(directory)/"compose.json"
    file.write_text(json.dumps({"services": {"auth": auth, "db": db}}))
    cmd = ["compose", "-p", project, "-f", file]
    try:
        docker(*cmd, "up", "-d", "--pull", "never", "--wait", "--wait-timeout", "60", "db")
        docker(*cmd, "exec", "-T", "db", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1",
               data="""CREATE ROLE supabase_auth_admin LOGIN PASSWORD 'testonly';
               CREATE SCHEMA auth AUTHORIZATION supabase_auth_admin;
               ALTER ROLE supabase_auth_admin SET search_path TO auth,public;
               CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;""")
        docker(*cmd, "up", "-d", "--pull", "never", "--wait", "--wait-timeout", "60", "auth")
        address = docker(*cmd, "port", "auth", "9999")
        host, port = address.rsplit(":", 1)
        if host != "127.0.0.1":
            raise SystemExit("Expected a loopback port")
        connection = http.client.HTTPConnection(host, int(port), timeout=15)
        callback = origin+"/api/v1/auth/callback"
        challenge = base64.urlsafe_b64encode(hashlib.sha256(secrets.token_bytes(32)).digest()).decode().rstrip("=")
        query = urlencode(dict(provider="apple", redirect_to=callback, scopes="email name",
                               code_challenge=challenge, code_challenge_method="s256"))
        connection.request("GET", "/authorize?"+query, headers={"Referer": callback})
        response = connection.getresponse()
        url = urlsplit(response.getheader("location", ""))
        fields = parse_qs(url.query)
        if (response.status not in (302, 303) or url.scheme != "https"
                or url.netloc != "appleid.apple.com" or url.path != "/auth/authorize"
                or fields.get("response_mode") != ["form_post"] or not fields.get("state")
                or fields.get("client_id") != [env["APPLE_SERVICES_ID"]]
                or fields.get("redirect_uri") != [origin+"/auth/v1/callback"]):
            raise SystemExit(f"Unexpected Apple redirect (HTTP {response.status})")
        print("Pinned GoTrue Apple redirect, Services ID, form_post, state and return URL passed")
    finally:
        docker(*cmd, "down", "--timeout", "10")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        check(folder)
