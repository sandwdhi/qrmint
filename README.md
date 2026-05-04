# QR Code Generator

A clean, minimal, fully client-side QR code generator built with Next.js 14.

## Features

- 8 QR types: URL, Plain Text, vCard, Email, SMS, Phone, WiFi, WhatsApp
- 5 dot styles: Classic, Rounded, Dots, Thin, Circle
- Custom foreground color (picker + hex input)
- Download as PNG (200 / 512 / 1024 / 2048px) or SVG
- 100% client-side — no data ever leaves your browser
- No sign-up, no watermarks, no limits

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel (recommended)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Click **Deploy** — that's it. Zero config needed.

## Deploy to Netlify

1. Push to GitHub
2. Go to [netlify.com](https://netlify.com) → Add new site → Import from Git
3. Build command: `npm run build`
4. Publish directory: `.next`
5. Click **Deploy**

## Deploy to Cloudflare Pages

```bash
npx @cloudflare/next-on-pages
```

Then follow [Cloudflare's Next.js guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/).

## Tech Stack

- **Next.js 14** (App Router)
- **React 18**
- **qrcode** npm package (client-side QR matrix generation)
- **CSS Modules** (zero runtime CSS-in-JS)
- **TypeScript**

## Project Structure

```
app/
├── layout.tsx          # Root layout with fonts + metadata
├── page.tsx            # Home page (server component)
├── globals.css         # Global CSS variables + reset
├── QRGenerator.tsx     # Main client component
└── QRGenerator.module.css  # Scoped styles
```

## Adding More QR Types

1. Add a new entry to the `TYPES` array in `QRGenerator.tsx`
2. Add a case to the `buildContent()` function
3. Add the form JSX in the form section

## License

MIT — free to use, modify, and deploy.
