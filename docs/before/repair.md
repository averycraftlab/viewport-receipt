# Viewport Receipt — repair brief

Keep the accepted design and content intact. Verify each finding before editing. Retest the same viewports after repairs. Behavior is untested unless an explicit offline action script was supplied. This is not accessibility certification.

## 360 × 800
Annotated evidence: before-360-annotated.png
- **1. LAYOUT_OVERFLOW (major)** — document: scroll width 920px; viewport 360px Repair: Review fixed widths and non-wrapping rows; retest without hiding content.
- **2. LANG_MISSING (moderate)** — html: No document language attribute. Repair: Set lang to the actual content language.
- **3. ALT_MISSING (moderate)** — img: Visible image without an alt attribute. Repair: Write meaningful alternative text, or alt="" for decorative art.
- **4. NAME_REVIEW (review)** — #email: No name found by the simple markup/label heuristic. Repair: Inspect the accessibility tree and provide a programmatic name if absent.
- **5. SMALL_TARGET (review)** — a: 48.9 × 17.0 CSS pixels Repair: Inspect adjacent spacing and target exceptions; enlarge isolated controls when needed.
- **6. SMALL_TARGET (review)** — #reserve: 43.6 × 23.0 CSS pixels Repair: Inspect adjacent spacing and target exceptions; enlarge isolated controls when needed.
- **7. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **8. CONTRAST_REVIEW (review)** — h1: Solid CSS colors estimate 2.21:1 vs reference 3:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **9. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **10. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **11. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **12. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **13. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **14. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **15. CONTRAST_REVIEW (review)** — a: Solid CSS colors estimate 2.27:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **16. CONTRAST_REVIEW (review)** — #reserve: Solid CSS colors estimate 1.58:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **17. CONTRAST_REVIEW (review)** — #details: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
Behavior not tested.

## 1280 × 800
Annotated evidence: before-1280-annotated.png
- **1. LANG_MISSING (moderate)** — html: No document language attribute. Repair: Set lang to the actual content language.
- **2. ALT_MISSING (moderate)** — img: Visible image without an alt attribute. Repair: Write meaningful alternative text, or alt="" for decorative art.
- **3. NAME_REVIEW (review)** — #email: No name found by the simple markup/label heuristic. Repair: Inspect the accessibility tree and provide a programmatic name if absent.
- **4. SMALL_TARGET (review)** — a: 48.9 × 17.0 CSS pixels Repair: Inspect adjacent spacing and target exceptions; enlarge isolated controls when needed.
- **5. SMALL_TARGET (review)** — #reserve: 43.6 × 23.0 CSS pixels Repair: Inspect adjacent spacing and target exceptions; enlarge isolated controls when needed.
- **6. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **7. CONTRAST_REVIEW (review)** — h1: Solid CSS colors estimate 2.21:1 vs reference 3:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **8. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **9. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **10. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **11. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **12. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.41:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **13. CONTRAST_REVIEW (review)** — p: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **14. CONTRAST_REVIEW (review)** — a: Solid CSS colors estimate 2.27:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **15. CONTRAST_REVIEW (review)** — #reserve: Solid CSS colors estimate 1.58:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
- **16. CONTRAST_REVIEW (review)** — #details: Solid CSS colors estimate 2.21:1 vs reference 4.5:1. Repair: Inspect actual rendered background and readability; adjust text or background.
Behavior not tested.

