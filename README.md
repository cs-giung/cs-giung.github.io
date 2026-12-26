# Giung Nam's personal website

A statically exported ABOUT, BLOG, CV, and DRAWER website built with Next.js, React,
TypeScript, and Tailwind CSS. GitHub Pages serves the generated `out/` directory.

## Development

Use Node.js 24.2+ and npm 11+. Both `.nvmrc` and `.node-version` select Node.js 24.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. Development and production builds use separate
`.next-dev/` and `.next/` caches. Next.js ships its version-matched App Router docs under
`node_modules/next/dist/docs/app/`. For remote development, list trusted hostnames in
`NEXT_DEV_ALLOWED_ORIGINS` in an ignored `.env.development.local` file. Do not use
blanket origin wildcards.

### Dependency updates

Keep `next` and `eslint-config-next` on matching releases and commit
`package-lock.json` with dependency changes. After updating, reinstall with
`npm ci`, run the full verification and browser suite below, and smoke-test
`npm run dev` separately from the production export.

Run `npm outdated` after `npm ci` so the report compares the installed versions
from the lockfile with the registry. After updating `@playwright/test`, run
`npx playwright install chromium webkit` to install the matching browser revisions.

Keep `@types/node` on the Node.js 24 runtime line. ESLint 10 and TypeScript 7
are deferred until the lint stack supports them: `eslint-plugin-react` currently
requires ESLint 9 or earlier, and `typescript-eslint` requires TypeScript below
6.1. Do not bypass these peer requirements with `--force` or `--legacy-peer-deps`.

Check both `npm audit` and `npm audit --omit=dev`. Use compatible lockfile
updates for transitive advisories (for example, `npm audit fix --package-lock-only`),
then rerun both audits after `npm ci`. Do not use `npm audit fix --force` to bypass
peer requirements or change direct dependency ranges.

## Content

- `data/cv.yaml`: intentionally public profile, contact, and academic CV information.
- `data/blog/`: published articles, notes, and attributed excerpts.
- `data/blog-links.yaml`: curated reading links.
- `data/blog-redirects.json`: compatibility aliases for existing article URLs.
- `lib/drawer-data.ts`: image captions, source links, and dimensions for DRAWER.
- `public/drawer/`: collected WebP images and their source/rights notes.
- `public/`: reviewed assets; every file here is deployed, even if no page links to it.

Public assets use canonical filenames; retired case-sensitive PDF and figure
aliases are not exported.

`npm run new-post` saves drafts under ignored `.local/drafts/blog/` by default.
Publish only after reviewing the content, setting `draft: false`, and moving the
file into `data/blog/`. A draft flag does not make a file in a public repository
private.

Local records, environment files, assistant instructions, diagnostics, browser
reports, and unpublished materials do not belong in the public source tree.
The contact address in CV data is intentionally public; email obfuscation in the
export is an anti-harvesting measure, not secrecy.

## Checks and deployment

```sh
npm run verify
npx playwright install chromium webkit
npm run test:browser
```

`npm run check` runs publication, lint, formatting, type, and unit checks in parallel,
reports each result, and fails if any check fails. Keep the production build after
these checks: type generation and the build both write to `.next/`. Export and
browser tests must use the completed build.

Browser tests run independently across up to four local workers (two in CI). To
adjust concurrency or iterate on only the affected tests against the built export:

```sh
npm run test:browser -- --workers=6
npm run test:browser -- tests/browser/print.spec.ts --project=chromium
npm run test:browser -- --grep 'Blog titles' --project=chromium
```

Use focused tests while iterating, then run the full verification and browser suite
before shipping. The checks cover publication boundaries, lint, formatting, types,
content contracts, static exports, contact obfuscation, responsive layout, and
interactive controls.
Configure an explicit Git commit email, preferably the noreply address shown in
GitHub's email settings. Do not rely on an automatically detected local-machine
identity. After staging changes, check the actual index before committing:

```sh
npm run check:public -- --staged
git diff --cached --stat
```

The publication check is a guardrail, not a complete secret or Git-history audit.
Removing a tracked file does not remove earlier versions from repository history.

GitHub Actions validates changes and deploys main-branch builds through GitHub
Pages. Only the static site artifact is uploaded; local/browser diagnostics are
not published as workflow artifacts.

Fonts are self-hosted. See [font sources and licenses](public/fonts/README.md).
Normal builds do not contact an external font API. Optional refresh commands are
`npm run fonts:interface` and `npm run fonts:blog-cjk`.

## License

Forked from [yuneg11/yuneg11.github.io](https://github.com/yuneg11/yuneg11.github.io)
under the MIT License. Original attribution is retained in `LICENSE`. Third-party
fonts retain their licenses; attributed article excerpts and linked works retain
their original authorship. Collected images retain third-party rights; see
[image sources and rights](public/drawer/README.md).
