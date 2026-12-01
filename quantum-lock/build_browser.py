"""Regenerate the shipped browser engine from the authoritative Python source."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "generated"


def main():
    OUTPUT.mkdir(exist_ok=True)
    subprocess.run([sys.executable, "-m", "transcrypt", "-b", "-n", "-p", ".none",
                    "-od", str(OUTPUT), str(ROOT / "engine.py")], check=True)
    # The compiler project file contains machine-specific paths; it is not a web asset.
    for path in OUTPUT.glob("*.project"):
        path.unlink()
    print("Browser engine built. Commit the generated .js files with engine.py.")


if __name__ == "__main__":
    main()
