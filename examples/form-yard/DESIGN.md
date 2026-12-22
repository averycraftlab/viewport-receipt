---
version: "alpha"
name: "Form Yard"
description: "Tactile retail atmosphere, serif typography and warm neutrals."
colors:
  primary: "#8D4835"
  on-primary: "#FFFFFF"
  neutral: "#F7F2EC"
  surface: "#F0E8DF"
  on-surface: "#302823"
  text-muted: "#655A51"
  outline: "#D1C2B5"
typography:
  headline-display:
    fontFamily: "Georgia, Times, serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.045em"
  body-md:
    fontFamily: "system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: "system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.5
  headline-md:
    fontFamily: "Georgia, Times, serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.15
  headline-sm:
    fontFamily: "Georgia, Times, serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
rounded:
  md: "4px"
spacing:
  base: "24px"
  sm: "8px"
  md: "12px"
motion:
  state-change:
    duration: "0ms"
    timingFunction: "linear"
components:
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
    padding: "{spacing.base}"
  metadata:
    textColor: "{colors.text-muted}"
    typography: "{typography.label-sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "10px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
---

# Form Yard

## Overview
Tactile retail atmosphere, serif typography and warm neutrals.
Use this direction as a reference, adapting it to the requirements of the actual product.

## Colors
Use primary for the main action with on-primary text. Neutral is the page background; surface is the card fill. On-surface and text-muted distinguish primary and secondary text. Use outline for dividers. Verify contrast if a color is applied in a new pairing.

## Typography
Use headline-display for the main heading, headline-md for major sections, headline-sm for card headings, body-md for content and label-sm for supplementary metadata. Do not let the large title dominate a narrow layout.

## Layout
Apply the base gap to main padding and major groups. Stack the large hero columns at compact widths and use one card column at phone widths. Preserve reading order, especially when copy expands or changes language.

## Elevation & Depth
Separate content through tone, rules and hierarchy rather than relying on heavy shadows.

## Shapes
Use rounded.md consistently for generic surfaces and action controls. Keep forms simple with warm shapes and subtle radius. Keep decorative geometry subordinate to actual text.

## Motion & Micro-interaction
State changes are immediate. Keep visible focus and reduce nonessential motion.

## Voice & Content Strategy
Use short action labels and accurate content. Allow translations and long content to wrap. Empty states explain the next step. Use actual dates and labels instead of inventing information.

## Components
Primary buttons use the primary and on-primary pair. Cards use a surface or transparent variant where the direction calls for ruled editorial content. Preserve interactive semantics, visible state and readable text.

## Do's and Don'ts
- Do keep all user-provided facts and functional interaction requirements.
- Do test the rendered result with normal, long and localized content at real viewport widths.
- Do verify any new contrast combinations and check keyboard navigation.
- Don't treat the fixture as a production site or use its fictional content in a real product.
- Don't claim the exported design system guarantees the quality of AI-generated UI.
