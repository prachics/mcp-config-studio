# Contributing to MCP Config Studio

Thanks for helping. This guide keeps the project easy to work on as it grows.

## Ground rules

- **Privacy first.** Config data must never leave the browser: no `fetch` with
  config contents, no analytics on what users paste.
- **One change per pull request.** A bug fix, a new rule or a new format, not all three.
- **Tests come with the change.** Every validation rule has a fixture in
  `tests/fixtures/` and a test that checks its exact message.

## Set up

```bash
npm install
npm run dev      # app at http://localhost:5173
npm test         # must pass before you open a PR
npm run lint
npm run typecheck
```

## Branches

Never commit straight to `main`. Make a branch named after the kind of change:

| Prefix | Use it for | Example |
|---|---|---|
| `feat/` | A new feature | `feat/cursor-format` |
| `fix/` | A bug fix | `fix/trailing-comma-line` |
| `docs/` | Docs only | `docs/readme-install` |
| `ci/` | CI and workflows | `ci/node-cache` |
| `chore/` | Tooling, dependencies | `chore/bump-vite` |

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org). Each
message starts with a type, an optional scope, and a short summary in the
imperative mood ("add", not "added"):

```
<type>(<optional scope>): <summary of 72 characters or fewer>

<optional body: what changed and why, wrapped at 72 characters>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `ci`, `chore`, `style`.

Good:

```
feat(vscode): convert ${input:id} variables to ${env:ID} with a warning
fix(validate): report the line of a trailing comma, not the next line
docs: add Windows config path to the README
```

Not so good: `update stuff`, `fixed bug`, `WIP`.

A breaking change adds `!` after the type (`feat!: ...`) and a
`BREAKING CHANGE:` line in the body.

Keep commits small and focused: if the summary needs "and", it is often two commits.

## Pull requests

1. Push your branch and open a PR into `main`.
2. Fill in the PR template: what changed, why, and how you tested it.
3. CI (lint, typecheck, tests, build) must be green.
4. PRs are squash-merged, so the PR title becomes the commit on `main`:
   write it as a Conventional Commit too.

## Reporting bugs

Open an issue with the bug template. Include the config that fails
**with every secret removed**, the tool it is for, and what you expected.

## Adding a new tool format

Formats live in `src/formats/<tool>.ts` as plain functions (no React).
Add a valid fixture, one broken fixture per rule, and tests, then add the
tool to the table in the README. Link the tool's official config docs in the PR.
