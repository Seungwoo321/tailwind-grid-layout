# Verify Tailwind Grid Layout

| Goal | Recipe |
| --- | --- |
| Copy or fit items to breakpoints without a framework | [Layout generation](features/layouts.md) |
| Move and resize tiles across frameworks | [Grid interaction](features/interaction.md) |
| Switch React layouts by width or add a widget from outside | [Responsive grids and drops](features/react.md) |

## Local baseline

Work from the Git root of an isolated task checkout. Check `git status --short --branch` and `node -v`. Use Node 22 and the pnpm version in [package.json](../package.json). Run `pnpm install --frozen-lockfile`, then `pnpm build`. For core alone use `pnpm --filter @tailwind-grid-layout/core build` instead of the full build. Confirm the selected package's name, version and fresh output before testing. No account, secrets, service or persistent seed is needed.

For UI steps run `pnpm exec storybook dev -p 6006 --exact-port --no-open` only on an unused port. If occupied, choose another free port. Use a fresh browser profile on localhost at that port. Open **Components → GridContainer → Default** in Canvas and confirm five numbered tiles with 1–3 across the top. Stop on a wrong fixture or build error. Recheck the process and checkout before retrying. Reload each story to reset its in-memory state.

Keep redacted evidence by feature and entry under `.local/tmp/<run>/evidence/`, separate from the disposable fixture. Record inputs, stdout, stderr and exit status for commands. For UI actions capture the control and result in a screenshot and accessible snapshot with before/after element bounds. Use the frame's element inspector to measure tiles. An event test and a browser observation establish different results.

On success or failure, stop only your server with Ctrl-C, close the disposable profile and remove only your run's fixtures and generated outputs. Reopen the evidence before reporting results and remove temporary evidence after use. Never clean a shared checkout.

## Packed browser check

After `pnpm check`, run `pnpm test:browser` with local Chrome. CI installs Playwright Chromium. The [fixture](../scripts/browser-fixture/index.html) loads all five archives into an isolated app. Each Revenue tile starts at (16, 16) with size 144 × 48 pixels, moves to (96, 80) and grows to 224 × 112. Try moving or growing right into Fixed at (336, 80). Neither tile should move or grow. Attempt another row of growth and verify the three-row limit keeps the height at 112 pixels. Compare emitted grid units with those measurements. After a reload, repeat drag and resize with Chromium touch input. This exercises browser touch events without a physical phone. A missing or undecodable corner icon fails the check. Inspect `.local/tmp/grid-preview.png` and rerun to reset.

Both `pnpm check` and `pnpm lint:comments` run ESLint with zero warnings allowed. Source comments are errors in JS and TypeScript including tests, Svelte, HTML markup, CSS and JSON. Markdown, MDX, YAML and code embedded in strings need separate review.
