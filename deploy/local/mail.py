"""Provision only the development notification login on Docker Desktop."""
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
file = base/'mail-db-password'
if not file.exists():
    with file.open('x') as out:
        out.write(secrets.token_hex(32))
password = file.read_text().strip()
if len(password)!=64 or not all(c in '0123456789abcdef' for c in password):
    raise SystemExit('Invalid local mail password')
sql = Path(__file__).with_name('mail.sql').read_text()
sql += f"""
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='skully_mail_local') THEN
 CREATE ROLE skully_mail_local LOGIN PASSWORD '{password}' IN ROLE skully_mail;
 END IF;
END $$;
"""
result = subprocess.run(docker+['exec','-i','skully-google-local-db-1','psql','-Xq','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True,env=env,stderr=subprocess.PIPE)
if result.returncode:
    raise SystemExit('Local mail setup failed. Check local PostgreSQL and game roles.')
print('Local mail role and queue ready.')
