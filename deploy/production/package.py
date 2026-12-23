"""Build, rehearse and export one local AMD64 release. No registry push or SSH."""
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile

here = Path(__file__).resolve().parent
root = here.parents[1]
docker = ["docker", "--context", "desktop-linux"]
tag = "skully-bones:app-006"
output = here / "dist/skully-app-006.tar.gz"


def inspect(*args):
    return subprocess.check_output([*docker, *args], text=True).strip()


def package():
    if inspect(
        "context", "inspect", "desktop-linux", "--format", "{{.Endpoints.docker.Host}}"
    ) != "unix://" + str(Path.home() / ".docker/run/docker.sock"):
        sys.exit("Expected local Docker Desktop")
    if output.exists() or Path(str(output) + ".sha256").exists():
        sys.exit("Existing release. Preserve it and choose a new version.")
    subprocess.run([sys.executable, "-B", here / "test_apple_ops.py"], check=True)
    subprocess.run(
        [
            *docker,
            "build",
            "--platform",
            "linux/amd64",
            "--provenance=false",
            "-t",
            tag,
            "-f",
            here / "Dockerfile",
            root,
        ],
        check=True,
    )
    image = inspect("image", "inspect", tag, "-f", "{{.Id}}")
    subprocess.run([sys.executable, "-B", here / "rehearse.py"], check=True)
    output.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as directory:
        release = Path(directory) / "app-006"
        release.mkdir()
        for source in [
            here / name
            for name in (
                "compose.yaml",
                "auth.yaml",
                "apple.yaml",
                "apple-web.yaml",
                "ops",
            )
        ] + [
            root / "server/migrations/002_runtime.sql",
            root / "server/migrations/003_session_provider.sql",
            root / "server/migrations/004_crews.sql",
            root / "server/migrations/005_multi_crew.sql",
            root / "server/check.sql",
        ]:
            if source.is_symlink() or not source.is_file():
                sys.exit("Unexpected release input")
            shutil.copy(source, release / source.name)
        shutil.copy(here / "upgrade.md", release / "README.md")
        (release / "image.id").write_text(image + "\n")
        subprocess.run(
            [*docker, "image", "save", "-o", release / "image.tar", tag], check=True
        )
        if image != inspect("image", "inspect", tag, "-f", "{{.Id}}"):
            sys.exit("Image changed during packaging")
        archive = Path(directory) / output.name
        with tarfile.open(archive, "w:gz", compresslevel=3) as tar:
            tar.add(release, arcname="app-006")
        with archive.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        archive.rename(output)
        Path(str(output) + ".sha256").write_text(digest + "  " + output.name + "\n")
        print(output, digest)


if __name__ == "__main__":
    package()
