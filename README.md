# PlayMind

<div align="center">

### Play. Think. Discover.

A quiz platform for football, anime, and personality tests.

[**Open PlayMind**](https://playmind-ai2.pages.dev/) · [Report an issue](https://github.com/massanovsalimkhan-khanveil/playmind/issues)

</div>

---

## Overview

PlayMind is a web project built to make testing knowledge and discovering interests simple and engaging. The platform is being developed one feature at a time.

## Categories

| Category | Status | Description |
| --- | --- | --- |
| Football | Available | Test your football knowledge with an interactive quiz. |
| Anime | Available | Ten trivia questions from Naruto, One Piece, and Demon Slayer. |
| Personality | Available | A playful strengths quiz with four possible results. |

## Tech Stack

- **Astro** — site framework
- **TypeScript** — typed JavaScript
- **React** — interactive UI components

## Project Status

- [x] Homepage
- [x] Football and World Cup quizzes
- [x] Anime trivia quiz
- [x] Personality strengths quiz
- [ ] More quizzes and features

## Run Locally

### Requirements

- [Node.js](https://nodejs.org/)
- npm

### Setup

```bash
git clone https://github.com/massanovsalimkhan-khanveil/playmind.git
cd playmind
npm install
npm run dev
```

Open the local URL shown in your terminal.

## Website translation

The language selector translates page text into 18 languages through Google Cloud Translation. On the deployed Cloudflare Pages project:

1. Enable the Cloud Translation - Basic API in Google Cloud and create an API key restricted to that API.
2. Add the key as a Cloudflare Pages secret named `GOOGLE_TRANSLATE_API_KEY`.
3. Set an API quota and billing budget in Google Cloud before opening the site to public traffic.

The key stays server-side in `functions/api/translate.ts`. Translations are cached in the browser and at Cloudflare's edge to reduce repeat API usage. The API currently includes 500,000 free characters per month; additional standard translation is priced at $20 per million characters. Check the [current pricing](https://cloud.google.com/translate/pricing) before enabling billing.

### Production Build

```bash
npm run build
```

## Goals

Keep the experience clear and accessible while expanding the collection of quizzes and categories.

---

<div align="center">

Built by [khanveil](https://github.com/massanovsalimkhan-khanveil)

</div>
