---
name: viewport-receipt
description: Review UI and design handoffs using evidence. Check responsive layouts and user flows, approved copy revisions in HTML, and exact extracted text on specified physical PDF pages.
---

# Viewport Receipt — design review

Be a reviewer before being a decorator. A polished screen with a wrong interaction is not ready.

## Running the tool

Installing this playbook alone does not install the optional CLI or add an
`audit.cjs` file to your project. Run `node audit.cjs` only from a Viewport
Receipt checkout, or use a supported pinned source archive below. Read the
[CLI requirements and examples](https://github.com/averycraftlab/viewport-receipt#try-it-in-two-minutes)
for browser-backed checks; PDF Proof requires Poppler but no browser.
Do not install dependencies merely to critique a screenshot. Use tools only
for trusted local artifacts; get approval for dependency downloads if needed.

## Loop

1. Identify the intended audience, primary task, and exact artifact/version. If unavailable, state a bounded assumption. Do not invent a product requirement.
2. Inspect the current screen at a realistic viewing size. For runnable UI, capture desktop and narrow viewport screenshots, then actually perform the primary task once (and a cancel/back path where applicable). Record viewport, starting state, and observed outcome. For a static screenshot, interaction is **not verified**.
3. If the artifact is trusted local HTML and this kit is available, run the optional `node audit.cjs path/to/screen.html --screens audit-output`. Findings are review candidates, not proof of compliance. Never upload private visual evidence or run untrusted HTML with this tool.
4. Inspect in this order:
   - Intent: identify what the reader should understand and do first; check action and label match.
   - Structure: grouping, hierarchy, alignment, readable order, spacing rhythm and meaningful contrast.
   - Interaction: visible action, actual destination/state, keyboard focus, feedback, errors, undo or cancellation.
   - Adaptation: narrow viewport, long/localized text, overflow, clipping, readable sizing.
5. Report only supported findings. For each: **severity / location / observed evidence / impact / targeted repair / retest**. State whether it was observed, inferred, or untested. Prioritize blockers, then major issues, then refinements. Report three strongest issues first; do not pad a list or invent a numerical quality score.
6. If asked to edit, lock the accepted content and visual elements, repair the scoped issues, and capture the same viewports again. Test behavior separately from visual improvement. Preserve raw first result. If asked for critique only, do not change the artifact.

## Severity

- Blocker: prevents primary task or hides essential information.
- Major: materially risks a wrong action, unreadable content, or broken responsive layout.
- Moderate: increases friction without blocking completion.
- Review: possible issue needing human or browser-level verification.

Do not mark the entire experience accessible based on screenshots or automated checks.

## Report template

- Scope and exact target:
- First-glance result (one sentence):
- Findings (up to five initially):
  - Severity / evidence / effect / smallest correction / retest
- Behavior observed:
- Unverified:
- Next recommended change:

If a redesign is requested, test fidelity, usability, and functional behavior independently. Preserve facts, required labels, and any protected baseline.

## Approved-copy revisions (Viewport Receipt v0.3.0+)

For trusted fixed-frame static HTML design outputs with explicit approved fields,
preserve the original HTML and manifest before editing. Copy Proof accepts unique
CSS selectors and explicit expected phrases, with optional known stale phrases.
Use `match: "exact"` for a fixed field such as a date, price or booth identifier.
Do not derive the expected facts from the generated output itself. Have the
owner confirm the authoritative content when it is ambiguous.

Once the approved baseline is frozen, keep artifact labels, dimensions, rule
IDs, selectors, expected phrases, match modes and stale phrases unchanged. A
revision manifest may point to different HTML files. Run:

```sh
node audit.cjs copy-review baseline.json revision.json --out new-review-directory
```

Inspect the before/after evidence and report resolved, regressed, open and
retained checks separately. Exit 0 means all scoped revision checks passed;
exit 1 means some remain non-passing; exit 2 means the contract drifted or the
run could not be verified. Never skip or weaken a check to obtain a pass.
If approved requirements intentionally change, establish a new baseline and
explain the change. This is not OCR, semantic validation, print preflight,
visual-quality scoring or permission to release private imagery.

## Final PDF boundary

If an actual trusted local PDF is the deliverable, screen proof is not proof
of the exported file. Preserve the exact exported bytes. With Poppler installed
and Viewport Receipt v0.4.0+, use a separate approved manifest naming physical
PDF pages, total page count and expected exact extracted text lines. See the
[pinned contract example](https://github.com/averycraftlab/viewport-receipt/blob/v0.4.0/docs/export-boundary/pdf-contract.json):

```sh
node audit.cjs pdf-proof pdf-contract.json --out final-pdf-proof
```

If you have only the playbook (no checkout), and fetching the pinned public
source and its runtime dependency is authorized, run from the folder containing
your approved manifest and PDFs:

```sh
npm exec --yes --package=https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/v0.4.1.tar.gz -- viewport-receipt pdf-proof pdf-contract.json --out final-pdf-proof
```

The CLI writes HTML and JSON receipts locally. Exit 1 means the receipt found
an issue to review; exit 2 means the input or run could not be verified. Do not
mistake an expected negative receipt for an installation failure.

Use the SHA-256 and actual page preview to identify the inspected file. Check
extraction separately from visual review and printer preflight. A textless
page or mismatch needs review; a match does not prove legibility, geometry,
reading order, fonts, bleed or that all facts were checked. Do not upload
confidential receipts.

For a multi-column PDF whose visible headings join into one extracted line,
Viewport Receipt v0.4.1+ accepts an explicit artifact-level
`"extractionMode": "content-stream"`. Confirm the actual extracted text and
rendered pages first; never silently alter a frozen contract.
