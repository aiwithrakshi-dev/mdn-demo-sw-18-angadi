#!/usr/bin/env python3
# Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus
"""Inspect completed draft exports without approving release or overwriting original QA."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

root = Path(__file__).resolve().parents[2]
folder = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'film/output-verified-paths'
evidence = root / 'film/qa-evidence/corrected-draft'
evidence.mkdir(parents=True, exist_ok=True)

def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True)

def faststart(file):
    data = file.read_bytes()
    # Locate top-level MP4 boxes, not text occurrences within compressed payloads.
    offset, positions = 0, {}
    while offset + 8 <= len(data):
        size = int.from_bytes(data[offset:offset+4], 'big')
        kind = data[offset+4:offset+8].decode('ascii', errors='replace')
        if size == 1:
            size = int.from_bytes(data[offset+8:offset+16], 'big')
        elif size == 0:
            size = len(data) - offset
        if size < 8:
            break
        positions.setdefault(kind, offset)
        offset += size
    return positions.get('moov', float('inf')) < positions.get('mdat', -1)

files = [folder / 'angadi-product-film-1080p.mp4', folder / 'angadi-product-film-720p.mp4', folder / 'angadi-product-film-1080p.webm'] + sorted((folder / 'clips').glob('*.mp4'))
if len(files) != 11 or any(not f.exists() for f in files):
    raise SystemExit('Completed master exports and eight intro/feature clips are required.')
media = []
for file in files:
    probe = json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(file)]).stdout)
    media.append({'path': str(file.relative_to(root)), 'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(), 'faststart': faststart(file) if file.suffix == '.mp4' else None, 'probe': probe})
    print('Probed', file.name, flush=True)
master = files[0]
loud = run(['ffmpeg', '-hide_banner', '-i', str(master), '-af', 'loudnorm=I=-16.5:TP=-2:LRA=7:print_format=json', '-f', 'null', '-']).stderr
(evidence / 'loudness.txt').write_text(loud)
measurement = json.loads(re.findall(r'\{\s*"input_i"[\s\S]*?\}', loud)[-1])
# Input values describe the actual file; output values are hypothetical filter output.
loudness = {'integratedLUFS': float(measurement['input_i']), 'truePeakDBTP': float(measurement['input_tp']), 'rangeLU': float(measurement['input_lra'])}
loudness['withinTarget'] = -17 <= loudness['integratedLUFS'] <= -16 and loudness['truePeakDBTP'] <= -1.5
for second in [10, 25, 40, 54, 67, 80, 93, 106, 118]:
    run(['ffmpeg', '-v', 'error', '-y', '-ss', str(second), '-i', str(master), '-frames:v', '1', str(evidence / f'frame-{second:03}s.png')])
for second in [25, 54, 93, 118]:
    run(['ffmpeg', '-v', 'error', '-y', '-ss', str(second), '-i', str(files[1]), '-frames:v', '1', str(evidence / f'720p-{second:03}s.png')])
result = {'status': 'DRAFT_NOT_RELEASE_APPROVED', 'scope': 'Media properties, actual loudness and representative exported frames only; not whole-film sync, WER, OCR or feature acceptance.', 'media': media, 'loudness': loudness, 'originalQA': 'film/QA.md remains historical and unchanged', 'releaseApproved': False}
(root / 'film/corrected-draft-results.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(loudness), flush=True)
