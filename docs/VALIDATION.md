# Validation evidence

Tested in Chromium using Playwright with offline network context and file:// entry point. The generated captures are actual rendered browser screenshots, not mockups.

- 72 passed preset × viewport × predefined content combinations: 6 directions, 390/640/1024 CSS pixels, standard/long/Chinese/empty content; no horizontal overflow by the measured document root criterion.
- Verified both lanes have the same initial heading and independent styling. Verified selector, independent filter, save/remove, custom headline and description shared between lanes, input-to-style updates, JSON-to-style updates, invalid JSON rejection, reset, and downloadable Markdown/JSON/CSS.
- Parsed exported YAML front matter and compared exact normalized tree equality with the downloaded JSON. Verified import from an actual downloaded token tree and subsequent CSS download.
- Verified mobile workspace shell at width 390, no reported uncaught page errors.
- Official @google/design.md 0.5.0 lint: all six generated examples 0 errors, 0 warnings, 1 informational token summary each.

A passing local browser suite does not indicate all browsers, all copy, complete accessibility, or downstream AI-generated applications pass. The interface uses an original synthetic event brief. CJK appearance depends on system fonts; screenshot confirms Chinese glyphs in this environment.
