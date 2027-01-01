# Real component interoperability: the mouse passes; focus fails

View the first failure: both runs close the same real Radix Dropdown Menu on Escape. Only the default consumer integration returns keyboard focus to the trigger. A consumer can accidentally cancel that behavior through the public onCloseAutoFocus API. The purple outline is our fixture styling; the assertion checks the DOM focus independently.

| Correct: actual focus restored | Negative control: actual focus lost |
|:---:|:---:|
| ![The real Radix Dropdown Menu closed, with focus ring around File actions](evidence/focus-restored-360.png) | ![The same menu closed, without the File actions focus ring](evidence/focus-lost-360.png) |
| document.activeElement: #menu-trigger | document.activeElement: BODY |

At 360 CSS pixels, the same nested menu was opened and navigated with actual keys:

![Radix nested submenu, PNG option focused](evidence/submenu-360.png)

The initial layouts were byte-identical at each width, with zero findings from the existing initial-layout checks. The exact same three-step pointer test succeeded in the two cases at both widths. That was not proof of keyboard usability.

## Provenance and scope

This is a local consumer integration using the **unmodified published @radix-ui/react-dropdown-menu 2.3.3** and React / React DOM 19.3.1, built with esbuild 0.28.2. Exact npm packages and integrity values are locked in [package-lock.json](package-lock.json). See [Radix official component documentation](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) for supported keys, focus return, and the public close-autofocus API. Radix and React are MIT-licensed. No third-party compiled JavaScript is checked into this repository; the example bundles it locally for a trusted offline test. Our consumer labels and controlled variant are illustrative, not a third-party product or a claim that Radix has a defect.

The only controlled interaction difference is the optional onCloseAutoFocus callback that calls event.preventDefault() in the regression variant. The same upstream primitives manage the menu, disabled item, keyboard navigation, nested portal and focus in both runs. No fake menu implementation, backend service or real file operations are involved. The fixture uses flushSync only for deterministic initial React mounting.

## Measured comparison

Chromium 158.0.8127.0, fresh contexts, 360 and 1280 CSS px.

| Tool / check | Default consumer | Negative consumer |
|---|---|---|
| v0.4.1 / stable main: pointer flow, both widths | 3/3 pass, exit 0 | 3/3 pass, exit 0 |
| published pde/action-evidence preview: pointer flow, both widths | 3/3 pass, exit 0 | 3/3 pass, exit 0 |
| stable and published preview: keyboard-flow script | Unsupported action schema, exit 2 | Not a keyboard test |
| development preview: same pointer flow | 3/3 pass, exit 0 | 3/3 pass, exit 0 |
| development preview: keyboard flow | 16/16 pass at each width, exit 0 | 14/16 pass; step 15 fails; step 16 not attempted; exit 1 |

The older CLI's source version and observed runs are in [baseline-summary.json](evidence/baseline-summary.json). The development preview run's actual observed values and image SHA-256 are in [summary.json](evidence/summary.json). See also the [1280px restored state](evidence/focus-restored-1280.png) and [lost state](evidence/focus-lost-1280.png); these images were captured by the CLI at step 15, not recreated from the design.

In the measured sequence: Tab reaches the trigger, ArrowDown opens and focuses Rename, the next ArrowDown skips the disabled Publish item, ArrowRight opens Export, ArrowDown focuses PNG, ArrowLeft returns to Export, Escape closes the menu. The final focus rule selects the trigger with aria-expanded=false, so it requires both close state and real keyboard focus. The final text check confirms that Escape did not activate an item; it was not reached in the negative run.

## Reproduce

From the development repository root (not the released v0.4.1 tag):

    npm ci
    npx playwright install chromium
    cd examples/interoperability/radix-dropdown
    npm ci
    npm run build
    npm run verify

A compatible installed Chromium may be selected through CHROMIUM_PATH. This uses the root's existing Playwright dependency plus the example's separate package lock. Development dependencies are not added to the root CLI package. The integration verifier runs real pointer and keyboard flows against both variants, verifies the exits, measured focus and initial/handoff image hashes, and writes four offline review HTML, JSON and PNG evidence directories under a new audit-output directory. To preserve an existing run, pass a path to a new directory on the command line: npm run verify -- /path/to/new-directory.

A deliberate regression exit 1 is expected and asserted by the verifier. The verifier itself exits 0 only when all controlled comparisons behave as described. The branch's test workflow repeats this locked integration and publishes the resulting replay artifacts.

## The smallest CLI change

- pressKey: accept a small list of navigation/activation keys (Tab, Shift+Tab, Arrow keys, Home, End, Enter, Space, Escape). Check that the declared selector is uniquely visible and is the actual document active element, then dispatch with page.keyboard.press. A mismatched target fails *before* any key event. Never use locator.press or programmatic focus to obtain a pass.
- expectFocused: wait for the unique selected target to be visible, then observe real document focus for up to a two-second bounded window (to allow deferred focus return). Do not scroll, focus or click the target to gather focus evidence. The offline action-review report identifies the actual active element and preserves the screenshot at the checkpoint.
- Other actions retain their existing semantics. The shipped v0.4.1 release and existing published action-evidence branch remain unchanged.

The core negative test uses a visible keydown side effect and confirms that refusing a falsely declared focus target leaves the actual before/after image unchanged. Wrapper tests provide the package-level integration evidence separately.

These checks cover explicit DOM focus in a trusted offline document; they do not establish screen-reader behavior, shadow DOM traversal, complete accessibility conformance, real file operations, or a production security boundary. Focus observation and key dispatch or screenshot are sequential, not atomic. An app that transiently focuses the correct element may require a separate later checkpoint.
