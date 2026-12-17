"""Rebuild only the first campaign's reference fixtures in temporary storage."""

import os
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
CURRENT = DOCS / "phase-1k/resistance"
DART = ["dart", f"--packages={ROOT / '.dart_tool/package_config.json'}"]


def run(args, cwd=ROOT):
    return subprocess.check_output(args, cwd=cwd)


def check_bytes(actual, reference):
    if actual != reference.read_bytes():
        raise ValueError(f"Reproduction mismatch: {reference.relative_to(ROOT)}")


def rebuild(work):
    engines = {}
    for size, phase in [(8, "1f"), (10, "1i"), (12, "1j")]:
        source = DOCS / f"phase-{phase}/search.cpp"
        binary = work / f"search-{size}"
        run([os.environ.get("CXX", "c++"), "-std=c++17", "-O3", source, "-o", binary])
        engines[size] = binary
        # A single-seed replay must agree with its row in the original range.
        batch = run([binary, "10"]).splitlines()
        if not batch:
            raise ValueError(f"No comparison candidates for {size}")
        seed = batch[-1].split()[0].decode()
        if run([binary, seed, "3", seed]).splitlines() != batch[-1:]:
            raise ValueError(f"Seed replay differs from range for {size}")

    def pack(folder, numbers, candidates, exporter, *args):
        dest = work / folder
        (dest / "levels").mkdir(parents=True)
        (dest / "traces").mkdir()
        (dest / "selected.txt").write_bytes(candidates)
        run([*DART, DOCS / exporter, *args], cwd=dest)
        for number in numbers:
            for kind in ("levels", "traces"):
                path = Path(kind) / f"level_{number:04}.json"
                check_bytes((dest / path).read_bytes(), DOCS / folder / path)
        print(f"{folder}: {len(numbers)} levels and proofs identical")

    pack("phase-0a", range(1, 4), run(["python3", "-B", DOCS / "phase-0a/experiment.py"]),
         "phase-0a/check.dart", "selected.txt")

    # The historical exporters require their complete seed lists. Only
    # compare the maps that still belong to the current campaign.
    def medium(seeds):
        return b"".join(run([engines[8], str(s), "3", str(s)]) for s in seeds)

    pack("phase-1f", [4], medium([28, 37, 2584, 46, 65, 383, 163]),
         "phase-1f/verify.dart", "selected.txt")
    pack("phase-1h", [5, 6], medium([8420, 18331, 389, 14280, 18710, 8559]),
         "phase-1f/verify.dart", "--phase-1h", "selected.txt")

    rows = []
    for number, line in enumerate((CURRENT / "selected.txt").read_text().splitlines(), 7):
        seed, grid, _ = line.split()
        size = {64: 8, 100: 10, 144: 12}[len(grid)]
        # Generator input, distinct from the minimum of the finished layout.
        minimum = "4" if number in (7, 14, 16) else "5"
        row = run([engines[size], seed, minimum, seed])
        if row != (line + "\n").encode():
            raise ValueError(f"Map {number}: candidate differs for seed {seed}, floor {minimum}")
        rows.append(row)
    pack("phase-1k/resistance", range(7, 26), b"".join(rows),
         "phase-1k/export.dart", "--resistant")

    report = run([*DART, DOCS / "phase-1h/check.dart", "--current", "--report"],
                 cwd=work / "phase-1h")
    check_bytes(report, CURRENT / "report.jsonl")
    print("All 25 selection reports identical")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="skully-replay-") as tmp:
        rebuild(Path(tmp))

