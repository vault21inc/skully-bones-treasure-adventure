"""Tests deliberately use Compose config only. All daemon actions are simulated."""
import contextlib
import importlib.util
from importlib.machinery import SourceFileLoader
import io
import json
import os
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch
import package

loader = SourceFileLoader("ops", str(Path(__file__).with_name("ops")))
ops = importlib.util.module_from_spec(importlib.util.spec_from_loader("ops", loader))
loader.exec_module(ops)


class Operations(unittest.TestCase):
    """Verify deployment boundaries using temporary secrets and a fake Docker API."""

    def setUp(self):
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        self.root = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.stack.enter_context(patch.multiple(ops, ENV=self.root / ".env", BACKUPS=self.root))
        self.output = self.stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
        self.stack.enter_context(contextlib.redirect_stderr(io.StringIO()))

    def init(self):
        with patch.object(ops, "docker", return_value=""):
            ops.initialize()

    def test_compose_and_secret_isolation(self):
        self.init()
        original = ops.ENV.read_bytes()
        with self.assertRaises(FileExistsError):
            self.init()
        self.assertEqual(original, ops.ENV.read_bytes())
        self.assertNotIn(original.decode().split("=")[1][:64], self.output.getvalue())
        with patch.dict(
            os.environ, {"COMPOSE_PROJECT_NAME": ops.GE, "POSTGRES_PASSWORD": "external"}
        ):
            ops.validate()
            for drill, project in [(False, ops.PROD), (True, ops.DRILL)]:
                config = json.loads(
                    ops.compose("config", "--format", "json", drill=drill, read=True)
                )
                self.assertEqual(config["name"], project)
                self.assertEqual(config["volumes"]["pgdata"]["name"], project + "_pgdata")
                services = config["services"]
                self.assertEqual(
                    sum(int(s["mem_limit"]) for s in services.values()), 1408 * ops.MiB
                )
                self.assertNotIn("environment", services["gateway"])
                self.assertEqual(
                    services["db"]["environment"]["POSTGRES_PASSWORD"],
                    original.decode().splitlines()[0].split("=")[1],
                )
                self.assertTrue(
                    all(
                        s["networks"].keys() == {"backend"}
                        for k, s in services.items()
                        if k != "gateway"
                    )
                )
        ops.ENV.chmod(0o644)
        with self.assertRaises(SystemExit):
            ops.validate()

    def test_invalid_credentials_fail_closed(self):
        self.init()
        ops.ENV.write_text("POSTGRES_PASSWORD=\nJWT_SECRET=\n")
        with self.assertRaises(SystemExit):
            ops.validate()

    def test_reject_external_ports(self):
        self.init()
        config = json.loads(ops.compose("config", "--format", "json", read=True))
        config["services"]["gateway"]["ports"][0]["host_ip"] = "0.0.0.0"
        with patch.object(ops, "compose", return_value=json.dumps(config)), self.assertRaises(
            SystemExit
        ):
            ops.validate()

    def test_preflight_failure_never_stops_an_existing_service(self):
        with patch.object(ops, "compose", return_value="") as cmd, patch.object(
            ops, "preflight", side_effect=SystemExit("low RAM")
        ), self.assertRaises(SystemExit):
            ops.start()
        self.assertEqual([c.args[0] for c in cmd.call_args_list], ["ps"])

    def test_failed_check_stops_only_skully(self):
        with patch.object(ops, "docker", return_value="") as cmd, patch.object(
            ops, "preflight"
        ), patch.object(ops, "check", side_effect=SystemExit("unhealthy")), self.assertRaises(
            SystemExit
        ):
            ops.start()
        calls = [c.args for c in cmd.call_args_list if c.args[0] == "compose"]
        self.assertEqual([c[7] for c in calls], ["ps", "up", "stop"])
        self.assertTrue(all(c[2] == ops.PROD for c in calls))

    def test_backup_and_restore_boundaries(self):
        def mock(*args, **kwargs):
            if "pg_dump" in args:
                kwargs["stdout"].write(b"example archive")
            if "--list" in args:
                return "TABLE DATA auth users supabase_auth_admin"
            if "pg_restore" in args:
                self.assertEqual(kwargs["stdin"].read(), b"example archive")
            return ""

        with patch.object(ops, "resources"), patch.object(ops, "galaxy"), patch.object(
            ops, "docker", side_effect=mock
        ) as cmd:
            ops.backup()
            dump = next(self.root.glob("*.dump"))
            ops.restore(dump.name)
            writes = [
                c.args
                for c in cmd.call_args_list
                if "pg_restore" in c.args and "--list" not in c.args
            ]
            self.assertEqual(len(writes), 1)
            self.assertEqual(writes[0][2], ops.DRILL)
            with patch.object(ops, "docker", return_value=ops.DRILL + "_pgdata"), self.assertRaises(
                SystemExit
            ):
                ops.restore(dump.name)
            dump.write_bytes(b"corrupt")
            cmd.reset_mock()
            with self.assertRaises(SystemExit):
                ops.restore(dump.name)
            cmd.assert_not_called()
            with self.assertRaises(SystemExit):
                ops.restore("../bad.dump")

    def test_preflight_only_uses_inspection_and_internal_health(self):
        def fake(*args, **kwargs):
            if args[0] == "inspect":
                return "running" if args[-1].endswith("-backup-1") else "running healthy"
            if args[0] == "exec":
                self.assertEqual(args[-1], "http://api:3000/api/health")
                return '{"data":{"status":"ok","db":"ok"}}'
            if args[0] == "info":
                return "x86_64"
            if args[0] == "compose":
                self.assertEqual(args[1], "version")
            self.assertIn(args[0], ["version", "compose", "ps"])
            return ""

        with patch.object(ops, "docker", side_effect=fake), patch.object(
            ops, "resources"
        ) as resources, patch.object(ops.socket, "socket") as sock:
            ops.preflight()
            resources.assert_called_once_with(2400)
            sock.return_value.__enter__.return_value.bind.assert_called_once_with(
                ("127.0.0.1", 18080)
            )

    def test_bad_galaxy_health_blocks_start(self):
        with patch.object(ops, "docker", return_value="unhealthy"), self.assertRaises(SystemExit):
            ops.preflight()

    def test_restore_failure_stops_only_drill(self):
        dump = self.root / "20261222T043000Z.dump"
        dump.write_bytes(b"bad SQL")
        dump.with_suffix(".sha256").write_text(ops.digest(dump) + "  " + dump.name + "\n")

        def mock(*args, **kwargs):
            if "pg_restore" in args:
                raise RuntimeError("restore failed")
            return ""

        with patch.object(ops, "resources"), patch.object(ops, "galaxy"), patch.object(
            ops, "docker", side_effect=mock
        ) as cmd, self.assertRaises(RuntimeError):
            ops.restore(dump.name)
        last = cmd.call_args_list[-1].args
        self.assertEqual((last[2], last[7], last[-1]), (ops.DRILL, "stop", "db"))

    def test_release_allowlist(self):
        self.init()
        self.assertEqual(package.package(self.root), package.package(self.root))
        with tarfile.open(next(self.root.glob("*.tar.gz"))) as tar:
            self.assertEqual(
                {m.name for m in tar}, {package.VERSION + "/" + f for f in package.FILES}
            )
            self.assertTrue(all(m.isfile() and Path(m.name).name != ".env" for m in tar))
            self.assertEqual(tar.getmember(package.VERSION + "/ops").mode, 0o755)


if __name__ == "__main__":
    unittest.main()
