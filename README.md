# CutRange Proof

**Tell your editing agent what is allowed to change. Verify what actually changed.**

CutRange Proof compares a baseline and revised video against an explicit picture edit contract. It analyzes every decoded video frame, reports any unauthorized changes and writes an offline, self-contained HTML report with paired stills and a JSON result.

![Actual revision report: zero lock violations but both requested picture windows remain untouched](examples/required-proof.webp)

This is an independent revision verifier—not a video generator, visual quality assessor, or rights clearance tool.

## Try the real demo

Download the **[CutRange Proof source ZIP](https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/cutrange-proof-v0.2.0-preview.zip)** and extract it, or clone just this independent source-preview branch:

```bash
git clone --single-branch --branch cutrange-proof https://github.com/averycraftlab/viewport-receipt.git cutrange-proof
cd cutrange-proof
```

The original, synthetic kinetic-typography example is a 3 s clip at 24 fps:
72 frames. We lock frames 0–23 and 48–71; only frames 24–47 may change.

Requirements: Python 3.9+, FFmpeg and ffprobe on PATH (tested with FFmpeg 7.1.6).
No Python packages are needed for comparison. All comparison runs locally,
without API keys, telemetry or network calls.

```bash
python3 cutrange.py examples/baseline.mkv examples/positive.mkv \
  --lock 0:24 --allow 24:48 --lock 48:72 --out proof
```

Expected: **PASS** — 24 allowed changed frames; 0 unauthorized.
Open `proof/report.html` offline. The paired image samples are extracted from
the actual video files, not hand-drawn mockups.

```bash
python3 cutrange.py examples/baseline.mkv examples/negative.mkv \
  --lock 0:24 --allow 24:48 --lock 48:72 --out rejected
```

Expected: **FAIL** — 24 allowed changed frames; 5 unauthorized at [60,65).
The original test reports are available as self-contained HTML downloads; no tools or installation needed to view them:
[Download passing report](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.1.0-preview/cutrange-proof-pass.html) ·
[Download failing report](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.1.0-preview/cutrange-proof-fail.html). Open the downloaded files in your browser. The checked-in reports are [pass](examples/positive-report/report.html) and [fail](examples/negative-report/report.html).

## Prove a requested picture window was actually touched

An edit contract distinguishes permission to change a shot from evidence that
the shot changed. The optional `--require-change` flag adds a separate gate;
every requested window must select non-overlapping frames wholly inside the
allowed set. Each needs at least one observed canonical picture change.

```bash
python3 cutrange.py examples/baseline.mkv examples/positive.mkv \
  --lock 0:24 --allow 24:48 --lock 48:72 \
  --require-change 24:36 --require-change 36:48 --out required
```

Expected: **PASS** — both windows show a change, and no locked frame changed.
Substitute `examples/baseline.mkv` for the revision and the result is
**FAIL** — both requested windows untouched, despite zero lock violations.
The report independently identifies lock violations, untouched requests,
and incompatible inputs. It includes a matched still from each required
window, with exact frame intervals and changed counts in the JSON.

[Download the untouched-window report](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.2.0-preview/cutrange-proof-required-missing.html) ·
[Download the satisfied-window report](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.2.0-preview/cutrange-proof-required-pass.html)

An observed difference is not proof of a successful creative fix; one pixel
or a lossy encode can satisfy the change gate. Inspect the actual edit.
Omit `--require-change` for the original lock-only contract or an audio-only revision.

## Use with your project's baseline

1. Export and retain the exact approved baseline.
2. Decide allowed and protected ranges before rerendering.
3. Export the candidate using the same presentation timeline and stream settings.
4. Run the comparison above using your own paths and intervals.
5. Inspect the HTML evidence. Treat a failure as a cue to review or repair,
   rather than an automatic rejection of the creative work.

Frames are zero-indexed; ranges are half-open `start:end` (start inclusive,
end exclusive). Every baseline frame must be either locked or allowed, never
both; the locked set cannot be empty. Repeat `--lock` or `--allow` as needed.
For time-relative-to-first-picture boundaries, add `--units seconds` and
specify decimal times, e.g. `--lock 0:1 --allow 1:2 --lock 2:2.999` in this
synthetic clip. Time ranges select based on frame presentation start timestamps.
For precise cuts, prefer frame indices.

Exit codes: 0 = locked canonical picture samples equal and any required-change
gates satisfied (PASS); 1 = unauthorized changed frames or untouched required
windows (FAIL); 2 = incompatible streams, invalid contract or failure
to verify. Treat errors as non-passing. Incompatible streams produce a report;
invalid arguments/decoding errors produce an error instead. Use a fresh output
directory for every compare (or reports from earlier runs may remain on error).

## Method / limits

- FFprobe reads decoded presentation timestamps; frame count, average FPS,
  exact timestamps/end, stream dimensions, pixel format, basic color metadata,
  sample aspect ratio, field order and orientation must agree.
- FFmpeg decodes the first video stream to **canonical 8-bit RGBA**, using
  passthrough timing and no autorotation. Each frame is hashed with SHA-256.
  This is exact equality of those decoded canonical samples, **not** original
  compressed bytes, native high-bit-depth pixels or a proof of color-managed
  equivalence. Different lossy encodes can flag visible or invisible changes.
- Source SHA-256 hashes identify the files involved; they are not signatures.
  Report JSON includes changed intervals and counts. HTML embeds representative
  matched stills (one per required window and other applicable categories),
  not every frame.
- No automatic shift/resync, motion quality scoring, aesthetics, anti-tampering,
  audio checks, other stream checks or legal compliance. Variable geometry/
  pixel formats and missing end timestamps are rejected. Dynamic per-frame
  color metadata, HDR tone mapping and output-device interpretation are not
  assessed; compare SDR/8-bit like-for-like exports for this MVP.
- By default, PASS does not require edits inside allowed ranges. Opt-in
  required-change windows must each show at least one canonical picture change.
  Neither verdict assesses whether the desired artistic edit was achieved.
- Offline files may contain confidential imagery; review before sharing a report.

Use alongside motion/video editors or conventional editing software. HyperFrames
[documents its own diff command](https://github.com/heygen-com/hyperframes/blob/main/docs/packages/cli.mdx#diff),
including SSIM thresholds, frame/time range comparisons, per-segment verdicts
and audio-offset checks. Those tools answer similarity/alignment questions.
CutRange Proof answers a narrower question: did **any canonical decoded picture
sample in an explicitly locked range change**? It requires a complete frame
partition and does not use a perceptual tolerance or attempt to realign shifted
videos. It does not replace SSIM, audio/sync checks or editorial review, and
there is no integration dependency or affiliation.

### Sound-only revisions

To change sound while preserving picture, keep the video stream untouched and
lock the whole picture timeline. For the 72-frame synthetic example, run
`python3 cutrange.py before.mkv after.mkv --lock 0:72 --out audio-edit-proof`.
The sound-only regression muxes the same example video with 440 Hz and 880 Hz
tones, independently decodes the two PCM audio tracks and checks their hashes
differ, independently compares decoded picture hashes, then requires a picture
PASS with all 72 frames locked. A sound change itself is not a lock violation.
This does **not** validate sound content, volume, timing or audio/video sync;
verify those separately.

## 中文速览

面向 AI 视频创作与后期团队的**画面修订验收工具**。先锁定不能改动的帧范围，再标记允许修改的范围，比较两个时间轴一致的成片：任何锁定范围内的规范化解码画面像素发生变化都会被记录，报告标出越界帧和对照图。时间轴不兼容时拒绝比较，而不是误判通过。新增可选的 `--require-change`：每个指定修改窗口至少有一帧发生规范化解码画面变化，否则即使锁定画面完全没变也不通过。它不证明创意修改正确。

直接下载原创合成样例的 [通过报告](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.1.0-preview/cutrange-proof-pass.html) 和 [失败报告](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.1.0-preview/cutrange-proof-fail.html)，浏览器离线打开即可。它不是视频生成器，不评价美学、声音、音画同步或版权；重新有损编码也可能触发精确画面差异。

## Tests and source

The included clips are original abstractions generated via
`examples/generate.py`. To regenerate, install Pillow and run it with Python 3.
The test suite uses the checked-in original clips:

```bash
python3 tests/test_cli.py -v
```

Twenty CLI tests include pass/fail, seconds, no-lock, gap/overlap, frame-count, FPS and dimensions mismatches, same-count presentation timestamp shift, an independently checked sound-only edit, and required-window regressions for
no-op, one of two requests, both requests, simultaneous missing change and lock
violation, invalid windows, seconds and incompatible inputs. See the [GitHub Actions test runs](https://github.com/averycraftlab/viewport-receipt/actions?query=branch%3Acutrange-proof).

MIT · Independent open-source project.
