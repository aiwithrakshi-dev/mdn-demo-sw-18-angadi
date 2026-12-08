#!/usr/bin/env python3
# Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus
"""Package requested handoff artifacts, never secrets or release approval."""
from pathlib import Path
import hashlib
import json
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
out = root.parent / 'angadi-delivery'
out.mkdir(exist_ok=True)
credit = 'Angadi\nDesign & developed by mydesignnexus — https://www.mydesignnexus.in/\nWhatsApp Contact: +91 8861 241984\nAll demo buyer/shop data is fictional.\n'
draft = 'DRAFT ONLY — NOT RELEASE APPROVED\nNo publication has occurred. These files do not close the UI, feature, film sync or deployed acceptance gates. See film/coverage.md, film/QA.md, film/CORRECTED_DRAFT_QA.md and docs/OUTSTANDING.md.\n'
manifest = {'releaseApproved': False, 'published': False, 'checkpoint': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip(), 'archives': []}

def archive(name, paths, readme=None):
    target = out / name
    count = 0
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        z.writestr('CREDITS.txt', credit)
        if readme:
            z.writestr('READ-ME-FIRST.txt', readme)
        for p in sorted(set(paths)):
            if p.is_file():
                z.write(p, str(p.relative_to(root)))
                count += 1
    record = {'file': str(target), 'bytes': target.stat().st_size, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'files': count}
    manifest['archives'].append(record)
    print(json.dumps(record), flush=True)

names = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=root).decode().split('\0')
source = [root / name for name in names if name and name not in {'.env', 'docs/audit-order.json', 'docs/flow-order-token.txt', 'docs/flow-smoke.json'}]
archive('angadi-source-and-docs.zip', source, 'UNPUBLISHED ENGINEERING HANDOFF\nOpen docs/HANDOFF.md first. Setup and demo credentials are in README.md. This source snapshot is not a production-readiness claim.\n')
archive('angadi-phone-and-desktop-captures.zip', list((root / 'docs/screenshots').glob('*.png')), 'Fictional demo screenshot evidence. These captures do not establish exhaustive UI or accessibility acceptance.\n')
folder = root / 'film/output-verified-paths'
required = [folder / name for name in ['angadi-product-film-1080p.mp4', 'angadi-product-film-720p.mp4', 'angadi-product-film-1080p.webm', 'poster.webp', 'captions.en.vtt', 'chapters.vtt', 'transcript.md']]
required += sorted((folder / 'clips').glob('*.mp4'))
if len(required) != 15 or not all(p.is_file() for p in required):
    raise SystemExit('Refusing incomplete draft media archive: require all exports and eight clips.')
required += [root / 'film' / name for name in ['README.md', 'coverage.md', 'SYNC_REPORT.md', 'QA.md', 'CORRECTED_DRAFT_QA.md', 'corrected-draft-results.json', 'script.json', 'timeline.json']]
archive('angadi-film-CORRECTED-DRAFT-not-approved.zip', required, draft)
assets = list((root / 'film/audio').glob('*')) + list((root / 'film/public').rglob('*'))
archive('angadi-film-production-assets.zip', assets, draft + '\nRaw Manus chapter voice files and real-app recordings for reproducibility. There are nine chapter WAVs, not the required eighteen beat WAVs. Private session state and recorder logs are intentionally omitted.\n')
(out / 'delivery-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
