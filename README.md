# Viewport Receipt

[English](README.md) · [简体中文](README.zh-CN.md)

<img src="docs/viewport-receipt-logo.svg" alt="Viewport Receipt project mark" width="56" height="56">

**Your AI built a beautiful screen. Did it survive a 360px viewport? Did the approved copy survive the redesign?**

A local-first evidence kit for AI-generated interfaces and design revisions.
Inspect trusted HTML, capture actual browser evidence, and give your coding agent
a reproducible repair brief. Check an explicit copy contract before and after
a redesign rather than trusting the visual result.

A design can pass every specified screen copy check and still lose a required line in its final PDF. **[See the actual PDF comparison (no install)](https://github.com/averycraftlab/viewport-receipt/blob/c263fadf87a5f6f8ebd7f3ef622efe90a890ccb5/docs/export-boundary/README.md)**.

**[Get v0.4.1](https://github.com/averycraftlab/viewport-receipt/releases/tag/v0.4.1) · [Run in your project](#try-it-in-two-minutes) · [Use the agent skill](#use-the-review-skill-in-your-coding-agent)**

![Real 360px viewport evidence: before and after the checked synthetic booking fixture](docs/viewport-receipt-readme-hero.png)

[Watch the 12-second evidence demo](docs/viewport-receipt-demo.mp4) · [Download actual Copy Review report](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-fixed.html)

**[Try all three works in the offline Design Proof Lab (ZIP)](https://github.com/averycraftlab/viewport-receipt/archive/9246c837c092eb0f51f1959257ce7c4c770dc033.zip)** — extract and open `index.html`. Try real Copy Review and PDF Proof reports, the interactive Art Direction studio, and CutRange Proof's revision evidence. No install or sign-in. [Bundle source and exact release asset provenance](https://github.com/averycraftlab/viewport-receipt/tree/9246c837c092eb0f51f1959257ce7c4c770dc033). No hosted demo is claimed.

### See real results before installing

| Your task | Actual evidence |
|---|---|
| Check web UI on phone and desktop | [12-second browser evidence demo](docs/viewport-receipt-demo.mp4) |
| Verify approved copy after an AI revision | [Fixed](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-fixed.html) · [regression](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-regressed.html) · [rejected contract change](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-drift.html) |
| Check the actual PDF text layer | [Multi-column slide case](docs/multi-column-proof/README.md) · [PDF proof report](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.4.0/pdf-proof.html) · [actual exported PDFs](docs/export-boundary/README.md) |

Download the HTML reports and open them offline. These are real synthetic
browser runs, not mockups. No AI API key, account, or telemetry is needed
for the CLI. Scope and limitations are documented below.

### New research previews: behavior, not just pixels

The stable v0.4.1 release is unchanged. These two independently runnable development cases test whether a visually identical interface actually behaves as intended.

| Design decision | Actual measured evidence |
|---|---|
| Approval must follow the current Agent task | [Same-screen approval regression](https://github.com/averycraftlab/viewport-receipt/blob/681b2770d004ecf847f99a7939e2eed88e094a4e/docs/agent-approval/README.md): 12/12 steps pass at both widths in the corrected fixture; the deliberate regression fails at step 6. [CI](https://github.com/averycraftlab/viewport-receipt/actions/runs/53120785078). |
| Keyboard focus must survive dismissal | [Real Radix Dropdown integration](https://github.com/averycraftlab/viewport-receipt/blob/4366a4706e096e13291c71f3a9d0aec57857f7a0/examples/interoperability/radix-dropdown/README.md): pointer checks pass both variants; keyboard checks detect lost focus at step 15. [CI](https://github.com/averycraftlab/viewport-receipt/actions/runs/53126239381). |

Both cases use synthetic local interactions and actual browser captures; the second uses an unmodified published Radix package with a deliberately flawed consumer integration. Neither case establishes production authorization, general accessibility compliance, or an upstream Radix defect. Use the pinned preview source to reproduce them, not the stable tag.

## Real run: broken → repaired

<table><tr><th>Broken — 360px viewport</th><th>Repaired — 360px viewport</th></tr><tr><td><img src="docs/before/before-360-annotated.png" alt="Audit marks on overflowing booking demo" width="460"></td><td><img src="docs/after/after-360.png" alt="Repaired mobile booking demo" width="250"></td></tr></table>

The broken screenshot captures the entire overflowing canvas; its red boundary is the viewport. The repaired page fits the viewport.

In the checked demo run, the broken page generated 17 mobile and 16 desktop findings; the repaired page returned zero for these checks and passed the four explicit synthetic interaction steps at both sizes. The original evidence is committed: [before report](docs/before/report.json), [after report](docs/after/report.json), [repair brief](docs/before/repair.md). This is one test fixture, not a general quality score.

## Try it in two minutes

Requirements: Node.js 20+ and Chromium (Playwright-managed or your compatible installed binary). The local CLI requires no account, payment card, or AI API key. There is no hosted-service usage quota for local HTML audits. Clone this repository.

```sh
git clone https://github.com/averycraftlab/viewport-receipt.git viewport-receipt
cd viewport-receipt
npm ci
npx playwright install chromium
node audit.cjs examples/before.html
```

Then open the output directory `audit-output/`:

- `report.json` — exact browser version, viewport, findings, evidence, geometry and suggested repair.
- `repair.md` — readable findings to hand directly to a coding agent.
- raw and annotated full-page PNGs — pair the numbered marks with the report for the same viewport.

The synthetic booking demo has both a deliberately broken and a repaired version. Compare them with exactly the same checks:

```sh
node audit.cjs examples/before.html --screens audit-output/before --output audit-output/before/report.json --brief audit-output/before/repair.md
node audit.cjs examples/after.html --screens audit-output/after --output audit-output/after/report.json --brief audit-output/after/repair.md
```

## Run from GitHub source without cloning

Viewport Receipt is not published to npm. npm can install the tagged GitHub source archive in its execution cache:

```sh
npm exec --yes --package=https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/v0.4.1.tar.gz -- viewport-receipt --version
npm exec --yes --package=https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/v0.4.1.tar.gz -- viewport-receipt --help
```

You can use a compatible installed Chromium or Chrome by setting `CHROMIUM_PATH` to its executable path. Otherwise install the matching Playwright-managed Chromium explicitly:

```sh
npm exec --yes --package=playwright@1.66.1 -- playwright install chromium
npm exec --yes --package=https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/v0.4.1.tar.gz -- viewport-receipt /path/to/index.html
```

The initial npm execution can fetch the GitHub source and its runtime dependency. The audit itself never installs a browser. Local HTML audits remain offline; a URL audit follows the network restrictions described below.

[Cold-start verification on a clean Node 22 runner](https://github.com/averycraftlab/viewport-receipt/actions/runs/51216262501): installed from the public v0.1.1 archive without cloning, ran the real Chromium audit on the synthetic example with all four actions at both widths, and validated screenshots, JSON and repair brief. An intentionally wrong final expectation returned exit 1 with the first three steps passing and last failing at both widths. The positive fixture had zero findings for the implemented checks; this is not general UX certification.

## Audit your own project

```sh
node audit.cjs /path/to/index.html
node audit.cjs http://localhost:5173 --fail-on-major
```

Use `--allow-remote` only for authorized sites. For an installed browser set `CHROMIUM_PATH` to its executable. Browser scripts run in a fresh Playwright context. Local HTML audits are offline; URL mode must load the target server. Off-origin HTTP requests and WebSockets are blocked by design, so sites relying on external assets may render differently. Never run untrusted HTML; browser contexts are not a guarantee of isolation. This tool does not upload screenshots or reports. Review them before sharing; they can contain private information.

| Check | Evidence | Interpretation |
|---|---|---|
| Horizontal overflow | viewport and document widths | Major; confirm intended horizontal scrollers |
| Clipped leaf text | box vs scroll dimensions | Review; truncation may be intentional |
| Solid-color contrast | CSS color estimate | Review; gradients, translucency, effects and imagery skipped, not pixel sampled |
| Small control | CSS rectangle | Review; spacing exceptions not evaluated |
| Missing name | simple markup heuristic | Review in accessibility tree, not full name computation |
| Missing alt / document language | DOM attribute | Moderate |
| Duplicate IDs | DOM ID count | Major |

A clean report is not an accessibility certification or UX approval. It audits one loaded page at two viewport widths. Without an explicit offline action script it does not test dynamic interactions. It does not evaluate closed states, visual hierarchy, all overlap or focus issues, iframes, shadow roots, full WCAG conformance, or semantic correctness. It does not score typography aesthetics. Human review remains necessary.

## Use the review skill in your coding agent

The bundled `viewport-receipt` skill is a focused review playbook. Discover the available skill without installing it:

```sh
DISABLE_TELEMETRY=1 DO_NOT_TRACK=1 npx --yes skills add averycraftlab/viewport-receipt --list
```

Verified discovery: `viewport-receipt`. To add the playbook, follow the Skills CLI installer prompts (e.g. `npx skills add averycraftlab/viewport-receipt --skill viewport-receipt`). The browser auditor works independently; installing the playbook alone does not install the audit CLI. The optional third-party Skills CLI has its own telemetry settings; the Viewport Receipt auditor itself does not upload screenshots or reports.

## Agent workflow

Feed `repair.md` and the relevant PNG to your agent and say: “Verify the evidence, change only what is supported, preserve the accepted design, then rerun Viewport Receipt.” Optional `skills/viewport-receipt/SKILL.md` is a standalone review playbook; copy that directory into your agent’s project skills directory if supported, or ask your agent to read it. The tool itself is the primary deliverable.

## Test

```sh
npm test
```

Optional explicit fixture check, run only with trusted offline local HTML and synthetic values:

```sh
node audit.cjs examples/after.html --actions examples/booking-flow.json
```

This checks selection, text input, clicking the named button, and the expected confirmation text at each width. A failed step stops that viewport's flow and returns exit code 1. No spontaneous clicking or inferred behavior checks are performed. Remote/server URL action scripts are intentionally disallowed. The JSON reports each attempted step.

### Same words, wrong outcome

A polished screen can echo the selected slot without completing the task. Both fixtures have the same initial layout. In the fictional failure variant, clicking Reserve displays `Reservation failed for Sunday, 2pm.` instead of `Reservation saved locally for Sunday, 2pm.`.

```sh
# A weak check accepts the slot even in a failure message.
node audit.cjs examples/booking-failed.html --actions examples/booking-slot-only-flow.json
# A stronger check rejects that same failure message.
node audit.cjs examples/booking-failed.html --actions examples/booking-flow.json
# The same stronger check accepts the intended success fixture.
node audit.cjs examples/after.html --actions examples/booking-flow.json
```

| Fixture | Expected text | Exit code | Last action at 360px / 1280px |
|---|---|---:|---|
| Success | Full success sentence | 0 | PASS / PASS |
| Failure | Slot only | 0 | PASS / PASS (weak assertion) |
| Failure | Full success sentence | 1 | FAIL / FAIL |

`expectText` checks for a literal substring, not an exact match or backend state. Prefer a meaningful success indicator; confirm side effects separately when necessary. Screenshots in the audit report are captured **before** actions, so they are initial-layout evidence, not post-action confirmation. The tagged v0.1.1 original example used the slot-only check; the historical evidence above measures that original script. All fixtures are offline and fictional.

中文：页面出现“Sunday, 2pm”并不表示预约成功，只有更明确的成功状态才能区分这两个示例；真实业务仍需独立核验后台结果。

The browser integration tests exercise the deliberately broken and repaired pages, the same-slot failure fixture, and the real CLI's three outcome assertions. A separate command-line test checks invalid inputs and flags. Do not count an unexecuted browser test as a pass.

## 中文速览

这是一个无 AI API 依赖的界面验收工具。输入可信的本地 HTML 或本机开发地址，一次执行可以得到手机、桌面两个尺寸的原始截图、编号标注截图、JSON 检查结果，以及可直接交给编程智能体的修复说明。检查结果是可验证线索，并非整体 UX 评分或无障碍认证。

## Independent design tools (source previews)

Two standalone projects are available as separate source trees while their dedicated repositories are being prepared. They are independent of Viewport Receipt; each has its own README, MIT license and reproducible examples.

- [Art Direction Trials](https://github.com/averycraftlab/viewport-receipt/tree/art-direction-trials) — compare original art directions on the same real content and viewport, save editable two-direction trials, tune tokens, and export spec-valid DESIGN.md. Browser-tested across 72 controlled combinations; not a model-adherence benchmark. The current preview opens the prepared review in an independent tab even with downloads disabled; normal download initiation remains browser-dependent, see the Art README. [Download the single-file offline demo](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html). [Download an editable trial JSON](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trial-example.json). [Download a two-direction offline review sheet example](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-review-example.html).
- [CutRange Proof](https://github.com/averycraftlab/viewport-receipt/tree/cutrange-proof) — verify locked picture ranges and detect untouched requested edit windows. [View the actual no-op failure report](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.2.0-preview/cutrange-proof-required-missing.html). Local matched-frame evidence; no aesthetic, audio or rights assessment.

## License

MIT. The demo is fictional; no payment or real booking occurs.

## Copy Proof: keep approved copy intact across design frames

A pretty redesign can still show a superseded event date, hide a required condition or drop a fact. Copy Proof checks an explicit approved-copy contract across **trusted static local HTML design frames**. Each rule names one field (CSS selector), a whitespace-normalized expected phrase and optional stale phrases. Rules default to `"match": "contains"`; add `"match": "exact"` for a fixed field such as a booth ID, date, or amount. Whole-target matching rejects both a longer identifier (`Booth C080`) and a conflicting suffix (`Booth C08 — not confirmed`) when the approved field is `Booth C08`. Whitespace is collapsed and trimmed, including across inline spans; the check is case-sensitive. Known stale phrases still take priority. If a fact appears in a second caption, add a separate unique selector and rule there; Copy Proof does not scan unrelated content or text in artwork. It captures fixed-size screenshots and returns a self-contained HTML review plus machine-readable JSON.

```sh
node audit.cjs copy-proof examples/copy-proof/before.json --out copy-before
node audit.cjs copy-proof examples/copy-proof/after.json --out copy-after
```

![Copy Proof: actual browser screenshots with three flagged copy problems](docs/copy-proof/preview.webp)

The fictional design-conference example compares three static HTML frames against one approved brief. The initial run checks 9 rules and flags 3 (stale date, cropped access condition, hidden access condition). All 9 measured rules pass after the targeted repairs. A non-pass returns exit 1; malformed input or capture failure returns exit 2. Copy Proof is deliberately not OCR or semantic fact-checking; it does not prove contrast, occlusion, text in artwork, browser compatibility, print fidelity or arbitrary complex CSS. It measures explicit initial-frame text geometry, disables page scripts and network requests during capture, and requires visual review before release. Use only trusted static local HTML and bundled local styles.


## Copy Review: keep the contract fixed while iterating

A repair can look better while silently removing an approved field or weakening
the check that would have caught it. **Copy Review** compares two trusted static
HTML revisions against exactly the same approved contract. It refuses to compare
if a labeled artifact, frame dimensions, rule ID, selector, expected phrase,
match mode or stale phrases change. File paths and ordering may differ; labels,
field IDs and the meaningful rule definitions must stay fixed.

```sh
node audit.cjs copy-review examples/copy-proof/before.json examples/copy-proof/after.json --out review-fixed
node audit.cjs copy-review examples/copy-proof/after.json examples/copy-proof/before.json --out review-regressed
node audit.cjs copy-review examples/copy-proof/before.json examples/copy-proof/weakened.json --out review-drift
```

Actual synthetic results:

| Revision | Resolved | Regressed | Still open | Retained | Exit |
|---|---:|---:|---:|---:|---:|
| Fixed | 3 | 0 | 0 | 6 | 0 |
| Regressed | 0 | 3 | 0 | 6 | 1 |
| Unchanged broken | 0 | 0 | 3 | 6 | 1 |
| One approved field removed from contract | — | — | — | — | 2 (not compared) |

![Actual regression comparison: reintroduced stale flyer date and clipped access condition are flagged](docs/copy-proof/revision-preview.webp)

[Download the real fixed comparison](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-fixed.html) · [regression comparison](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-regressed.html) · [rejected contract change](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-drift.html). Each is a standalone offline HTML file; download and open in a browser. Corresponding JSON is included in the release.

Each compared result contains the original and revised browser captures,
measured rule outcomes, and the SHA-256 of the canonical contract (not a
signature). Frames needing attention appear first. If a contract changes,
the report explains the difference without running a browser comparison.
Use a new output directory for every run; existing evidence is never overwritten.
Keep the original approved manifest and HTML safe, and check exit codes. A
PASS only means the revised scoped checks all pass under the identical
contract; no claims about semantic truth, quality, visual similarity,
accessibility or print fidelity. If the approved requirements intentionally
change, establish a new baseline rather than comparing mismatched contracts.

中文：设计智能体迭代时把原需求与验收项固定下来。新版不能通过删掉检查项
或修改预期来制造“通过”。同一合同分别实测两版 HTML，标明修复、回归、
待检查与保持通过的字段，并给出真实前后截图；不代替视觉审查。


### A passing design canvas is not a passing PDF

The existing screen checks can pass while print CSS removes an approved line
from the exported file. In this controlled fictional flyer, both HTML screens
look identical and pass 3/3 checks; the control PDF contains the required access
condition, while the negative PDF is missing it from page 1. Both have one page,
the same dimensions, and the same other two facts.

![Actual screen and exported PDF page evidence](docs/export-boundary/preview.webp)

[See the actual PDFs, text evidence and reproducible example](docs/export-boundary/README.md).
The demonstration is intentionally separate from Copy Proof and Copy Review:
those commands have not been extended to general PDF or print preflight.

## PDF Proof: inspect the actual delivered file

**A screen check cannot certify the exported file.** PDF Proof checks exact
extracted lines on explicitly named physical pages of trusted local PDFs,
and checks the expected total page count. It pairs extraction with a real
rendered page preview and records the SHA-256 of the inspected PDF bytes.

Requires Poppler's `pdfinfo`, `pdftotext` and `pdftoppm` on your PATH
(`brew install poppler` on macOS, `sudo apt-get install poppler-utils` on Ubuntu).
No browser or AI API call is needed for this command.

```sh
node audit.cjs pdf-proof docs/export-boundary/pdf-contract.json --out final-pdf-proof
```

![Actual rendered PDF pages, extraction counts, and the missing registration condition](docs/export-boundary/pdf-proof-preview.webp)

The included manifest checks two previously exported fictional flyers.
The control matches 3/3 lines; the negative PDF matches 2/3 and flags the
missing registration condition. Both have the expected one-page count.
The receipt reports five matches and one rule needing attention (exit 1).

Make your own version-1 JSON contract next to your trusted PDFs:

```json
{
  "version": 1,
  "title": "Approved brochure",
  "artifacts": [{
    "label": "Brochure export",
    "file": "brochure.pdf",
    "pageCount": 8,
    "rules": [{
      "id": "Booth",
      "page": 3,
      "expected": "Booth C08",
      "count": 1,
      "stale": ["Booth C07"]
    }]
  }]
}
```

Pages are one-based physical PDF pages, not printed folio labels.
Matching is case-sensitive and compares complete extracted lines after
whitespace normalization (not substrings); `Booth C080` does not match
`Booth C08`. The expected count defaults to one. Exact stale lines take
priority. A textless page requires review. If a phrase wraps across extracted
lines, check each line separately and retain human review.

**Multi-column slide and brochure text (v0.4.1+):** the default
extraction mode is `layout` (Poppler's `-layout`), which can join adjacent
columns into one extracted line. If a PDF has that specific problem, set
`"extractionMode": "content-stream"` on the artifact, next to `pageCount`,
to compare complete lines from Poppler's `-raw` extraction instead. Inspect
the extracted text and rendered page before adopting this mode in a frozen
contract. It can separate existing column headings in some HTML-to-PDF
exports, but content-stream order need not match visual order. It is never
an automatic fallback, and does not loosen exact matching, count, or stale
checks. The selected mode is recorded in the receipt. [Reproduce the actual multi-column PDF case](docs/multi-column-proof/README.md).
The command refuses existing output directories. Exit 0 means all specified
line and page-count checks match; exit 1 means attention needed; exit 2
means invalid input or extraction/rendering failure.

**Limits:** 1–6 PDFs, each up to 50 MiB; expected counts 1–100 pages, at most
12 checked pages total, 1–40 rules per file. If a valid actual PDF exceeds 100
physical pages, the receipt records the reported count and its mismatch (exit 1),
marks all text checks for that PDF not checked, and skips extraction and rendering.
Unknown page count is still an error (exit 2). Only check trusted local PDFs.
Text extraction may include invisible, overlapped or incorrectly mapped glyphs.
It does not establish legibility, reading order, OCR, bleed, fonts, color,
binding, page geometry, visual fidelity or print approval. Inspect the rendered
pages and use appropriate print preflight. The receipt contains extracted text
and rendered pages; keep confidential receipts local.
