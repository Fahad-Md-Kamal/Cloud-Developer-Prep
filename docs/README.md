# Adding a new page to this site

This file is **not** part of the built site — Zensical excludes `README.md`
automatically since this folder already has its own `index.md`. Safe to keep
here for anyone (or any agent) editing content.

## `docs/` is organized into subdirectories matching the nav

As of 2026-10-09, `docs/*.md` is no longer flat — every file lives
under a subdirectory matching its top-level nav domain (e.g.
`docs/database/postgresql-for-scale.md`,
`docs/python/web-frameworks/django/django-orm.md`,
`docs/frontend/js-ts/react-and-react-native.md`). Only `index.md`
stays at `docs/` root, as the site's entry point.
Put a new file in the subdirectory matching where it belongs in the
nav — don't drop it back at the flat root. The top-level domains
are: Computer Science Fundamentals, Frontend, Python, Rust, Backend, Architecture, Microservices &
Distributed Systems, Software Testing, Cyber Security, Database, Data Engineering,
Cloud (AWS), DevOps, AI & LLM, Machine Learning, Algorithms, and Interview
Prep (plus Home).

Internal links between pages are normal relative Markdown paths from
the linking file's own location — `../other-group/page.md` to link
across subdirectories, `page.md` (or `../page.md`, `../../page.md`)
within or above the current one. Zensical resolves these the same way
any relative link resolves; there's no docs-root-relative shortcut.

## Steps

1. **Create the file** under the right subdirectory, with frontmatter:

   ```markdown
   ---
   title: My New Topic
   ---

   # My New Topic

   Content here — headings, admonitions (`!!! note`/`!!! success`/`!!! danger`),
   tables, fenced code blocks, `def_list` definition lists, and Mermaid
   diagrams (` ```mermaid `) all work.
   ```

2. **Add it to `nav` in `zensical.toml`** (repo root), with its path
   relative to `docs/`:

   ```toml
   nav = [
     { "Home" = "index.md" },
     ...
     { "My New Topic" = "some-group/my-new-topic.md" },
   ]
   ```

   Zensical builds *any* `.md` file under `docs/` whether or not it's in
   `nav` — but without a `nav` entry the page has no sidebar link.

3. **(Optional) Link it from `docs/index.md`** too, matching the existing
   topic bullets, so it shows up on the hub page.

4. **Regenerate the PDF-export nav manifest** whenever `nav` changes:

   ```bash
   python3 scripts/generate_nav_manifest.py
   ```

   This writes `docs/nav-order.json`, which the in-browser "Download PDF"
   button (`docs/javascripts/download-pdf.js`) fetches to know every page
   and the order to assemble them in. It's regenerated automatically in
   CI before every deploy, but a stale local copy means the button won't
   include a page you just added when testing with `zensical serve`.

## Animated "live traffic" diagrams

For a flow, use an animated SVG where packets travel hop by hop (see the
Docker, VPC, API gateway and Kubernetes pages). Static SVG stays right
for structure or side-by-side comparisons.

- **Generator:** `scripts/flowgen.py`. Working example:
  `python3 scripts/example_flow_diagram.py` prints an `<svg>` to paste
  into a page, with a blank line before and after it.
- **Two modes:**
    - **`stream()` (preferred for flows):** every flow loops at once, with
      several packets each, in its own color. Nodes ring in the color of
      the flow that reaches them. Add a `legend()` that names each color.
    - **`packet()` + `caption()` (for ordered stories):** one packet at a
      time on a shared timeline, with captions. Use it when order is the
      point (a rolling update, a startup sequence).
- **How it works:** SMIL only (`<animateMotion>`, `<animate>`), no CSS or
  JS. Packets follow waypoints, labels can change along the path, and
  dashed links flow.
- **Raw-HTML rules apply:** no `<style>` tag, no blank lines, no HTML
  comments, and no Markdown syntax (backticks, `*`, `__x__`) inside the
  SVG (see CLAUDE.md section 7). The generator's output already follows
  them, including escaping those characters.
- **Check it:** `zensical build --clean` does not play animations, so
  preview with `zensical serve` and watch a few loops.

## Verify before pushing

```bash
zensical build --clean   # full rebuild; warns on broken internal links
zensical serve           # local preview, live-reloads on save
```

## This repo is private — see CLAUDE.md before adding real names

This repo holds real client/employer-confidential content directly in
`docs/**/*.md` (see the root `CLAUDE.md`, "This repo must stay PRIVATE").
That's only safe as long as the repo's GitHub visibility stays private —
if you're ever asked to make it public again, that requires a full pass
over `docs/**/*.md` to genericize real names first, starting with
`docs/interview-prep/project-stories.md`.
`docs/interview-prep/meeting-intelligence-case-study.md` is
already anonymized (no real project name or client-identifying detail)
and doesn't need that pass.
