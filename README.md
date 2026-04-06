# pdf2markdown

`pdf2markdown` is a monorepo for converting PDF files into Markdown.

It includes:

- a core conversion library in `packages/core`
- a CLI for converting PDFs from the terminal
- a browser-based frontend in `apps/frontend`

## Features

- PDF to Markdown conversion
- Table detection
- Heading detection
- Bold and italic detection
- Line normalization
- CJK spacing normalization
- Optional image extraction
- Truncation diagnostics
- Markdown preview in the web UI

## Requirements

- Node.js 20 or newer
- pnpm 10.12.4 or newer

## Getting started

Install dependencies:

```bash
pnpm install
```

Start development mode:

```bash
pnpm dev
```

Build the workspace:

```bash
pnpm build
```

Run linting:

```bash
pnpm lint
```

Run type checking:

```bash
pnpm typecheck
```

## CLI

The core package exposes a `pdf2md` command after it has been built.

```bash
pnpm --filter @pdf2md/core build
node packages/core/dist/cli.js path/to/file.pdf > output.md
```

## Library usage

```ts
import { convertPdfToMarkdown } from "@pdf2md/core"

const markdown = await convertPdfToMarkdown(pdfBytes)
```

If you also need extracted images, use `convertPdfToMarkdownWithAssets`.

## Frontend

The frontend is a React + Vite app that lets you upload a PDF, tweak conversion options, and preview the generated Markdown in the browser.

## License

This project is licensed under the GNU Affero General Public License v3.0 or later. See [LICENSE](LICENSE).

It depends on MuPDF / MuPDF.js through the `mupdf` package. MuPDF.js is AGPL-licensed, so make sure any use, distribution, or hosted deployment of this project complies with the AGPL terms.
