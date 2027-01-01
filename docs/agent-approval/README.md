# The screen fits. Is the authorization still valid?

**AI interaction design principle:** approval applies to the specific proposal the user reviewed. A change of output invalidates that approval; the user must review the new scope before generation is allowed.

This is a small, explicitly synthetic design workbench; there is no model or network service. Both versions have the exact same initial visual presentation. In the same scripted interaction, the user approves the long image, switches to a brochure, and the verifier checks the Run generation control **before** a new approval.

| Regression: old approval is still active | Corrected: new review required |
|:---:|:---:|
| ![Actual regression screenshot: Brochure selected, old Long image approval still displayed and Run generation enabled](regression/regression-360-step-6.png) | ![Actual corrected screenshot: Brochure selected, review required for Brochure and Run generation disabled](ready/ready-360-step-6.png) |
| **Expected disabled; observed enabled** | **Expected disabled; observed disabled** |

These are screenshot files written by the CLI during the actual sixth step, not mockups. The initial screenshot at [360 px](ready/ready-360.png) was byte-identical between the two fixtures; likewise at [1280 px](ready/ready-1280.png).

## Inspect the replay (no install)

Download and open the standalone HTML files in a browser. They embed the actual viewport PNGs, do not load scripts or external assets, and expose a shortcut to the first failed or last successful checkpoint.

- [Corrected replay](ready/review.html) · [JSON](ready/report.json)
- [Regression replay](regression/review.html) · [JSON](regression/report.json)

These are independent local runs using Chromium 158.0.8127.0, with fresh browser contexts for each width. Each fixture had zero findings for the initial-layout checks at both widths; no claim of general accessibility or design approval is made.

| At 360 and 1280 CSS px | Corrected | Regression |
| --- | --- | --- |
| Initial findings | 0 / 0 | 0 / 0 |
| Steps passed (of 12 per width) | 12 / 12 | 5 / 5 |
| First failure | None | Step 6: expected disabled, observed enabled |
| Remaining steps after failure | 0 / 0 | 6 / 6 not attempted |
| CLI exit | 0 | 1 (expected negative control) |

The corrected fixture then checks the exact new-scope status, approves it again, runs the simulated generation and checks that the local queue names the brochure. It never performs a real generation.

## Reproduce in development source

Use the development source containing this case, not v0.4.1. Install Node 20+, `npm ci`, and a compatible Chromium (Playwright-managed or `CHROMIUM_PATH`).

```sh
node audit.cjs examples/agent-approval/ready.html --actions examples/agent-approval/flow.json --action-review action-ready/review.html --screens action-ready --output action-ready/report.json --brief action-ready/repair.md
# Expected exit 1; this is the deliberate regression.
node audit.cjs examples/agent-approval/regression.html --actions examples/agent-approval/flow.json --action-review action-regression/review.html --screens action-regression --output action-regression/report.json --brief action-regression/repair.md
```

Inspect the HTML report, JSON and PNG screenshots produced in each directory. The option works with trusted offline local HTML only; server URLs cannot run the action script.

The action script supports these explicit assertions:

| Action | Meaning |
| --- | --- |
| `expectText` | Existing case-sensitive literal substring check |
| `expectTextExact` | Case-sensitive whole rendered text after collapsing whitespace |
| `expectEnabled`, `expectDisabled` | Visible target and Playwright's interpretation of its control state |

Like the existing `expectText`, the new assertions wait for the uniquely selected element to be visible, then read it once, rather than retrying mismatches until they pass. This is deliberate for synchronous fixture states; independently account for async work in a real interaction. With `--action-review` the target is scrolled into view before the observation. The screenshot is captured immediately after the assertion, but text/state observation and image capture are not atomic. Only expected and actually attempted steps are reported; subsequent steps are not run after the first failure at each viewport. A state assertion is not proof of actual accessibility, server authorization, or side effects. Visual inspection is still needed.

Review reports before sharing: they include actual screenshots and observed text. Avoid private data in an example intended for distribution. Use unique output directories to preserve the evidence.

## What this demonstrates

- Product interaction intent translated into a specific, testable contract rather than a vague aesthetics score.
- A controlled counterexample with the same initial presentation and a concrete behavior regression.
- Local browser validation at two viewport widths, carrying observed UI evidence into a review artifact.
- Explicit limitations: user authorization must still be enforced on the server in production. This case tests only the synthetic local UI. It does not measure user adoption, team rollout, security guarantees, or business impact.

中文：两份设计稿首屏完全一致，均无上述布局发现；选择另一个交付物以后，只有正确版本撤销旧授权。错误版本在第六步验收中失败。这里的证据针对可见控件状态与精确文案，不能代替生产系统权限验证或真实业务结果。
