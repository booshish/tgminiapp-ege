"""Private, resumable OCR of user-supplied scans; never imports or publishes tasks.
Dependencies: PyMuPDF and Tesseract with Russian traineddata. Output must stay
outside the repository: OCR is untrusted working material, not reviewed content.
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

import fitz

PART_NAMES = ["1-OGE-2027_36var-2.pdf", "1-OGE-2027_36var-3.pdf",
              "1-OGE-2027_36var-4.pdf", "1-OGE-2027_36var-5.pdf"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--attachments", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--tessdata", type=Path, required=True)
    parser.add_argument("--workers", type=int, default=3)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    output = args.output.resolve()
    if output == root or root in output.parents:
        raise SystemExit("Protected source OCR must not be written into the repository")
    output.mkdir(parents=True, exist_ok=True)
    parts = []
    paths = []
    jobs = []
    for part, name in enumerate(PART_NAMES, 1):
        candidates = list(args.attachments.rglob(name))
        if len(candidates) != 1:
            raise SystemExit(f"Expected exactly one attachment {name}, got {len(candidates)}")
        path = candidates[0]
        paths.append(path)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        with fitz.open(path) as doc:
            count = len(doc)
        parts.append({"part":part, "file":name, "sha256":digest, "pages":count})
        for page in range(count):
            jobs.append((part, path, digest, page))
    manifest = {"schemaVersion":1, "kind":"private-unreviewed-ocr", "parts":parts}
    manifest_path = output / "manifest.json"
    if manifest_path.exists() and json.loads(manifest_path.read_text()) != manifest:
        raise SystemExit("Source changed: choose a different OCR output directory")
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    boundaries = []
    for i, (left, right) in enumerate(zip(paths, paths[1:]), 1):
        with fitz.open(left) as a, fitz.open(right) as b:
            left_hash = hashlib.sha256(a[-1].get_pixmap(dpi=72).samples).hexdigest()
            right_hash = hashlib.sha256(b[0].get_pixmap(dpi=72).samples).hexdigest()
        boundaries.append({"leftPart":i,"leftPage":parts[i-1]["pages"],"rightPart":i+1,
                           "rightPage":1,"method":"rgb-pixel-sha256-at-72dpi",
                           "leftHash":left_hash,"rightHash":right_hash,"identical":left_hash==right_hash})
    (output/"boundary-review.json").write_text(json.dumps(boundaries, indent=2))

    def extract(job):
        part, path, digest, page = job
        stem = f"part{part}-p{page+1:03d}"
        target = output / f"{stem}.txt"
        if target.exists() and (output / f"{stem}.tsv").exists():
            return stem, "cached"
        with tempfile.TemporaryDirectory(prefix="oge36-ocr-") as temp:
            image = Path(temp) / "page.png"
            with fitz.open(path) as doc:
                doc[page].get_pixmap(dpi=180).save(image)
            result = subprocess.run(["tesseract", str(image), str(Path(temp)/"ocr"),
                                     "--tessdata-dir", str(args.tessdata), "-l", "rus", "--psm", "3",
                                     "-c", "tessedit_create_txt=1", "-c", "tessedit_create_tsv=1"],
                                    capture_output=True, text=True, env={**os.environ,"OMP_THREAD_LIMIT":"1"})
            if result.returncode:
                raise RuntimeError(f"{stem}: {result.stderr[:300]}")
            for suffix in ["tsv", "txt"]:
                staged = output / f"{stem}.{suffix}.tmp"
                staged.write_bytes((Path(temp)/f"ocr.{suffix}").read_bytes())
                staged.replace(output/f"{stem}.{suffix}")
        return stem, "ocr"

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        for i, (stem, status) in enumerate(pool.map(extract, jobs), 1):
            print(f"{i}/{len(jobs)} {stem} {status}", flush=True)


if __name__ == "__main__":
    main()
