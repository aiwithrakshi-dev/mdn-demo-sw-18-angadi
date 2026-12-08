<!-- Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus -->
# Landing walkthrough embed audit — 4 December 2026

## Requested update

The existing generated walkthrough is now playable in **“The Angadi product walkthrough”**, directly after the landing hero. The user's latest explicit request enables playback of this existing draft; it does not claim the earlier strict film audit passed or authorize site publication.

## Result: embed/playback PASS

Real Chromium playback was checked through the managed Preview and managed object-storage gateway, without mocking video data.

| Check | Desktop 1440 px | Phone 390 px |
|---|---|---|
| Exact requested section heading | Pass | Pass |
| Section immediately follows hero | Pass | Pass |
| No video download before user play | Pass | Pass |
| Hero watch button focuses actual play button | Pass | Pass |
| Playback advances with decoded frames | Pass | Pass |
| Responsive source | 1920×1080 WebM, 123.528 s | 1280×720 MP4, 123.500 s |
| Native controls / inline playback | Pass | Pass |
| No automatic sound playback | Pass | Pass |
| English captions default on | 18 cues loaded, showing | 18 cues loaded, showing |
| Chapter track and chapter-button seeking | Pass; seek to labels/tracking | Pass; seek to labels/tracking |
| Transcript | All 9 chapter sections | All 9 chapter sections |
| Horizontal overflow / JavaScript page errors | None | None |

The managed MP4 gateway returned HTTP 206 for a byte-range request. Captions were served as `text/vtt`. No app storage proxy was added. The existing poster, 1080p MP4, 720p MP4, WebM and VTT assets were uploaded to managed public storage using immutable asset keys. No credentials or temporary signed links are retained in the manifest.

`client/public/film/manifest.json` explicitly records **`playbackEnabled: true`, `syncPassed: false`, `status: preview`**. A visible preview note is shown under the player. The native player supports pause, seeking, volume and fullscreen; playback starts only after the viewer chooses Play or a chapter.

## Code checks

TypeScript, 17 unit tests in five files, design-token lint, source/bundle credits and production build pass. Existing build-size warnings remain outside this targeted update.

## Film quality boundary

The exact previously audited corrected draft is reused; no new full-content QA pass or rerender is claimed. Earlier known issues remain: loading/skeleton panes during some narration, incomplete strict picture/action/coverage checks, and final-mix loudness of −17.46 LUFS outside the requested range. Peak −1.85 dBTP meets the ceiling. See [corrected-draft QA](../film/CORRECTED_DRAFT_QA.md). The release checker and historical failed QA evidence were not changed to fake approval.

This targeted request is complete in Preview. It is not site publication or overall Section 20 acceptance.

## Evidence

- `scripts/film-embed-audit.mjs` — reproducible targeted test; set `AUDIT_BASE_URL` to managed Preview, not direct localhost.
- [Machine-readable results](audit/film-embed-results.json)
- [Phone capture](screenshots/walkthrough-phone.png)
- [Desktop capture](screenshots/walkthrough-desktop.png)
