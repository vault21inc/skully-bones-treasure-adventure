"""Exercise release guards without Docker, real secrets, or a network."""
import base64
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import runpy
import time
import unittest
from unittest.mock import Mock, patch

ops = runpy.run_path(str(Path(__file__).with_name("ops")))["action"].__globals__


def credentials(days=90):
    def encode(value):
        return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")

    now = int(time.time())
    header = encode(dict(alg="ES256", kid="ABCDE12345"))
    body = encode(
        dict(
            iss="8YF25K9B99",
            sub=ops["services_id"],
            aud="https://appleid.apple.com",
            iat=now - 86400,
            exp=now + days * 86400,
        )
    )
    return (
        "APPLE_SERVICES_ID="
        + ops["services_id"]
        + "\nAPPLE_GAME_ORIGIN="
        + ops["origin"]
        + "\nAPPLE_CLIENT_SECRET="
        + header
        + "."
        + body
        + "."
        + "x" * 86
    )


class AppleOps(unittest.TestCase):
    def test_missing_crew_schema_blocks_web_before_replacement(self):
        with patch.dict(
            ops, verify_image=Mock(), crew_schema=lambda: False,
            docker=Mock(side_effect=AssertionError),
        ), self.assertRaisesRegex(SystemExit, "migration 005"):
            ops["action"]("web")

    def test_existing_schema_is_checked_without_reapplying(self):
        statements = []
        def sql(statement):
            statements.append(statement)
            return "f" if "to_reg" in statement else "t"
        with patch.dict(
            ops, verify_image=Mock(), provider_schema=lambda: True, sql=sql,
            crew_schema=lambda: False,
        ), self.assertRaisesRegex(SystemExit, "migration 005"):
            ops["action"]("crew-migrate")
        self.assertTrue(all(query.startswith("SELECT") for query in statements))

    def test_crew_migrations_for_new_and_existing_databases(self):
        for fresh in (False, True):
            applied = []
            def sql(statement):
                if "to_regnamespace" in statement:
                    return "t" if fresh else "f"
                if not statement.startswith("SELECT"):
                    applied.append(statement)
                return "t"

            migrations = Path(__file__).resolve().parents[2] / "server/migrations"
            with patch.dict(
                ops, here=migrations, verify_image=Mock(), provider_schema=lambda: True,
                sql=sql, crew_schema=lambda: True,
            ), redirect_stdout(io.StringIO()):
                ops["action"]("crew-migrate")
            expected = ["004_crews.sql"] if fresh else []
            expected.append("005_multi_crew.sql")
            self.assertEqual(applied, [(migrations / name).read_text() for name in expected])

    def test_reject_bad_metadata(self):
        for value in (
            credentials(-1),
            credentials(190),
            credentials().replace("https://skully", "https://apple-test.skully"),
            credentials() + "\nOTHER=value",
            credentials().replace("com.skullybonesgame.web", "wrong"),
        ):
            with patch.dict(ops, read=lambda _: value), self.assertRaises(SystemExit):
                ops["apple_credentials"]()

    def test_renewal_warning_without_secret(self):
        output = io.StringIO()
        with patch.dict(ops, read=lambda _: credentials(25)), redirect_stdout(output):
            ops["apple_credentials"]()
        self.assertIn("Renew", output.getvalue())
        self.assertNotIn("xxxx", output.getvalue())

    def test_schema_required(self):
        for command in ("apple-web", "apple-auth"):
            with patch.dict(
                ops,
                read=lambda _: "",
                provider_schema=lambda: False,
                docker=Mock(side_effect=AssertionError),
            ), self.assertRaises(SystemExit):
                ops["action"](command)

    def test_mismatch_blocks_activation(self):
        with patch.dict(
            ops,
            provider_schema=lambda: True,
            apple_credentials=lambda: "new",
            start_web=Mock(side_effect=AssertionError),
            docker=lambda *a, **kw: json.dumps(
                [
                    {
                        "State": {"Health": {"Status": "healthy"}},
                        "Config": {
                            "Env": [
                                "GOTRUE_EXTERNAL_GOOGLE_ENABLED=true",
                                "GOTRUE_EXTERNAL_APPLE_ENABLED=true",
                                "GOTRUE_EXTERNAL_APPLE_CLIENT_ID=" + ops["services_id"],
                                "GOTRUE_EXTERNAL_APPLE_SECRET=old",
                                "GOTRUE_EXTERNAL_APPLE_REDIRECT_URI="
                                + ops["origin"]
                                + "/auth/v1/callback",
                            ]
                        },
                    }
                ]
            ),
        ), self.assertRaises(SystemExit):
            ops["action"]("apple-web")

    def test_rollback_order_and_scope(self):
        events = []

        def sql(statement):
            events.append(statement)
            return "t" if "EXISTS" in statement else "0"

        with patch.dict(
            ops,
            sql=sql,
            start_web=lambda files: events.append(files),
            configure_auth=lambda apple=False: events.append(apple),
        ):
            ops["action"]("apple-off")
        self.assertEqual(events[0], ops["app"])
        self.assertEqual(
            events[2], "DELETE FROM game_login.sessions WHERE provider='apple'"
        )
        self.assertIn("count(*)", events[3])
        self.assertIs(events[-1], False)


if __name__ == "__main__":
    unittest.main()
