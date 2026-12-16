# MCP Config Studio plan

One step per prompt. After each step: run the check, read the diff, commit.
Each step gets its own branch and pull request into main.
Tick the box when the check passes.

## Phase 0: Live on day one
- [x] 1. Scaffold Vite + React + TS + Tailwind; one page that says "MCP Config Studio".
      Check: npm run dev shows the page; npm run build passes.
- [x] 2. Push to GitHub, import into Vercel, deploy.
      Check: the vercel.app URL loads on your phone.
- [x] 3. Add Vitest, Oxlint and a CI workflow that runs lint, typecheck and tests.
      Check: npm test runs 1 sample test; the GitHub Actions run is green.

## Phase 1: Read and check (must-have 1)
- [x] 4. Define the internal model in src/model.ts and Zod schemas for the 4 formats
      in src/formats/. Add one valid fixture file per tool in tests/fixtures/.
      Check: a test parses each fixture with its schema.
- [x] 5. detectFormat(json) returns claude-desktop | claude-code | cursor | vscode | unknown.
      Check: tests pass for all 4 fixtures plus 2 ambiguous cases.
- [x] 6. validate(json, format) returns a list of {severity, message, line}.
      Implement the Errors list from SPEC.md, one rule per commit if it gets big.
      Check: one broken fixture per rule; each test asserts the exact message.
- [x] 7. UI: CodeMirror JSON pane on the left, problems list on the right, format badge.
      Clicking a problem jumps to its line.
      Check: paste each broken fixture by hand on the deployed URL and see its message.
- [x] 8. Add the Warnings list from SPEC.md.
      Check: warning tests pass; warnings show in amber, errors in red.

## Phase 2: Visual editor (must-have 2)
- [x] 9. Server cards: one card per server with name, transport and a status dot.
      Check: the 2-server example shows 2 cards.
- [x] 10. Edit form: command, args rows, env key/value rows, url, headers.
      Two-way sync with the JSON pane.
      Check: test that editing a field updates the JSON and vice versa.
- [x] 11. Add, duplicate, delete, rename servers; mask secret-looking values.
      Check: tests for each action; a TOKEN value shows as dots until toggled.
- [x] 12. Save to localStorage; "Clear everything" button.
      Check: reload keeps your work; clear empties it.

## Phase 3: Export (must-have 3)
- [x] 13. toFormat(model, target) for all 4 tools, with conversion warnings.
      Check: round-trip tests: each fixture -> every other format -> validate passes.
- [x] 14. Export panel: target picker, output JSON, file path per OS, Copy and Download.
      Check: copied VS Code output pasted into a real .vscode/mcp.json starts the server.

## Phase 4: Ship
- [x] 15. Landing section at the top of /: promise, screenshot, clip, privacy note.
      Check: Lighthouse score 90+ on the deployed URL.
- [ ] 16. README with clip, live link, features, how to run, stack. Tag v1.0.0.
      Check: a friend who has never seen it fixes a broken config in under 60 seconds.

## Phase 5: Polish the landing page
- [x] 17. Record a 30-second demo clip from the real app (scripts/record-demo.mjs)
      and autoplay it, muted and looping, at the top of the page.
      Check: the clip plays on load, has a poster, and stays paused with reduced motion.
- [x] 18. Feature sections with real screenshots, and a closing call to action.
      Check: each feature has a still from the clip; the page looks right on a phone.
- [ ] 19. Share previews: a 1200x630 image and Open Graph and X meta tags.
      Check: the link preview shows the image, title and promise.
