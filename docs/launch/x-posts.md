# Building in public on X

Drafts for Prachi to post. Edit freely; nothing here is posted automatically.
Screenshots are in the project files (`mcp-config-studio/*.png`); record the
clip with clean example data only (no real keys), at 125% browser zoom.

## 30-second clip script

| Time | On screen | Caption |
|---|---|---|
| 0 to 5 s | A Cursor config in a plain editor; Cursor shows the MCP server failing | One missing comma. Every server down. |
| 5 to 12 s | Paste it into MCP Config Studio. "Detected: Cursor" and a red problem on line 9; click it, the line highlights, fix it, badge turns green | Paste. See the broken line. |
| 12 to 20 s | Add server, fill in command and a TOKEN env value; it shows as dots; the JSON updates beside it | Edit without touching JSON. |
| 20 to 27 s | Export tab, pick VS Code: `mcpServers` becomes `servers`, path `.vscode/mcp.json`; click Copy | Convert to any tool. |
| 27 to 30 s | End card: the promise and the URL | Nothing leaves your browser. |

## Posts

**Day 1, the idea (screenshot: problems list with the trailing-comma error)**

> I keep breaking my MCP config files. Every AI tool wants a slightly different JSON shape, and one missing comma silently kills every server.
>
> So I'm building MCP Config Studio: paste a config, see the broken line in plain English, convert it for Claude, Cursor or VS Code.
>
> Building in public. Day 1 👇

**Progress, how it's built (screenshot: server cards and edit form)**

> MCP Config Studio progress:
>
> ✅ detects Claude Desktop, Claude Code, Cursor and VS Code configs
> ✅ errors with line numbers ("trailing comma after the last item")
> ✅ edit servers as cards, JSON updates live
>
> 166 tests, all in the browser, no backend. Open source (MIT).

**Something I learned (no image, or the export panel)**

> TIL VS Code's MCP config uses "servers" while Claude, Cursor and Claude Code use "mcpServers".
>
> And Claude Code writes ${VAR} while Cursor and VS Code want ${env:VAR}.
>
> MCP Config Studio now converts all of that for you, and tells you what it changed.

**Launch (the 30-second clip)**

> MCP Config Studio is live 🎉
>
> Fix and convert MCP configs for every AI tool. Nothing leaves your browser.
>
> → find the broken line
> → edit without touching JSON
> → export for Claude Desktop, Claude Code, Cursor or VS Code
>
> Free and open source: <live URL> · <GitHub URL>

## Tips

- Post the clip natively (upload the MP4), not as a link: X shows it inline.
- Many builders put links in the first reply rather than the main post, to keep the post itself about the clip.
- Reply to people asking about broken MCP configs with a screenshot of their exact error fixed.
- Good places to share too: r/ClaudeAI, r/cursor, the MCP Discord.
