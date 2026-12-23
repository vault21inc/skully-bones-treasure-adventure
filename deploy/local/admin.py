"""Provision only the development reporting login on Docker Desktop."""
import os
import secrets
import subprocess
from pathlib import Path

base = Path.home()/'.skully-bones'/'google-local'
env = {k:v for k,v in os.environ.items() if not k.startswith('DOCKER_')}
docker = ['docker','--context','desktop-linux']
host = subprocess.check_output(docker+['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}'],text=True,env=env).strip()
if host != 'unix://'+str(Path.home()/'.docker/run/docker.sock'):
    raise SystemExit('Expected local Docker Desktop socket')
os.umask(0o077)
file = base/'reports-db-password'
if not file.exists():
    with file.open('x') as out:
        out.write(secrets.token_hex(32))
password = file.read_text().strip()
if len(password)!=64 or not all(c in '0123456789abcdef' for c in password):
    raise SystemExit('Invalid local reporting password')
sql = Path(__file__).with_name('admin.sql').read_text()
sql += f"""
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='skully_reports_local') THEN
 CREATE ROLE skully_reports_local LOGIN PASSWORD '{password}' IN ROLE skully_reports;
 END IF;
END $$;
"""
sql += """
ALTER ROLE skully_reports_local SET default_transaction_read_only=on;
SELECT DISTINCT u.id FROM auth.users u
 JOIN auth.identities i ON i.user_id=u.id AND i.provider='google'
 JOIN private.players p ON p.auth_user_id=u.id AND p.status='active'
 JOIN private.account_visits v ON v.account_id=u.id AND v.provider='google'
 WHERE u.email_confirmed_at IS NOT NULL AND lower(u.email)=lower(:'owner')
 AND lower(v.verified_email)=lower(:'owner');
"""
import sys
import uuid
if len(sys.argv)!=2:
    raise SystemExit('Supply the verified owner email once to pin the local UUID')
result = subprocess.run(docker+['exec','-i','skully-google-local-db-1','psql','-XqAt','-v','ON_ERROR_STOP=1','-v','owner='+sys.argv[1],'-U','postgres','-d','postgres'],input=sql,text=True,env=env,capture_output=True)
if result.returncode:
    raise SystemExit('Check local schema and run mail:setup first')
try:
    owner=str(uuid.UUID(result.stdout.strip()))
except ValueError:
    raise SystemExit('Expected exactly one verified Google owner')
pin=base/'admin-uuid'
if not pin.exists():
    with pin.open('x') as out:
        out.write(owner)
if pin.read_text().strip()!=owner:
    raise SystemExit('Refusing to change an existing owner')
print('Local administrator pinned. Reporting login is read only.')
