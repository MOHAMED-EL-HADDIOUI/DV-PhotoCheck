<p align="center">
  <img src="public/logo.svg" alt="DV PhotoCheck logo" width="96" height="96" />
</p>

<h1 align="center">DV PhotoCheck</h1>

<p align="center">
  Privacy-first U.S. Diversity Visa photo compliance checker.
</p>

## Overview

DV PhotoCheck helps applicants prepare a U.S. Diversity Visa (DV) entry photo for the current requirements profile `us-dv-entry-2026.1`.

The photo is analyzed locally in the browser. The app measures face position, composition, expression, background, lighting, and image quality, then explains what passed, what needs correction, and what must be confirmed manually.

## Disclaimer

DV PhotoCheck is an independent tool. It is **not** a U.S. Department of State tool and is **not** affiliated with the U.S. government. A passing report does **not** guarantee acceptance. Always verify the current instructions at [travel.state.gov](https://travel.state.gov) before submitting your entry.

## Key requirements checked

- Exactly `600 × 600` pixels
- JPEG file, max `240,000` bytes
- sRGB colour handling
- Exactly one clearly identifiable face
- Full head visible and horizontally centred
- Head height between `50%` and `69%` of the image
- Eye line between `56%` and `69%` from the bottom
- Neutral expression, eyes open
- Plain white or off-white background
- Acceptable focus, lighting, resolution, and compression quality
- Human confirmations for recency, current appearance, no digital alteration, eyewear, headphones, clothing, and headwear

## Privacy-first design

- Photos are processed in the browser.
- Photos are not uploaded to a server.
- No remote image optimizer is used.
- The editor re-renders from the original decode and never overwrites the source file.
- AI assistant chat text, and only chat text, is sent to NVIDIA NIM when the assistant is used.
- Developer credit: [MOHAMED EL HADDIOUI](https://www.linkedin.com/in/mohamed-el-haddioui/), Software & AI Engineer.

## Features

- Local photo upload and preview
- Browser-based face and background analysis with MediaPipe
- Detailed results with pass / correction / review checks
- Required human confirmation flow
- Non-destructive photo editor for crop, rotate, resize, and JPEG compression
- Final export re-analysis before download
- Signed JSON validation report download
- English, French, Arabic, and Spanish interface
- RTL-aware Arabic layout
- AI support assistant powered by NVIDIA NIM

## Tech stack

- Next.js `16.4.4` custom fork
- React `19.3.0`
- TypeScript
- Tailwind CSS v4
- Turbopack
- MediaPipe Tasks Vision
- Lucide icons
- NVIDIA NIM API via `/api/support`

## Project structure

```text
src/
  app/
    [lang]/          locale-aware pages
    api/support/     AI assistant API route
  components/
  i18n/
    messages/        English, French, Spanish, Arabic catalogs
  lib/
    analysis/
    computer-vision/
    editor/
    requirements/
    support/
    validation/
  providers/
  types/
public/
  logo.svg
  mediapipe/
  models/
```

## Getting started

Requirements:

- Node.js `>=20.9.0`
- npm

Install dependencies:

```bash
npm install
```

Run the local development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Create `.env.local` from the example:

```bash
cp .env.example .env.local
```

Available variables:

- `NVIDIA_API_KEY` — required for the AI support assistant
- `NVIDIA_BASE_URL` — optional, defaults to `https://integrate.api.nvidia.com/v1`
- `NVIDIA_MODEL` — optional, defaults to `nvidia/nemotron-3.5-super-vl-120b-a12b`

Never commit `.env.local`.

## Scripts

- `npm run dev` — start development server
- `npm run build` — production build
- `npm run start` — start production server
- `npm run typecheck` — run TypeScript check
- `npm run lint` — run ESLint
- `npm run test` — run unit tests
- `npm run test:e2e` — run Playwright tests
- `npm run assets:models` — download local model assets

## Typical workflow

1. Upload your photo.
2. Preview the selected photo.
3. Run local analysis.
4. Review automated checks.
5. Complete the required human confirmations.
6. Use the editor only if cropping or JPEG compression is needed.
7. Download the final JPEG and keep the JSON report.

## Links

- Official photo requirements: [Digital Image Requirements](https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html)
- DV program: [travel.state.gov](https://travel.state.gov)
- LinkedIn: [MOHAMED EL HADDIOUI](https://www.linkedin.com/in/mohamed-el-haddioui/)
- GitHub: [MOHAMED-EL-HADDIOUI](https://github.com/MOHAMED-EL-HADDIOUI)
- Portfolio: [mohamed-el-haddioui.vercel.app](https://mohamed-el-haddioui.vercel.app/)

## License

No license has been published yet.
