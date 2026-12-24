# Gate an HTML-to-PDF handoff in CI

A page-count or aspect-ratio check and a visual contact sheet answer useful
questions. They do not necessarily assert that an agreed title occurs on a
specific physical page. Add a separately frozen text contract when you need
that assurance. It is not a substitute for visual or print review.

1. In your own trusted repository, place the final PDF exports and an approved
   `contract.json` together in a directory named `handoff/`. Use the [small
   example contract](contract.example.json) as a starting point. Specify exact
   approved lines and physical page count; never derive an approval contract
   from a possibly defective export. A PDF path must be relative to the manifest.
2. Copy [pdf-handoff.yml](pdf-handoff.yml) to
   `.github/workflows/pdf-handoff.yml`. By default it runs only when you
   manually select **Run workflow**. Add your own trusted export step before
   the gate if you generate the PDF inside CI.
3. Exit 0 passes the specified extraction/page-count checks; exit 1 or exit 2
   fails the job. The report stays on the CI runner. Rerun the same pinned command locally on
   the same PDF bytes to inspect the receipt; enable CI artifact upload only
   if your team explicitly approves the recipient and confidentiality scope.

The example uses a pinned v0.4.1 source commit, Node 22 and Poppler. It uses no
Chromium install or AI key for PDF Proof. It intentionally does not upload
receipts; they can contain confidential copy and page images. No extra secret or AI key is needed. Use only trusted PDFs; do not run this
on arbitrary untrusted contributions.

For a concrete comparison, the [existing fictional multi-column slide](../README.md) has the same one-page 16:9 geometry both ways, but one controlled
variant lacks a required heading. The explicit content-stream mode is only
appropriate after inspecting the extracted text and rendered pages. It is not
a general fix for reading order, invisible text, bleed, binding or typography.

中文：将 `handoff/` 中实际导出的 PDF 与事先确认的 `contract.json` 一起核验。CI 遇到缺项或页数不符就失败，不自动放宽文案契约；提取到文字不代表实际可见或印刷合格。报告默认不上传。

[Independent CI fixture verification](https://github.com/averycraftlab/viewport-receipt/actions/runs/51580267949): the same pinned command ran outside the checkout on a clean runner, with no consumer CLI files or browser install. The positive receipt matched all three headings; the intentional omitted heading returned exit 1. The verification job deliberately checks that failure; in your own gate the failure propagates normally. This is a controlled self-test, not external adoption.
