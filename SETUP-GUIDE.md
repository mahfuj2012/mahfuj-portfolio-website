# Mahfuj Portfolio Website — Setup Guide (GitHub + Vercel, step by step)

এই guide ধরে একবার setup করলেই website live হয়ে যাবে। তারপর সব edit
Admin Panel থেকে — code ছোঁয়ার দরকার নেই। মোট সময় লাগবে প্রায় ১৫–২০ মিনিট।
সবই free: GitHub free + Vercel Hobby (free) plan, কোনো card লাগবে না।

> ⚠️ সবচেয়ে গুরুত্বপূর্ণ কথা: zip file টা Vercel-এ drag-drop করলে website
> দেখা যাবে ঠিকই, কিন্তু Admin Panel, contact form আর save — কিছুই কাজ
> করবে না। অবশ্যই নিচের নিয়মে **GitHub থেকে import** করতে হবে।

---

## ধাপ ১ — GitHub-এ code তোলা

1. https://github.com — তোমার account (`mahfuj2012`) দিয়ে login করো।
2. উপরে ডানদিকে **+** বোতাম → **New repository**।
3. Repository name দাও: `mahfuj-portfolio-website` → **Public** বা **Private**
   যেকোনোটা (Private রাখলেও Vercel চলবে) → **Create repository**।
4. নতুন page-এ **uploading an existing file** লিংকে click করো।
5. এই zip টা unzip করে ভেতরের `mahfuj-portfolio-website` folder-এর
   **ভেতরের সব file/folder** drag করে upload box-এ ছাড়ো
   (folder টা নিজে না, তার ভেতরের জিনিসগুলো — যাতে `index.html`,
   `api/`, `assets/` সরাসরি repo-র root-এ থাকে)।
6. নিচে **Commit changes** বোতামে click করো। Upload শেষ হলে repo-তে
   `index.html`, `admin.html`, `api/index.js`, `vercel.json` দেখা যাবে।

## ধাপ ২ — Vercel-এ import করা

1. https://vercel.com — **Continue with GitHub** দিয়ে login করো
   (একই GitHub account)।
2. **Add New…** → **Project**।
3. তালিকা থেকে `mahfuj-portfolio-website` repo-র পাশে **Import**।
4. Framework Preset: **Other** রাখো। Root Directory: `./` যেমন আছে তেমন।
   Build Command / Output Directory কিছু বদলাবে না (খালি রাখো)।
5. এখনই **Deploy চাপবে না** — আগে ধাপ ৩ আর ৪ শেষ করো, নাহলে Admin
   কাজ করবে না। Deploy চেপে ফেললেও সমস্যা নেই, ধাপ ৩–৪ শেষ করে
   **Redeploy** করলেই হবে।

## ধাপ ৩ — Blob storage তৈরি করা (website-এর save করার জায়গা)

Vercel project page-এ উপরে **Storage** tab-এ যাও।

**Public store (content + ছবি):**
1. **Create Database** → **Blob** → নাম দাও `portfolio-public` →
   Access: **Public** → **Create**।
2. তৈরি হলে **Connect Project** → তোমার project select করো।
   এতে `BLOB_READ_WRITE_TOKEN` নামে একটা Environment Variable নিজে
   নিজেই যোগ হয়ে যাবে।

**Private store (password, inbox message, prompt template):**
3. আবার **Create Database** → **Blob** → নাম দাও `portfolio-private` →
   Access: **Private** → **Create**।
4. **Connect Project** → তোমার project select করো। Environment Variable-এর
   নাম জিজ্ঞেস করলে দাও: `BLOB_PRIVATE_READ_WRITE_TOKEN`
   (নামটা ঠিক এইভাবে, বড় হাতের অক্ষরে)।
   - যদি নাম বদলানোর option না পাও বা ঝামেলা হয়, private store বাদ
     দিলেও চলবে — তখন private data encrypt হয়ে public store-এই থাকবে,
     বাইরে থেকে পড়া যাবে না। তবু private store থাকা ভালো।

## ধাপ ৪ — দুটো secret Environment Variable বসানো

Project page-এ **Settings** → **Environment Variables**। দুটো যোগ করো,
প্রতিবার **Save** চাপো, Environment হিসেবে Production + Preview +
Development তিনটাই tick রাখো:

1. **SESSION_SECRET** — লম্বা এলোমেলো লেখা। নিজে বানাতে পারো এভাবে:
   keyboard-এ এলোমেলো ৪০+ অক্ষর/সংখ্যা টাইপ করে দাও, যেমন
   `x7K9pQ2mZ8vR4tY6wN3bH5jL1sD9fG2kM7qP4xV8cR3nT6yW` — শুধু তুমিই জানবে।
   ⚠️ এটা পরে বদলালে সব login session বাতিল হবে (আবার login করতে হবে,
   data হারাবে না)। কিন্তু private store ছাড়া encrypt করা থাকলে এই
   secret বদলালে পুরনো private data আর পড়া যাবে না — তাই একবার
   বসিয়ে আর ছোঁবে না।
2. **SETUP_TOKEN** — প্রথমবার Admin account বানানোর চাবি। এলোমেলো
   ২০+ অক্ষরের কিছু দাও, কোথাও লিখে রাখো। Account তৈরি হয়ে গেলে
   এই variable টা delete করে দেবে (ধাপ ৬)।

## ধাপ ৫ — Deploy করা

1. **Deployments** tab → সবশেষ deployment-এর পাশে **⋯** → **Redeploy**
   (অথবা ধাপ ২-এ Deploy না চেপে থাকলে এখন **Deploy**)।
2. ১–২ মিনিটে তৈরি। **Visit** চাপলে তোমার website খুলবে —
   `https://mahfuj-portfolio-website.vercel.app` জাতীয় ঠিকানায়।
3. Home, Services, My Work, About Me, Testimonials, Contact — ৬টা page
   ঘুরে দেখো। Contact form থেকে নিজেকে একটা test message পাঠাও।

## ধাপ ৬ — Admin account তৈরি করা

1. Browser-এ যাও: `তোমার-website-ঠিকানা/admin.html`
2. **Create your admin account** screen আসবে:
   - Setup token: ধাপ ৪-এ বসানো SETUP_TOKEN
   - Username: `mahfuj` (বা তোমার পছন্দ)
   - Password: কমপক্ষে ১০ অক্ষরের শক্ত password, দুইবার লিখে
     **Create Account & Sign In**।
3. Dashboard খুললেই বুঝবে সব ঠিক আছে। Inbox-এ ধাপ ৫-এর test message
   টা থাকার কথা।
4. এবার Vercel → Settings → Environment Variables থেকে **SETUP_TOKEN
   delete** করে দাও। Setup screen আর কখনো আসবে না।

## প্রতিদিনের ব্যবহার (Admin Panel)

- **কাজ যোগ করা:** My Work → Add Work → screenshot Upload → title,
  description → Published tick → Save। সাথে সাথে website-এ live।
  Before ছবি দিলে visitor slider টেনে Before/After দেখবে। Prompt
  template লিখে রাখলে শুধু তুমিই দেখবে, visitor কখনোই না।
- **Concept sample সরানো:** আসল কাজ ready হলে My Work →
  **Delete All Concept Samples** → Save।
- **Review যোগ করা:** client feedback দিলে Testimonials → Add Review →
  হুবহু লেখা বসাও, permission tick, Published, Save। Home page-এর
  slider নিজে নিজেই চালু হয়ে যাবে।
- **Message পড়া:** Inbox — client-এর product photo সহ। এক click-এ
  WhatsApp/email reply।
- **রং বদলানো:** Theme / Colors → preset বাছো বা নিজের রং দাও → Save।
- সব Save server-এ হয় — refresh, অন্য browser, অন্য device, সবখানেই
  থাকবে। Rebuild/redeploy কখনোই লাগবে না content বদলাতে।

## Website update করা (code বদলালে)

GitHub repo-তে file বদলে Commit করলেই Vercel নিজে নিজে নতুন version
deploy করে দেবে। Content বদলাতে code ছোঁয়ার দরকার নেই — Admin-ই যথেষ্ট।

## Password ভুলে গেলে

1. Vercel → Storage → `portfolio-private` store খুলে `private.json`
   file টা delete করো। (সতর্কতা: Inbox message গুলোও ওই file-এই থাকে —
   দরকারি message আগে copy করে রাখো। Content আর ছবি অক্ষত থাকবে।)
2. Settings → Environment Variables-এ নতুন একটা **SETUP_TOKEN** বসাও।
3. Deployments → **Redeploy**।
4. `/admin.html` খুলে নতুন account তৈরি করো, তারপর SETUP_TOKEN আবার
   delete করে দাও।

## নিজের computer-এ চালানো (optional, developer-দের জন্য)

```
npm run dev
```
তারপর http://localhost:3000 — Admin: http://localhost:3000/admin.html
(প্রথম setup token: `local-setup-token`)। Local data `.local-data/`
folder-এ থাকে, GitHub-এ ওঠে না।

## সমস্যা হলে

- **Admin-এ "Server not configured"** → ধাপ ৩/৪ বাকি আছে, বা env var
  বসানোর পর Redeploy করা হয়নি।
- **Save হয় না / contact form error** → Blob store connect করা আছে কিনা
  আর `BLOB_READ_WRITE_TOKEN` env var আছে কিনা দেখো, তারপর Redeploy।
- **ছবি upload fail** → ৪ MB-এর বেশি ছবি browser নিজে compress করে;
  তবু fail হলে ছোট ছবি দিয়ে চেষ্টা করো (JPG/PNG/WebP)।
- **Vercel Hobby plan note:** Hobby plan ব্যক্তিগত ব্যবহারের জন্য free;
  client পাওয়া শুরু হলে Pro-তে upgrade করলে code বদলাতে হবে না,
  শুধু plan বদলালেই হবে।
