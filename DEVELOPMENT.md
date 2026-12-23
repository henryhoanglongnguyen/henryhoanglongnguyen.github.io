# Personal Portfolio

A bilingual portfolio built as **one standalone HTML file** for GitHub User Pages. English opens by default. Visitors can switch to Vietnamese, follow section links, expand project case studies, and switch between light and dark themes. The initial theme follows the operating system.

The build uses TypeScript and React to generate HTML. The browser receives the rendered page, a second language template, embedded fonts and CSS, and a small script for interaction. No application server, database, API credentials, or browser-side React bundle is required.

## Local preview

Use Node.js 24.2 or later and npm. From the project root, run

```sh
npm ci
npm run preview
```

Open **`private/Portfolio.html`** directly in your browser. The root `index.html` is the build template. To rebuild automatically after editing, run `npm run dev` and refresh the browser after each successful build. Stop the watcher with Ctrl+C. Neither command opens a network port.

| Command | Content source | Result |
| --- | --- | --- |
| `npm run preview` | `private/portfolio.json` or the example | Builds the offline preview once |
| `npm run dev` | Same as preview | Watches the source files and rebuilds the offline preview |
| `npm run build` | `content/example.json` only | Writes `dist/index.html` for verification |
| `npm run release` | Requires `PORTFOLIO_RELEASE_JSON` | Builds the reviewed file locally. Does not deploy |

## Editing the portfolio

The local working copy is **`private/portfolio.json`**. On a fresh checkout, create it from [the sample](content/example.json) if it does not exist. Keep a single `hero` record and a unique, stable `id` for each section. Set the order in the `sections` array. The renderer groups related projects, research, awards and other recurring entries.

Each record has an `en` and a `vi` object. Each translation has a required `title` and optional `subtitle`, `text`, `url` and `fields`. Separate paragraphs with `\n\n`. Use one line per skill or research interest. For project diagrams, put steps separated by `→` in `fields.Workflow`, with one workflow per line. Use HTTPS or mailto links. See [the content types](src/model.ts) and [case study fields](src/CaseStudy.tsx).

The optional `private/cv.local` contains the absolute path of a local PDF up to 5 MiB. The preview links to that original file. Moving the PDF requires updating the path and rebuilding. The public build never reads the pointer.

**Do not share the private HTML.** It contains both languages and can include contact information and the local CV path. Private content, generated files, databases and PDFs are ignored by Git. No earlier editor data is imported during a build.

## Checks

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run ui
```

The browser checks use sample content. They cover navigation, keyboard access, case studies, language switching, system theme changes, responsive layouts and the page without JavaScript.

## Publishing after review

The target is [GitHub User Pages](https://henryhoanglongnguyen.github.io/) at the site root. The release workflow is restricted to `main` in `henryhoanglongnguyen/henryhoanglongnguyen.github.io`. Changes to source files do not deploy the site.

1. Review the two translations, external links and optional images. Prepare a JSON file locally containing only the material approved for the website. Everything in the rendered page can be read by visitors. Never commit a real profile or a PDF.
2. Run the checks. Supply the reviewed JSON as the GitHub Actions repository secret named `PORTFOLIO_RELEASE_JSON`. For example, use the authenticated GitHub CLI with standard input redirected from the reviewed file. Keep personal information out of command arguments and workflow inputs.
3. Select GitHub Actions as the Pages source. Run **Publish reviewed static portfolio** on `main` and confirm the review. The workflow passes the JSON only to the rendering step. It fails if the secret is absent or invalid. The rendered file is published through a Pages artifact with a one-day retention period.
4. Verify the live site, then remove all temporary release secrets. Recreate them from reviewed content for the next release. Updating the README does not trigger a deployment.

### Optional public CV

The default release omits both the CV and its links. To include it, review the entire PDF, including metadata, embedded files and contact details. Anyone can download and redistribute the published file. Removing the secrets later does not unpublish it.

Before dispatch, join the lowercase SHA-256 hex digest of the approved PDF, a literal colon and its single-line standard Base64 encoding. Split this string into three consecutive, nonempty parts of roughly equal size, each at most 48,000 characters. Store them in order as temporary Actions secrets named `PORTFOLIO_CV_1`, `PORTFOLIO_CV_2` and `PORTFOLIO_CV_3`. This supports up to 107,949 PDF bytes. Keep these values out of logs and command arguments.

Enable **include_cv** for that run. The build checks the digest and PDF markers before writing `/CV.pdf` alongside the HTML. Verify the downloaded file against the original digest. To withdraw the CV from the current site, publish again with **include_cv** turned off. Previously downloaded copies may remain available.

## Source map

- `src/Page.tsx` and `src/CaseStudy.tsx` render the two language versions.
- `src/site.js` handles navigation, language, theme and the footer year.
- `src/style.css` contains the responsive layout.
- `scripts/build.mjs` embeds the page assets and font licenses into the HTML.
- `scripts/dev.mjs` watches files on the local machine.
