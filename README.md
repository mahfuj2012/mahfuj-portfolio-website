# Mahfuj Ahmed — Portfolio Website

**Graphic Designer — AI Product Visuals & Social Media Advertising**
Dhaka, Bangladesh · Working worldwide

A complete 6-page portfolio website with a real password-protected Admin
Panel, built to run free on **Vercel (Hobby) + GitHub**. No framework, no
database, no paid services.

👉 **Deploying? Follow [SETUP-GUIDE.md](SETUP-GUIDE.md) step by step**
(Bangla, click by click). Do not drag-drop the zip onto Vercel — the
backend only activates when imported from GitHub.

## Pages
- **Home** — hero, rotating specialities, stats, 11 services (2 flagship
  wide cards with Before/After slider + video preview), featured work,
  about teaser, tools, marquee, testimonials slider (auto-hides until a
  real review exists), CTA
- **Services** — all 11 services with "What's Included", filter pills,
  Get Started buttons that pre-select the service on the Contact form
- **My Work** — gallery + viewer (Before/After slider, video, keyboard,
  prev/next). Starts with 9 badged concept samples; real work is added
  from Admin and published instantly, no rebuild
- **About Me** — portrait + story
- **Testimonials** — honest empty state until the first real, permissioned
  review is published from Admin; featured panel + grid + card swap
- **Contact** — validated form with optional private product-photo upload,
  posts to the server Inbox; success only after server confirmation
- **Admin Panel** (`/admin.html`) — dashboard, every page's content,
  My Work / Services / Testimonials CRUD with reorder, Inbox with photo
  view + one-click replies, Media library + picker, Theme colors with
  presets + live preview, Website Settings + reset, account management

## Architecture
- Plain HTML/CSS/vanilla JS. One shared renderer (`assets/js/render.js`)
  bakes the .html files (`npm run prerender`) and re-renders in the
  browser when the server has newer content — built and live pages can
  never drift apart.
- One Vercel Function (`api/index.js`) for content, auth, uploads,
  contact and inbox. Storage is **Vercel Blob**: public store (content
  JSON + images) and private store (credentials, inbox, prompt
  templates). If no private store is connected, private data is
  AES-256-GCM encrypted before touching the public store.
- Security: scrypt password hashing, HMAC-signed HttpOnly session cookie,
  session invalidation on credential change, 5-attempt login lockout,
  401 on every admin/write endpoint without a session, upload type +
  signature checks with a 4 MB cap (browser compresses first), honeypot +
  rate limit on the contact form, escaped output everywhere, noindex on
  /admin and /api. First-run account creation needs a `SETUP_TOKEN`
  environment variable and disables itself afterwards — no password
  exists in code, ever.

## Environment variables (Vercel → Settings → Environment Variables)
| Name | What |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added automatically when the public Blob store is connected |
| `BLOB_PRIVATE_READ_WRITE_TOKEN` | Token of the private Blob store (recommended) |
| `SESSION_SECRET` | Long random string you invent; do not change after setup |
| `SETUP_TOKEN` | One-time first-run admin creation token; delete after setup |

## Local development
```
npm run dev        # http://localhost:3000  (admin setup token: local-setup-token)
npm run prerender  # re-bake .html files after changing default content
```
Local data lives in `.local-data/` (gitignored). Production content edits
happen in the Admin Panel and never need a redeploy.

## Content rules baked in
No invented clients, reviews, statistics or results anywhere. Concept
samples are badged as concepts. Testimonials start empty. Prompt
templates and inbox photos are private and never served to visitors.
