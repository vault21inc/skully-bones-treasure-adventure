"""Build a deterministic, secret-free transfer archive using only the standard library."""
from pathlib import Path
import hashlib
import gzip
import io
import tarfile

ROOT = Path(__file__).resolve().parent
VERSION = "private-001"
FILES = (
    "ops",
    "compose.yaml",
    "envoy.yaml",
    "init/roles.sql",
    "init/privileges.sql",
    ".env.example",
    "README.md",
)


def package(output):
    """Whitelist each payload file and normalize permissions, timestamps and ownership."""
    output.mkdir(exist_ok=True)
    path = output / ("skully-" + VERSION + ".tar.gz")
    payload = io.BytesIO()
    with tarfile.open(fileobj=payload, mode="w") as tar:
        for filename in FILES:
            source = ROOT / filename
            if source.is_symlink() or source.resolve() != source:
                raise ValueError("Refusing a symlink in the release")
            data = source.read_bytes()
            info = tarfile.TarInfo(VERSION + "/" + filename)
            info.size = len(data)
            info.mode = 0o755 if filename == "ops" else 0o644
            tar.addfile(info, io.BytesIO(data))
    path.write_bytes(gzip.compress(payload.getvalue(), mtime=0))
    checksum = hashlib.sha256(path.read_bytes()).hexdigest() + "  " + path.name + "\n"
    path.with_suffix(".gz.sha256").write_text(checksum)
    return checksum


if __name__ == "__main__":
    print(package(ROOT / "dist"), end="")
