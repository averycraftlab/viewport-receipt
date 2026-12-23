# A passing design canvas is not a passing PDF

For a flyer that will be delivered as a PDF, checking the design screen is
only one part of the handoff. A print stylesheet can hide an approved field
even when both on-screen revisions look identical.

![Actual screen capture and rasterized first pages of both PDF files](preview.webp)

This is a single, controlled fictional example using the existing Fieldnotes
conference flyer. Both static HTML variants have the same page dimensions,
same text, and the same three exact Copy Proof checks. Only the negative
variant adds a print-specific style:

```css
@media print {
  [data-copy="condition"] { display: none !important; }
}
```

The actual run in Chromium 158.0.8127.0 reported 3/3 measured screen passes
for each variant. The two screen PNGs had byte-identical SHA-256 hashes.
We then exported the same pages using Chromium's print media, with background
printing enabled, no default browser headers, and the same CSS-defined
420 × 580 px page size. Both PDFs contain one page; their measured
PDF page dimensions are equal (315.12 × 434.88 pt in this run).

| Evidence | Control | Negative |
|---|---|---|
| Screen copy contract | 3/3 pass | 3/3 pass |
| Page 1 date and booth text | Present | Present |
| Page 1 required condition, extracted text | Present | Not present |
| Page 1 required condition, visual inspection | Visible | Absent |

Open the actual [control PDF](control.pdf) and [negative PDF](negative.pdf).
The [control page text](control-p1.txt), [negative page text](negative-p1.txt),
and [machine-readable evidence](evidence.json) are from those exact files.
Both rendered pages were visually inspected separately from extraction.
The preview uses actual screen and exported-PDF page images, not recreated
mockups.

## Reproduce the example

Run from the repository root with Node.js 20+, Playwright's Chromium or a
compatible `CHROMIUM_PATH`, plus Poppler's `pdfinfo`, `pdftotext` and
`pdftoppm` on PATH. Use trusted local synthetic files only.

```sh
npm ci
npx playwright install chromium
node examples/export-boundary/reproduce.cjs new-export-boundary
```

The script derives the two variants from the existing repaired flyer,
checks them with the actual Copy Proof engine, exports two actual PDFs,
asserts each has one page and equal dimensions, and extracts the first
page separately. It checks the known selectable phrase in this specific
fixture and creates page PNGs for manual visual review. The saved source
variants and [same screen contract](../../examples/export-boundary/contract.json)
can be inspected directly. A new run may vary with fonts, browser and PDF
metadata; compare its own results rather than expecting identical PDF bytes.

## What this does not prove

Copy Proof and Copy Review are still scoped to static HTML screen evidence.
This example is not a PDF checker, OCR, accessibility test, print-preflight
certification, or assessment of any external product. PDF text extraction
is not visual visibility or layout verification; outlined/image-only text
cannot be evaluated by this method. For an actual delivery, inspect the file
the reader will receive, including the intended page, content, render,
dimensions, and applicable print requirements.

## Check the delivered PDF text layer

The separate PDF Proof command reads both saved PDFs (not the HTML) and
checks their actual pages against the same three exact extracted lines.
Install Poppler and run from the repository root:

```sh
node audit.cjs pdf-proof docs/export-boundary/pdf-contract.json --out final-pdf-proof
```

Expected exit 1: five extracted-line matches, one missing line, both expected
page counts match. HTML includes actual page previews and input SHA-256; JSON
contains extracted text and outcomes. This is a scoped text-layer check,
not OCR, visual fidelity or print preflight. Use a new output directory.
