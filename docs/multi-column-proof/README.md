# Multi-column PDF proof

![Actual one-page PDF exports and observed exact line check results](preview.webp)

Both included PDFs are fictional. The source is [slide.html](slide.html),
rendered from Chromium at 1280 by 720 CSS pixels. The [generation script](generate.mjs)
adds one controlled change only to the negative export: hide the third heading.
Both are one physical 960 by 540 point PDF page. The control has all three
visible headings; the negative retains the third card body but not its heading.

Run from the repository root with Node 20+, the pinned dependencies, and Poppler
(`pdfinfo`, `pdftotext`, `pdftoppm` on PATH). No browser is needed to check
the PDFs already included here.

```sh
node audit.cjs pdf-proof docs/multi-column-proof/contract.json --out column-proof
```

This deliberately returns exit 1, with five exact matches, four attention
findings, and zero page-count mismatches.

| Artifact and extraction mode | Observed heading results |
| --- | --- |
| [Control PDF](control.pdf), default physical layout | 0/3 exact lines: the three headings are visibly present but extracted as one row |
| The same control bytes, explicit content-stream mode | 3/3 exact extracted lines |
| [Negative PDF](negative.pdf), explicit content-stream mode | 2/3 exact lines; the third is absent |

The combined report retains the default-mode attention rather than silently
choosing another extractor. Set `"extractionMode": "content-stream"` on an
artifact in your own contract only after inspecting the actual text extraction
and frozen requirements. Content-stream order may differ from visual order.
Neither mode certifies visibility, reading order, geometry, OCR, print readiness,
or semantic correctness. Inspect the rendered pages.

The source PDFs are preserved as committed. To regenerate locally, install the
matching Playwright browser, or set CHROMIUM_PATH to a compatible installed
binary, then run `node docs/multi-column-proof/generate.mjs`. Do not expect
byte-identical regenerated PDF metadata or font metrics across platforms.

[Use this check as a manual PDF handoff gate in GitHub Actions](ci/README.md). The recipe does not upload receipts by default.
