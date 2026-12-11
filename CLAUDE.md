# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this repo is

A working repository for the **TB & IGRA with Full Automation** topic — tuberculosis
infection (TBI/LTBI) screening by Interferon-Gamma Release Assay on fully automated
laboratory systems.

The repo holds research notes, an installed skill set, and one static web app
(`app/`). There is no build, test, or lint tooling — do not invent commands. Add them
to this file when real tooling arrives.

### `app/` — OFC Illustrate Composer

A single-file web app (`app/index.html`, vanilla JS, no build step; open it in Chrome).
It composes an illustration **only from files in the user's own illustration library**,
picked as local folders in the browser (SVG / AI / PDF / PNG / JPG). SVGs with named
top-level groups are split into reusable parts; `.ai` files are rasterised with the
vendored pdf.js in `app/vendor/`. The hard rule: never draw or generate artwork that is
not in the loaded library. The library itself lives on the user's Mac and is not in
this repo; once picked it is remembered in the browser's IndexedDB.

Two ways of choosing items: keyword matching of the prompt against file/layer names
(no network), or — when the user enters an Anthropic API key — a vision call
(`claude-opus-5-5`, structured output) that sees the source image plus contact sheets
of the library and returns item ids with positions. Ids not in the library are dropped.
`app/vendor/anthropic-sdk.js` is `@anthropic-ai/sdk` 1.12.0 bundled as an IIFE
(`esbuild --bundle --format=iife --global-name=AnthropicSDK`) because module scripts do
not load from `file://`. The vision path has only been tested against a mocked API.

## Layout

```
CLAUDE.md                              this file
docs/roche-image-sources-tb-igra.md    catalogue of Roche image sources for the topic
docs/cobas-5800/                       interactive hotspot PDF of the cobas 5800 + its generator
                                       (node make_explore_pdf.js; needs playwright). English + Bangla;
                                       the Bangla text is an unreviewed translation
app/index.html                         OFC Illustrate Composer (static web app)
app/vendor/                            pdf.js 3.11.174 (reads .ai) and the bundled Anthropic SDK
skills-lock.json                       skill manifest (source + path + hash per skill)
.agents/skills/<name>/                 installed skills (real files)
.claude/skills/<name>                  symlinks into .agents/skills/
```

## Skills

Seven are installed. Six trigger on their own; one needs to be asked for.

| Skill | Source | Invocation |
|---|---|---|
| `karpathy-guidelines` | multica-ai/andrej-karpathy-skills | automatic |
| `scrutinize` | thananon/9arm-skills | automatic |
| `frontend-design` | anthropics/skills | automatic |
| `find-skills` | vercel-labs/skills | automatic |
| `grilling` | mattpocock/skills | automatic |
| `domain-modeling` | mattpocock/skills | automatic |
| `grill-with-docs` | mattpocock/skills | `/grill-with-docs` only — wraps the two above it |

### Installing more

Install **into the project and commit them** — do not use the `-g` / global flag, even
though `find-skills` suggests it. Skills belong to this repo so they travel with it.

```bash
npx skills add https://github.com/<owner>/<repo> --skill <name>
```

Then read the skill's `SKILL.md` before relying on it (installed skills run with full
agent permissions), and commit `.agents/`, `.claude/`, and `skills-lock.json` together.

### Overlap to be aware of

`frontend-design` covers similar ground to the built-in `artifact-design` skill. When
publishing an Artifact, load `artifact-design` as the tooling requires, and use
`frontend-design` for aesthetic direction on top of it.

## Environment constraints

**General web access is blocked.** The network policy rejects outbound CONNECT for
`roche.com`, `diagnostics.roche.com`, news mirrors, and even Wikipedia (gateway returns
403). This means:

- `WebSearch` **works** — it goes through a separate channel.
- `WebFetch` and `curl` to arbitrary hosts **fail**. Do not promise to download a file,
  scrape a page, or verify a link's contents.
- npm registry and GitHub (via the git proxy) are reachable, so `npx skills add` works.

Check `curl -sS "$HTTPS_PROXY/__agentproxy/status"` to see current policy denials before
concluding something is broken. Never disable TLS verification or unset `HTTPS_PROXY`.

When a source cannot be fetched, say so plainly and hand over the URL rather than
describing page contents you have not seen.

## Conventions

- **Branch:** develop on `claude/tb-igra-full-automation-dmwlwv`. Never push elsewhere
  without explicit permission.
- **Push:** `git push -u origin <branch>`. A stop hook fails the turn on untracked
  files, so commit and push before finishing.
- **Pull requests:** only when explicitly asked.
- **Language:** the user writes in Thai — reply in Thai. Keep commit messages, code, and
  documentation in English.

## Domain notes

Terminology worth keeping straight when writing about the topic:

| Term | Meaning |
|---|---|
| TBI / LTBI | Tuberculosis infection / latent TB infection — infected, not diseased |
| IGRA | Interferon-Gamma Release Assay — blood test measuring IFN-γ released by T cells |
| ESAT-6, CFP-10 | *M. tuberculosis*-specific antigens, absent from BCG and most NTM |
| TST | Tuberculin Skin Test (Mantoux) — the older method IGRA is compared against |
| Indeterminate | Result where controls fail, common in immunosuppressed patients |
| TLA | Total Lab Automation |
| TAT | Turnaround time |

Two facts that are easy to get wrong: **IGRA cannot distinguish latent infection from
active disease** — a positive result always needs clinical and radiographic correlation.
And IGRA's advantage over TST is specificity from BCG vaccination, not sensitivity.

If the domain model grows, `domain-modeling` maintains `CONTEXT.md` as a glossary and
`docs/adr/` for decisions. Neither exists yet; create them lazily when there is something
real to record.
