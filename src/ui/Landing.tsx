import { APP_NAME, REPO_URL } from '../site'

const TOOLS = 'Claude Desktop, Claude Code, Cursor and VS Code'

const SECTIONS = [
  ['#features', 'Features'],
  ['#privacy', 'Privacy'],
] as const

export function Nav() {
  return (
    <nav
      className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-800/70 bg-slate-950/85 px-4 py-3 backdrop-blur sm:px-6"
      aria-label="Main"
    >
      <a
        href="#editor"
        className="sr-only rounded-md bg-sky-700 px-3 py-1.5 text-sm focus:not-sr-only focus:absolute focus:top-3 focus:left-4"
      >
        Skip to the editor
      </a>
      <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
        <img src="/favicon.svg" alt="" width={24} height={24} className="size-6" />
        {APP_NAME}
      </a>
      <div className="flex items-center gap-4 text-sm">
        {SECTIONS.map(([href, label]) => (
          <a key={href} href={href} className="hidden text-slate-300 hover:text-white sm:inline">
            {label}
          </a>
        ))}
        <a href={REPO_URL} className="text-slate-300 hover:text-white">
          GitHub
        </a>
        <a href="#editor" className="rounded-md bg-slate-800 px-3 py-1.5 hover:bg-slate-700">
          Open the editor
        </a>
      </div>
    </nav>
  )
}

interface HeroProps {
  onPaste: () => void
  onExample: () => void
}

export function Hero({ onPaste, onExample }: HeroProps) {
  return (
    <section className="relative overflow-hidden px-6 pt-12 pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] bg-[radial-gradient(60%_45%_at_50%_35%,rgba(14,165,233,0.16),transparent)]"
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
        <p className="rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
          New: exports VS Code&apos;s Copilot format
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Fix and convert MCP configs for every AI tool.
        </h1>
        <p className="max-w-xl text-lg text-pretty text-slate-300">
          Paste a config for {TOOLS}. See the broken line in plain English, edit servers in a form, and export for any
          tool. Nothing leaves your browser.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPaste}
            className="rounded-lg bg-sky-700 px-5 py-2.5 font-medium text-white shadow-lg shadow-sky-950 hover:bg-sky-600"
          >
            Paste your config
          </button>
          <button type="button" onClick={onExample} className="rounded-lg bg-slate-800 px-5 py-2.5 hover:bg-slate-700">
            Load an example
          </button>
        </div>
        <p className="text-sm text-slate-400">Free · No sign-up · Runs in your browser · MIT licensed</p>
      </div>
      <DemoClip />
    </section>
  )
}

/** The 30-second clip from scripts/record-demo.mjs, in a browser-window frame. */
function DemoClip() {
  // Autoplay only when the visitor has not asked for less motion.
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <figure className="relative mx-auto mt-12 max-w-5xl">
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-2xl shadow-sky-950/40">
        <div className="flex items-center gap-1.5 border-b border-slate-800 px-4 py-2.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-slate-700" />
          <span className="size-2.5 rounded-full bg-slate-700" />
          <span className="size-2.5 rounded-full bg-slate-700" />
          <span className="ml-3 text-xs text-slate-400">mcp-config-studio.vercel.app</span>
        </div>
        <video
          // React sets muted as a property only; Safari needs the attribute to autoplay.
          ref={(el) => el?.setAttribute('muted', '')}
          className="block aspect-video w-full"
          width={1280}
          height={720}
          poster="/demo/poster.webp"
          autoPlay={!reduceMotion}
          // Always show controls, so the loop can be paused (WCAG 2.2.2).
          controls
          muted
          loop
          playsInline
          preload={reduceMotion ? 'none' : 'auto'}
          aria-label="Demo: fixing a missing comma, adding a server in the form, and exporting the config for VS Code"
        >
          <source src="/demo/demo.webm" type="video/webm" />
          <source src="/demo/demo.mp4" type="video/mp4" />
        </video>
      </div>
      <figcaption className="mt-3 text-center text-sm text-slate-400">
        30 seconds: fix a broken Cursor config, add a server, export it for VS Code.
      </figcaption>
    </figure>
  )
}

const FEATURES = [
  {
    eyebrow: 'Check',
    title: 'Find the broken line',
    body: 'It works out which tool your file is for and explains every problem in plain English. Click a problem to jump to the line that needs fixing.',
    points: ['Spots Claude Desktop, Claude Code, Cursor and VS Code files', 'Missing commas, wrong types, risky unpinned packages'],
    image: '/demo/shot-problems.webp',
    alt: 'A Cursor config with a red problem: line 8, a comma is missing between two items',
  },
  {
    eyebrow: 'Edit',
    title: 'Edit without touching JSON',
    body: 'Each server is a card with a form for its command, args, env, url and headers. The JSON updates as you type, and keys stay hidden as dots.',
    points: ['Add, rename, duplicate and delete servers', 'Secret-looking values are masked until you show them'],
    image: '/demo/shot-form.webp',
    alt: 'The edit form for a new server next to the JSON it writes, with the API token shown as dots',
  },
  {
    eyebrow: 'Export',
    title: 'Convert to any tool',
    body: 'One click turns a config into the shape another tool wants, with the path to save it and notes on what changed.',
    points: ['"mcpServers" becomes "servers" for older VS Code files', '${VAR} becomes ${env:VAR} where it has to'],
    image: '/demo/shot-export.webp',
    alt: 'The export panel with VS Code picked, the converted JSON, and the .vscode/mcp.json save path',
  },
]

const COMPARISON: [string, string, string, string][] = [
  ['', APP_NAME, 'Desktop config apps', 'Editing JSON by hand'],
  ['Nothing to install', 'Yes', 'No', 'Yes'],
  ['Works in the browser', 'Yes', 'No', 'n/a'],
  ['Errors in plain English', 'Yes', 'Varies', 'No'],
  ['Converts between tools', 'All 4', 'Varies', 'By hand'],
  ['Keys stay on your machine', 'Yes', 'Yes', 'Yes'],
  ['Open source', 'Yes (MIT)', 'Varies', 'n/a'],
]

export function MoreInfo({ onPaste }: { onPaste: () => void }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-20 px-6 py-20">
      <section aria-labelledby="features" className="flex flex-col gap-16">
        <h2 id="features" className="text-center text-3xl font-semibold tracking-tight">
          Three steps, one tab
        </h2>
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 md:grid-cols-5">
            <div className={`flex flex-col gap-3 md:col-span-2 ${i % 2 ? 'md:order-2' : ''}`}>
              <p className="text-sm font-medium text-sky-400">{feature.eyebrow}</p>
              <h3 className="text-2xl font-semibold tracking-tight">{feature.title}</h3>
              <p className="text-slate-300">{feature.body}</p>
              <ul className="flex flex-col gap-1.5 text-sm text-slate-400">
                {feature.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span aria-hidden="true" className="text-sky-400">
                      ✓
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <img
              src={feature.image}
              alt={feature.alt}
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
              className="w-full rounded-xl border border-slate-800 shadow-xl shadow-black/40 md:col-span-3"
            />
          </div>
        ))}
      </section>

      <section aria-labelledby="compare" className="flex flex-col gap-6">
        <h2 id="compare" className="text-2xl font-semibold">
          How it compares
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                {COMPARISON[0].map((cell, i) => (
                  <th key={i} scope="col" className={`py-2 pr-4 font-medium ${i === 1 ? 'text-sky-300' : 'text-slate-300'}`}>
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON.slice(1).map(([label, ...cells]) => (
                <tr key={label} className="border-b border-slate-900">
                  <th scope="row" className="py-2 pr-4 font-normal text-slate-400">
                    {label}
                  </th>
                  {cells.map((cell, i) => (
                    <td key={i} className={`py-2 pr-4 ${i === 0 ? 'text-slate-100' : 'text-slate-400'}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="privacy" className="flex flex-col gap-4">
        <h2 id="privacy" className="text-2xl font-semibold">
          Your keys never leave this tab
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-slate-300">
          <li>There is no server: the whole app runs in your browser, so there is nowhere to send your config.</li>
          <li>Your work is saved only in this browser, and Clear everything removes it.</li>
          <li>Secret values are hidden on screen until you choose to show them.</li>
        </ul>
        <p className="text-slate-400">
          Don't take our word for it:{' '}
          <a href={REPO_URL} className="text-sky-400 underline underline-offset-2">
            read the source code
          </a>
          .
        </p>
      </section>

      <section className="flex flex-col items-center gap-5 rounded-2xl border border-slate-800 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.15),transparent_70%)] px-6 py-14 text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Stop breaking your MCP config.</h2>
        <p className="max-w-md text-slate-300">Free, open source and nothing to install. Your config never leaves this tab.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPaste}
            className="rounded-lg bg-sky-700 px-5 py-2.5 font-medium text-white hover:bg-sky-600"
          >
            Paste your config
          </button>
          <a href={REPO_URL} className="rounded-lg bg-slate-800 px-5 py-2.5 hover:bg-slate-700">
            Star on GitHub
          </a>
        </div>
      </section>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-6 py-6 text-sm text-slate-400">
      <span>Made by Prachi</span>
      <span className="flex gap-4">
        <a href={REPO_URL} className="hover:text-slate-200">
          GitHub
        </a>
        <a href={`${REPO_URL}/blob/main/LICENSE`} className="hover:text-slate-200">
          MIT License
        </a>
      </span>
    </footer>
  )
}
