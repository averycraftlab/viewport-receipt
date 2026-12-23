# Art Direction Trials

**Before your AI agent writes the UI, audition the design direction on the same real screen.**

A lightweight visual studio for deciding which art direction survives actual content, not just a palette swatch. Compare two directions; stress them with long text, Chinese text, empty results, or your own headline; turn the chosen visual intent into a valid, editable agent design contract.

[![Watch the 17-second real offline browser demo](docs/Art-Direction-Trials-poster.png)](docs/Art-Direction-Trials-demo.mp4)

[Watch the real browser demo (MP4, 17 seconds, v0.1.0 workflow)](docs/Art-Direction-Trials-demo.mp4) · [Download the offline HTML and try it](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html) · [Original full workspace screenshot](docs/studio.png)

## New in v0.3.3 preview: inspect the prepared review without downloading

After Prepare, **Open prepared review in new tab** displays the same local, frozen HTML report when automatic downloads are unavailable. The Download link remains available; opening does not save a file. Both links invalidate on a material comparison change. An already opened review remains its prior snapshot. The [diagnostic CI run](https://github.com/averycraftlab/viewport-receipt/actions/runs/51426032661) captured three complete downloads with matching prepared and saved bytes and one valid prepared report for which Chromium emitted no download-start event and wrote no file. The new route is independent of downloading, not a claim this intermittent browser behavior is fixed. [The v0.3.3 release gate](https://github.com/averycraftlab/viewport-receipt/actions/runs/51461250098) passed both browser modes, including the new viewer, and the exact standalone release was downloaded and retested.

## New in v0.3.2 preview: explicit review file saving

Prepare a frozen review sheet, then click its actual download link. The app no longer declares an automatic download completed when the browser may not have saved the file. Editing the compared content, notes, or preference invalidates the prepared link; prepare a new sheet to save the current state.

**Preview caveat:** some high-download-volume Chromium CI runs did not observe browser download initiation even though the prepared HTML remained valid. The page cannot confirm file saving. Use the independent open-in-tab path to inspect the report; normal browser saving remains dependent on browser behavior.

## New in v0.3.1 preview: scrollbar geometry fix

Fixes review export when a traditional vertical scrollbar occupies space inside a fixed-width frame. The requested CSS viewport remains 390 px; the source content width can be 375 px or another value due to a scrollbar. Review evidence reports actual source content width, compares overflow against that width, and does not reject a valid scrollable frame. Real browser roundtrips exercise both overlay and classic scrollbars, preserving both editable directions, notes and the reconfirmed choice. The studio also states that an editable working backup contains last applied custom copy, even in another case.

## New in v0.3.0 preview: editable trial files

A design comparison is often a working session, not a screenshot. Save a
portable JSON file with both applied directions, current frame width, shared
copy, independent editable tokens, notes, filters and saved-session states.
Open it in a fresh source or standalone browser session and choose **Replace
current trial** to continue editing. No account, upload or server. The file
does not include unapplied text/JSON drafts, scroll positions or a copy of the
app. **Treat the JSON as an editable working backup, not a public share file.**
It includes both rationale notes and the last applied custom headline and
description, even when the current comparison uses a built-in fictional
scenario. Review the file before sending it to anyone; use the fictional
example below for public sharing.

[Download the example editable trial JSON](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trial-example.json)
and [the standalone studio](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html).
Open the studio locally, select the example via **Open trial JSON**, and confirm
the replacement. The example restores Paper Trail and Grid Current at 390 px
with Chinese content and two separate rationales.

![Actual restored editable trial in Chromium](docs/editable-trial.webp)

A prior preferred lane is recorded as history, not automatic approval: font
fallbacks and rendering can differ between environments. Inspect both restored
frames and reconfirm the choice. An invalid or cancelled import leaves the
current trial unchanged; versioned JSON, supported token values, lane states
and a 1 MB size limit are validated before replacement. Local browser tests
downloaded actual trial files, closed the original browser context, restored
both directions in the other build (source-to-standalone and the reverse),
checked that unapplied drafts were excluded and verified the new review/approval.

## New in v0.2.0 preview: design review sheets

**Make a choice your teammate can actually inspect.** The studio now downloads one self-contained offline review HTML with both re-rendered fixed-width frames, applied shared copy, independent visual tokens and rationale, sampled contrast/overflow evidence, and explicit preferred direction (or leave the decision open). Each direction also includes its complete token JSON and agent-ready DESIGN.md, expandable and copyable. The active editing lane is not treated as an approval. If filters or saved sessions differ, the sheet tells the reviewer the comparison states differ. In v0.2.1 preview, a recorded preference reopens if either compared direction, applied content, actual viewport, token values, filter or saved state changes. Working notes are retained; switching the editing lane, typing but not applying copy, or an identical token edit does not invalidate the preference. Choose a preference again after reviewing the new state. The historical v0.2.0 preview retains its original behavior; use the newer preview for current reviews.

[Download the generated example review sheet](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-review-example.html) and open it locally. The fictional 390px Chinese case demonstrates a headline that wraps in one direction and stays together in the other in the captured browser.

![Actual offline review sheet showing both directions and design rationale](docs/review-sheet.webp)

This is a static *re-render*, not a pixel-identical screenshot or an interactive live app. Initial frame and independent filtered/saved state are preserved; system fonts may vary on the recipient's device. No model was evaluated, no third-party implementation was certified, and no content is uploaded. Your applied copy and rationale are included only when you explicitly download the sheet; review before sharing.

## Why this exists

Collections of DESIGN.md files are useful, but reviewing unrelated screenshots makes it hard to tell whether a style actually works for your brief. Art Direction Trials uses **the same functioning event fixture in two independent visual directions**. Content and viewport are synchronized; UI behavior stays the same. A visual difference comes from the selected art direction and your edits, not a completely different app.

This is deliberately narrower than a design generator or coding agent. It doesn't invoke AI, recreate a brand, audit an arbitrary website, or claim to predict the quality of generated UI.

## Try it in 30 seconds

1. **[Download Art Direction Trials as one standalone HTML file](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html)** and open it directly in a modern browser. Or download the **[Art Direction Trials source ZIP](https://github.com/averycraftlab/viewport-receipt/archive/refs/tags/art-direction-trials-v0.3.3-preview.zip)**, extract it, and open `index.html` in a modern browser. No API key, account, installation, or server is needed. The app and fixture work entirely offline.
2. Choose two of six original directions.
3. Switch **Content stress** to longer copy, Chinese content, an empty result, or your own headline/description. Switch real preview width to 390, 640 or 1024 CSS pixels. The panes are independent, scrollable browser frames; the scale is disclosed.
4. Select a lane and edit color, font, title size, weight, body size, corner radius or spacing. The visual controls and editable token JSON are linked. Paste an exported token tree to restore a direction and its values.
5. Try the actual fixture filters and save buttons. Record what should be preserved, then download **DESIGN.md**, **tokens.json**, or **tokens.css** for the selected direction.

The token values in both exported formats are from the same current state. Exported files never claim that the resulting third-party implementation has been tested.

## One brief. Different directions.

| | Direction | Visual premise |
|---|---|---|
| 01 | [Paper Trail](examples/paper-trail/DESIGN.md) | Warm paper, high-contrast editorial titles, ruled surfaces. |
| 02 | [Grid Current](examples/grid-current/DESIGN.md) | Precise dark interface, compact rhythm, luminous accents. |
| 03 | [Pebble](examples/pebble/DESIGN.md) | Gentle spacing, quiet shapes, rounded cards. |
| 04 | [Form Yard](examples/form-yard/DESIGN.md) | Tactile warmth, restrained shapes and serif typography. |
| 05 | [Field Notes](examples/field-notes/DESIGN.md) | Graphic event-poster energy and sharp forms. |
| 06 | [Stackline](examples/stackline/DESIGN.md) | Crisp technical structure and software-product clarity. |

Each downloadable example is a sample from the same production export path. All presets and decorative assets are original fictional studies.

## Stress-test the content, not the screenshot

![Both candidates with longer content at real 390px viewport width](docs/stress.png)

The fixture can also render [Chinese content](docs/chinese.png); the exact font fallback depends on locally installed fonts. The viewport dimension is measured in CSS pixels even where the displayed frame is reduced to fit the workspace. Scroll each frame to inspect its full content. The app measures horizontal overflow and five explicit foreground/background contrast pairs. These checks are intentionally limited and are **not full accessibility or usability certification**. Look for poor wraps, orphaned characters and competing hierarchy yourself.

### A passing measurement can still leave a design decision

![Original v0.1.1 offline browser at 390 CSS px: Paper Trail leaves 遇。 on line two while Grid Current keeps the same heading together; both report no horizontal overflow.](docs/cjk-layout-case.png)

Same Chinese headline, same real 390 CSS px width, both with no horizontal overflow. In this captured Chromium/Linux run (actual rendered fallback Noto Sans CJK SC), Paper Trail leaves “遇。” on a short second line; Grid Current keeps the phrase intact. For this specific copy and width, the latter is the cleaner choice if continuity of the phrase matters. Measure fit, then still look at the composition. The font, size and other preset choices differ; other platforms or copy may change the result. [Actual source and standalone measurements](docs/cjk-layout-case.json).

The current source preview supports an initial-load built-in case: open its `index.html#case=zh390` (or the current standalone build with the same fragment). It starts with Paper Trail and Grid Current at 390 CSS px; no fragment or any unrecognized fragment opens the standard 640 px trial. Only this fixed fictional fixture is addressable, not your text, token edits or decision rationale. This built-in case is included in the v0.2.0 preview; a public hosted link is not enabled yet.

同一中文标题、同为 390 CSS px，两栏均无横向溢出；在本次 Chromium / Noto Sans CJK SC 环境中，Paper Trail 的“遇。”被挤到第二行，Grid Current 保持一行。能放下，不等于排版合适。这是单一示例的阅读判断，不代表一种风格普遍更好。

## Give the selected direction to your agent

Keep the downloaded `DESIGN.md` and `tokens.json` in your own project root. Example:

> Read DESIGN.md and tokens.json before designing the UI. Follow the selected visual intent, colors, typography, shapes and component guidance. Apply them to my actual brief, not the fictional event content. Preserve real requirements. Verify the first output at desktop and phone widths with normal, expanded and localized copy. Do not claim that visual correctness or accessibility is verified until the actual result is tested.

The export uses the [Google Labs DESIGN.md format specification](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md): YAML front matter holds structured tokens and ordered Markdown sections provide reasoning. The six bundled exports were validated with official `@google/design.md@0.5.0`: **zero errors and zero warnings**. Edited colors can intentionally fail contrast; lint your final chosen file and inspect the live product.

```bash
npx @google/design.md@0.5.0 lint DESIGN.md
```

The normalized `tokens.json` mirrors the parsed front matter; it is not a claim of universal Design Tokens Community Group interoperability. The studio imports its own bounded token-tree subset (known preset names, supported hex colors, built-in fonts and bounded integer dimensions), not arbitrary external DESIGN.md YAML. Decision text is exported as literal Markdown prose, not in token JSON. Since v0.1.1, comparison operators, ampersands, multiline notes and Unicode are retained rather than silently removed or shortened. Markdown character references keep the original text from becoming headings, links or HTML; a Markdown renderer displays the literal rationale. Each lane retains its own note. Import restores token values, not decision prose or fixture state.

## Verify and develop

This is a standalone source preview, currently distributed from a dedicated branch. The standalone download is built from the same source. The release workflow checks actual offline downloads with no adjacent runtime files. To clone just this project:

```bash
git clone --single-branch --branch art-direction-trials https://github.com/averycraftlab/viewport-receipt.git art-direction-trials
cd art-direction-trials
```

Plain HTML/CSS/JS. No runtime dependencies or third-party artwork. Open directly from disk or serve the directory from any static host. To generate the standalone HTML file from source, run `python scripts/build_standalone.py`.

Optional browser tests:

```bash
python -m pip install playwright pyyaml
python -m playwright install chromium
python tests/browser_check.py
```

Set `CHROMIUM_PATH` to use an existing Chromium binary. The test runner opens the app with an offline Chromium context, checks 72 preset × viewport × predefined content combinations (6 × 3 × 4), confirms identical brief content, independent filters and saves, custom shared copy, live token edits, invalid JSON rejection, actual downloads and import round-trip, and checks the mobile workspace shell. It regenerates the sample exports and screenshot evidence. The test suite passed in Chromium on the development environment; other browser engines, full keyboard/screen-reader behavior, persistence across reloads, and general app accessibility were not verified.

```bash
for f in examples/*/DESIGN.md; do
  npx @google/design.md@0.5.0 lint "$f" --format json
done
```

The rationale regression tests actual `DESIGN.md` downloads from both source and the standalone HTML, including a 2,017-character bilingual note with comparison signs, Markdown/HTML syntax and independent A/B notes. It verifies literal rendering in a separate CommonMark renderer, no injected elements, and official lint. Run:

```bash
python scripts/build_standalone.py
npm install --prefix .lint-cache --no-audit --no-fund @google/design.md@0.5.0 micromark@4.0.3
MARKDOWN_RENDERER_PATH="$PWD/.lint-cache/node_modules/micromark/index.js" \
DESIGN_MD_LINTER="$PWD/.lint-cache/node_modules/.bin/design.md" \
python tests/rationale_export.py --standalone art-direction-trials.html
```

Tests require Python, Playwright, Chromium, and PyYAML. Only validation needs those packages; the app itself does not. The screenshots are captured from the real running app. The [GitHub Actions browser and DESIGN.md validation](https://github.com/averycraftlab/viewport-receipt/actions/runs/51067914456) also passed for the source preview.

## Deliberate limitations

- One common, fictional fixture: no site import, prompt-to-code generation, or Figma connection.
- State is local to the current page unless you explicitly download an editable trial JSON. The import restores applied state, not unapplied drafts, scroll or prior approval.
- Built-in Chinese content has `lang=zh-CN`; custom entered copy inherits the English fixture and has no separate language marking. No assistive-language or screen-reader behavior is claimed.
- Frames have a fixed disclosed viewport height and scroll, so screenshot appearance alone does not prove the entire page fits.
- Only selected role pairs are measured for contrast; no automated claim of WCAG conformance.
- The preset direction combines structured tokens with authored style guidance. CSS export contains variables, not class rules or a generated UI.

## 中文速览

面向 UI 设计师与 AI 编程智能体的设计方向实验台：把**同一份真实界面内容**放入两种原创设计方向，在桌面和手机宽度下对比，切换长文案、中文文案、空状态，再调整颜色、字体、圆角与间距。确定方向后导出可编辑的 `DESIGN.md`、JSON 和 CSS 设计变量，交给你的智能体继续开发。

[下载单文件 HTML](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html)，用浏览器打开即可，无需安装或登录。当前是固定原创示例，不是 AI 生成器，不承诺其他项目的生成质量或无障碍合规。

## Contribute

A useful contribution improves the same-screen comparison, expands content stress testing, or adds an original direction that is meaningfully different. Include test evidence and avoid brand clones, copied UI assets, and real customer data.

MIT license. Original synthetic examples. If you found it useful, a Star makes it easier to find later, and genuine feedback about which decisions the studio helped you make is especially welcome.

