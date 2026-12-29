# Tailwind Grid Layout

Developers use this library to let people move and resize dashboard tiles without losing item identity or violating grid constraints. Start with the [public API](README.md) and the affected package's `src/index.ts`. Keep geometry, collisions and interaction state in [core](packages/core/src). Each adapter owns rendering, event delivery and teardown. Check the final layout the host receives as well as the visible grid. React's responsive and external drop components have their own contracts.

Use the [feature map](docs/feature-map.md) for focused verification. From the root, run [`pnpm check`](package.json) then `pnpm test:browser` and `pnpm build:storybook`. Follow the [release procedure](docs/release.md) for worktrees, PR targets, review and publication.

Default to no explanatory source comments. Fix the ambiguity in code and verify the affected behavior. Before keeping an indispensable fact, make at least five distinct attempts to diagnose, change and verify what readers can infer. Stop once the explanation is redundant. Report incomplete attempts. Markers and lint suppressions grant no exception.

When a requirement changes or a failure recurs, use [improve-environment](.agents/skills/improve-environment/SKILL.md) to correct a verified mismatch or decline an unsupported rule.

Use the [bug](.github/ISSUE_TEMPLATE/bug.md) or [improvement](.github/ISSUE_TEMPLATE/improvement.md) format for issues. For CLI or API submissions send only populated sections with verified details. Use the [PR template](.github/pull_request_template.md) and [customer notes](docs/release-notes.md) for their respective audiences.
