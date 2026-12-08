#!/usr/bin/env python3
# Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus
"""Build measured audio-first timing artifacts from local Manus STT JSON files."""
from __future__ import annotations

import glob
import json
import os
import re
import subprocess
from pathlib import Path

FILM = Path(__file__).resolve().parents[1]
AUDIO = FILM / "audio"
TMP = FILM / "tmp-measured-audio"
TMP.mkdir(exist_ok=True)

# Authored chapter order. The latest word-granularity STT JSON is selected below.
CHAPTERS = [
    ("01-introduction", [1]),
    ("02-storefront", [1]),
    ("03-reply-kit", [1]),
    ("04-checkout-whatsapp", [1]),
    ("05-pay-confirm", [1]),
    ("06-order-board", [1]),
    ("07-labels-tracking", [1]),
    ("08-repeat-buyers", [1]),
    ("09-outro", [1]),
]
GAP = 0.6
MIN_FEATURE_SECONDS = 11.0


def latest_stt(chapter_id: str) -> Path:
    files = sorted(AUDIO.glob(f"{chapter_id}_transcription_*.json"))
    if not files:
        raise FileNotFoundError(f"No STT JSON found for {chapter_id}")
    return files[-1]


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        text=True,
    )
    return float(out.strip())


def run(args: list[str]) -> None:
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)


def ts(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def vtt_ts(seconds: float) -> str:
    return ts(seconds)


script = json.loads((FILM / "script.json").read_text())
source_rows = []
abs_time = 0.0
measured_chapters = []
caption_rows = []
chapter_rows = []
concat_parts: list[Path] = []

for chapter, (chapter_id, _) in zip(script["chapters"], CHAPTERS):
    assert chapter["id"] == chapter_id
    source = AUDIO / f"{chapter_id}.wav"
    stt_path = latest_stt(chapter_id)
    stt = json.loads(stt_path.read_text())
    segments = stt.get("segments", [])
    words = stt.get("words", [])
    if not segments or not words:
        raise ValueError(f"No timestamped segments in {stt_path}")
    first = float(words[0]["start"])
    last = float(words[-1]["end"])
    raw_duration = ffprobe_duration(source)
    speech_duration = last - first
    visual_duration = speech_duration if chapter["kind"] in ("introduction", "outro") else max(MIN_FEATURE_SECONDS, speech_duration)
    chapter_start = abs_time
    chapter_end = chapter_start + visual_duration

    trimmed = TMP / f"{chapter_id}-speech-48k.wav"
    # STT first/last timestamps are the measured speech envelope. Keep only that envelope.
    run(["ffmpeg", "-y", "-ss", f"{first:.3f}", "-to", f"{last:.3f}", "-i", str(source), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(trimmed)])
    concat_parts.append(trimmed)
    pad_seconds = max(0.0, visual_duration - speech_duration)
    if pad_seconds > 0.001:
        pad = TMP / f"{chapter_id}-visual-hold.wav"
        run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=mono", "-t", f"{pad_seconds:.3f}", "-c:a", "pcm_s16le", str(pad)])
        concat_parts.append(pad)

    # Map authored beat boundaries to measured sentence segments, then use the true
    # word timestamps persisted by manus-speech-to-text for each beat.
    if len(segments) not in (2, 3):
        raise ValueError(f"Unexpected STT segment count {len(segments)} for {chapter_id}")
    segment_groups = [segments[:1], segments[1:]]
    groups = []
    for segment_group in segment_groups:
        group_start = float(segment_group[0]["start"])
        group_end = float(segment_group[-1]["end"])
        group_words = [word for word in words if float(word["start"]) >= group_start - 0.02 and float(word["end"]) <= group_end + 0.02]
        if not group_words:
            raise ValueError(f"No word timestamps mapped to beat for {chapter_id}")
        groups.append(group_words)

    beats = []
    for beat, group in zip(chapter["beats"], groups):
        local_start = float(group[0]["start"]) - first
        local_end = float(group[-1]["end"]) - first
        beat_start = chapter_start + local_start
        beat_end = chapter_start + local_end
        mapped_words = []
        for token in group:
            mapped_words.append({
                "word": token["text"],
                "start": round(chapter_start + float(token["start"]) - first, 3),
                "end": round(chapter_start + float(token["end"]) - first, 3),
            })
        beats.append({
            **beat,
            "start": round(beat_start, 3),
            "end": round(beat_end, 3),
            "measuredStartInChapter": round(local_start, 3),
            "measuredEndInChapter": round(local_end, 3),
            "wordTimestamps": mapped_words,
            "sttText": " ".join(x["text"] for x in group),
        })
        caption_rows.append((beat_start, beat_end, beat["text"]))

    chapter_rows.append((chapter_start, chapter_end, chapter.get("counter", ""), chapter.get("headline", "")))
    measured_chapters.append({
        "id": chapter_id,
        "kind": chapter["kind"],
        "chapterCut": round(chapter_start, 3),
        "plannedEnd": round(chapter_end, 3),
        "speechEnvelope": {"start": round(first, 3), "end": round(last, 3)},
        "rawWavDuration": round(raw_duration, 3),
        "speechDuration": round(speech_duration, 3),
        "visualDuration": round(visual_duration, 3),
        "gapAfter": round(GAP if chapter_id != "09-outro" else 0.0, 3),
        "sourceWav": str(source.relative_to(FILM)),
        "sttJson": str(stt_path.relative_to(FILM)),
        "audioTrimmedToSpeechEnvelope": str(trimmed.relative_to(FILM)),
        "beats": beats,
    })
    abs_time = chapter_end + (GAP if chapter_id != "09-outro" else 0.0)
    if chapter_id != "09-outro":
        gap_path = TMP / f"gap-after-{chapter_id}.wav"
        run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{GAP:.3f}", "-c:a", "pcm_s16le", str(gap_path)])
        concat_parts.append(gap_path)
    source_rows.append({"id": chapter_id, "rawDuration": round(raw_duration, 3), "sttDuration": stt.get("duration"), "firstWord": first, "lastWord": last, "sampleRate": 24000, "channels": 1})

# Concatenate measured speech, chapter holds, and inter-chapter holds at the required output rate.
concat_list = TMP / "narration-concat.txt"
concat_list.write_text("\n".join(f"file '{p.as_posix().replace(chr(39), chr(39)+chr(92)+chr(39))}'" for p in concat_parts) + "\n")
narration = AUDIO / "narration.wav"
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(narration)])
master_duration = ffprobe_duration(narration)

# Persist the measured timeline used by render.mjs.
timeline = {
    "version": "measured-1.0.0",
    "status": "measured_audio_ready",
    "note": "Measured from local manus-speech-to-text word-granularity JSON. STT emitted timestamped words plus sentence spans; authored captions remain script text. Chapter visuals use a 0.6s inter-chapter hold and minimum 11s feature scene where speech is shorter.",
    "format": {"width": 1920, "height": 1080, "fps": 30, "sampleRate": 48000},
    "targetDurationSeconds": 120,
    "masterDurationSeconds": round(master_duration, 3),
    "chapterGapSeconds": GAP,
    "audioSources": source_rows,
    "derivedNarration": {"path": str(narration.relative_to(FILM)), "sampleRate": 48000, "channels": 1, "duration": round(master_duration, 3)},
    "chapters": measured_chapters,
    "renderRules": {
        "chapterCut": "land on first measured word after lead-in trim",
        "headline": "rise over 0.4 seconds with power3.out",
        "bullets": "fade and translate y=12px when phrase begins",
        "highlight": "appear with final clause",
        "browserFrame": "scale 0.98 to 1.0 over each chapter",
        "transition": "hard cuts with measured 0.6s hold between chapters",
        "reducedMotion": "set all nonessential durations to zero",
    },
}
(FILM / "timeline.json").write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + "\n")

# Captions use authored text and measured beat ranges.
vtt = ["WEBVTT", "", "NOTE", "Measured chapter/beat ranges from local Manus STT word timestamps; text follows script.json.", ""]
for i, (start, end, text) in enumerate(caption_rows, 1):
    vtt += [str(i), f"{vtt_ts(start)} --> {vtt_ts(end)}", text, ""]
(FILM / "captions.en.vtt").write_text("\n".join(vtt))

chap_vtt = ["WEBVTT", "", "NOTE", "Chapter boundaries are measured audio-first scene cuts.", ""]
for i, (start, end, counter, headline) in enumerate(chapter_rows, 1):
    label = f"{counter} · {headline}" if counter else headline
    chap_vtt += [str(i), f"{vtt_ts(start)} --> {vtt_ts(end)}", label, ""]
(FILM / "chapters.vtt").write_text("\n".join(chap_vtt))

# Human-readable transcript with measured beat ranges and STT evidence.
md = [
    "<!-- Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->",
    "# Angadi product film transcript", "", f"Measured master duration: **{master_duration:.3f}s**. Narration sources were measured locally with `manus-speech-to-text --granularity word`; the derived master is resampled to 48 kHz mono.", "",
]
for chapter in measured_chapters:
    source = next(c for c in script["chapters"] if c["id"] == chapter["id"])
    md += [f"## {source.get('counter', '')} {source['id']} · {chapter['chapterCut']:.3f}–{chapter['plannedEnd']:.3f}s", ""]
    for beat in chapter["beats"]:
        md += [f"**{beat['id']} · {beat['start']:.3f}–{beat['end']:.3f}s** — {beat['text']}", "", f"STT evidence: {beat['sttText']}", ""]
(FILM / "transcript.md").write_text("\n".join(md))

# Keep a compact evidence record for QA and future re-runs.
(FILM / "audio" / "measurement.json").write_text(json.dumps({"method": "manus-speech-to-text", "granularity": "word", "sources": source_rows, "master": {"path": str(narration.relative_to(FILM)), "duration": round(master_duration, 3), "sampleRate": 48000}, "chapterGap": GAP, "minimumFeatureVisualDuration": MIN_FEATURE_SECONDS}, indent=2) + "\n")
print(json.dumps({"status": "measured_audio_ready", "master": str(narration), "duration": round(master_duration, 3), "chapters": len(measured_chapters), "sources": source_rows}, indent=2))
