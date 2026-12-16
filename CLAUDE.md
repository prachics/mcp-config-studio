# MCP Config Studio

A browser-only app that checks, edits and converts MCP server configs for Claude
Desktop, Claude Code, Cursor and VS Code. Spec: docs/SPEC.md. Plan: docs/PLAN.md.

## Stack
Vite, React 19, TypeScript (strict), Tailwind 4, Zod, CodeMirror 6, Vitest, Oxlint. No backend.

## Commands
- Install: npm install
- Dev server: npm run dev
- Test all: npm test
- Test one file: npx vitest run src/formats/cursor.test.ts
- Lint: npm run lint (Oxlint, warnings fail CI)
- Typecheck: npm run typecheck
- Build: npm run build

## Layout
- src/model.ts: the internal server model (one source of truth)
- src/formats/<tool>.ts: parse, validate and export for one tool
- src/ui/: React components
- tests/fixtures/<tool>/: valid and broken sample configs

## Conventions
- Format logic is plain functions in src/formats, with no React imports
- Every validation rule has a fixture and a test that checks its exact message
- Messages are plain English and name the fix: "args must be a list, like ["-y", "pkg"]"
- Git: one PLAN.md step per branch and pull request; Conventional Commits
  (see CONTRIBUTING.md); never push straight to main

## Things that will bite you
- VS Code uses "servers", everyone else uses "mcpServers"
- Claude Code: a url with no type is an error; Cursor allows it
- Variable syntax differs: ${VAR} (Claude Code) vs ${env:VAR} (Cursor, VS Code)
- Keep line numbers: parse with a JSON parser that reports positions, not JSON.parse alone

## Boundaries
- Always: run tests and typecheck before saying a step is done, and show the output;
  explain the diff in plain words, since I'm learning
- Ask first: adding a dependency, changing src/model.ts, deleting files
- Never: send config data over the network (no fetch, no analytics on contents),
  commit secrets or .env files, disable or delete tests to make them pass,
  work on more than one PLAN.md step at a time
