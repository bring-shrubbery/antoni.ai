# antoni.cv

A single-page CV and portfolio built with [Astro](https://astro.build) and
deployed as a fully static site. The page itself is one React island
(`src/components/Profile.tsx`, loaded with `client:load`) styled with
Tailwind CSS v4.

## Commands

Use pnpm.

| Command        | Action                                                          |
| :------------- | :-------------------------------------------------------------- |
| `pnpm install` | Install dependencies                                            |
| `pnpm dev`     | Start the dev server (with the content editor) at `localhost:4321` |
| `pnpm build`   | Build the static site into `dist/`, then run `scripts/check-dist.mjs` |
| `pnpm preview` | Serve the built `dist/` locally                                 |
| `pnpm run deploy` | Build and deploy to Cloudflare by hand (normally not needed) |

When starting the dev server, use background mode:

```
pnpm astro dev --background
```

Manage it with `pnpm astro dev stop`, `pnpm astro dev status` and `pnpm astro dev logs`.

## Content

Everything on the site comes from local files and is read at build time:

- `content/profile.json`: the CV. `general` (name, byline, about, profile
  photo, links) and the sections `contact`, `workExperience`, `education`,
  `projects`, `volunteering`, `certifications`, each `{ name, items }`.
  Descriptions and the about text are Markdown. Types and the fields the
  editor shows per section are in `src/data/profile.ts`.
- `data/media/`: images and videos, referenced from `profile.json` by
  filename (`profilePhoto`, and `attachments: [{ "file": "..." }]`). Images
  are resized to WebP during the build (`src/data/media.ts`); their size comes
  from the file, so nothing else needs to be recorded.

Also generated from the content: `/cv.md` (the CV as Markdown; `/api/markdown`
redirects there through `public/_redirects`) and `/sitemap.xml`.

## Content editing

On the dev server, the toolbar's "Edit content" app (in `editor/`) edits the
site in place: the general details and links, the profile photo, and every
section's items (fields, order, adding and removing, project media uploads).
It writes `content/profile.json`, saves uploads into `data/media/`, and moves
media nothing refers to any more into `data/.trash/<session>/<original path>`.
None of it is in production builds; `scripts/check-dist.mjs` fails the build if
it ever is.

When committing content edits: review `git status` and `git diff` for
`content/` and `data/`, and commit them together (media are in git;
`data/.trash` is ignored). Empty `data/.trash` only when asked.

## Git

- Work directly on `main`; don't create a branch or a pull request unless
  asked.
- Commit finished work without waiting to be asked: once a change is done and
  checked, commit it.
- Don't push unless asked (see Deploying).

## Deploying

The site is fully static and hosted on Cloudflare Workers as static assets
(`wrangler.jsonc`): there is no Worker script, nothing runs per request.
Workers Builds is connected to the GitHub repository, so every push to `main`
runs `pnpm build` and `npx wrangler deploy`. Pushing `main` is the production
release, so push only when what's committed is ready to go live.

## Notes

- ES modules throughout (`"type": "module"`).
- React 19 and Tailwind CSS v4 (configured in `src/styles.css`, loaded through
  `@tailwindcss/vite`). `@/*` maps to `src/*`.
- Dark mode: `src/layouts/Layout.astro` applies the saved or system theme
  before paint; `src/components/dark-mode-toggle.tsx` switches it and stores it
  under the `theme` key in localStorage.

## Documentation

- [Astro](https://docs.astro.build)
- [Dev toolbar apps](https://docs.astro.build/en/recipes/making-toolbar-apps/)
- [Images](https://docs.astro.build/en/guides/images/)
