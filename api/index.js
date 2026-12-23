/* Single Vercel Function for the whole backend.
   Storage: Vercel Blob — public store (content + public images) and
   private store (credentials, inbox, prompt templates). No database.
   Local development: set LOCAL_DEV=1 and storage falls back to .local-data/
   so the full flow can be tested before deploying. In production, missing
   Blob tokens = clear 503, never silent data loss. */
"use strict";
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PUBLIC_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || "";
const PRIVATE_TOKEN = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN || PUBLIC_TOKEN;
const SESSION_SECRET = process.env.SESSION_SECRET || (process.env.LOCAL_DEV ? "local-dev-secret-change-me" : "");
const SETUP_TOKEN = process.env.SETUP_TOKEN || (process.env.LOCAL_DEV ? "local-setup-token" : "");
const LOCAL = !!process.env.LOCAL_DEV && !PUBLIC_TOKEN;
const LOCAL_DIR = path.join(process.cwd(), ".local-data");
const CONTENT_PATH = "content.json";
const PRIVATE_PATH = "private.json";
const MAX_BODY = 4.4 * 1024 * 1024;
const MAX_UPLOAD = 4 * 1024 * 1024;

let blob = null;
try { blob = require("@vercel/blob"); } catch (e) { blob = null; }

/* ---------------- storage ---------------- */
function localFile(name) { return path.join(LOCAL_DIR, name); }
async function storePut(pathname, body, opts) {
  opts = opts || {};
  if (LOCAL) {
    fs.mkdirSync(path.dirname(localFile(pathname)), { recursive: true });
    fs.writeFileSync(localFile(pathname), body);
    return { url: "/api/img/" + pathname.split("/").pop(), pathname };
  }
  if (!blob) throw new Error("Blob SDK unavailable");
  const token = opts.access === "private" ? PRIVATE_TOKEN : PUBLIC_TOKEN;
  if (!token) throw new Error("Blob token not configured");
  return blob.put(pathname, body, {
    access: opts.access || "public",
    token,
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
    contentType: opts.contentType || "application/octet-stream"
  });
}
async function storeGetText(pathname, access) {
  if (LOCAL) {
    try { return fs.readFileSync(localFile(pathname), "utf8"); } catch (e) { return null; }
  }
  if (!blob) return null;
  const token = access === "private" ? PRIVATE_TOKEN : PUBLIC_TOKEN;
  if (!token) return null;
  try {
    if (typeof blob.get === "function") {
      const res = await blob.get(pathname, { access: access || "public", token });
      if (res && res.stream) return await new Response(res.stream).text();
      if (res && res.blob && res.blob.url) {
        const r = await fetch(res.blob.url, { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
        return r.ok ? await r.text() : null;
      }
    }
    const listed = await blob.list({ prefix: pathname, token });
    const found = (listed.blobs || []).filter(b => b.pathname === pathname)[0];
    if (!found) return null;
    const url = found.downloadUrl || found.url;
    const r = await fetch(url, { headers: access === "private" ? { Authorization: "Bearer " + token } : {}, cache: "no-store" });
    return r.ok ? await r.text() : null;
  } catch (e) { return null; }
}
async function storeList(prefix) {
  if (LOCAL) {
    const dir = localFile(prefix);
    try {
      return fs.readdirSync(dir).map(name => {
        const st = fs.statSync(path.join(dir, name));
        return { pathname: prefix + name, url: "/api/img/" + name, size: st.size, uploadedAt: st.mtime.toISOString() };
      });
    } catch (e) { return []; }
  }
  if (!blob || !PUBLIC_TOKEN) return [];
  const listed = await blob.list({ prefix, token: PUBLIC_TOKEN });
  return listed.blobs || [];
}
async function storeDelete(urlOrPath) {
  if (LOCAL) {
    const name = path.basename(String(urlOrPath));
    try { fs.unlinkSync(localFile("uploads/" + name)); } catch (e) {}
    return;
  }
  if (blob && PUBLIC_TOKEN) await blob.del(urlOrPath, { token: PUBLIC_TOKEN });
}

async function readJSON(pathname, access, fallback) {
  const text = await storeGetText(pathname, access);
  if (!text) return fallback;
  try { return JSON.parse(text); } catch (e) { return fallback; }
}
async function writeJSON(pathname, obj, access) {
  await storePut(pathname, JSON.stringify(obj), { access, contentType: "application/json" });
}
const emptyPrivate = () => ({ credentials: null, lockout: { fails: 0, until: 0 }, messages: [], promptTemplates: {},
  social: { reviews: [], comments: [], settings: { reviewsOn: true, commentsOn: true, requireApproval: false } } });
function socialOf(priv) {
  if (!priv.social || typeof priv.social !== "object") priv.social = { reviews: [], comments: [], settings: {} };
  if (!Array.isArray(priv.social.reviews)) priv.social.reviews = [];
  if (!Array.isArray(priv.social.comments)) priv.social.comments = [];
  priv.social.settings = Object.assign({ reviewsOn: true, commentsOn: true, requireApproval: false }, priv.social.settings || {});
  return priv.social;
}
function publicSocial(priv) {
  const soc = socialOf(priv);
  const reviews = soc.reviews.filter(r => r.status === "approved");
  const comments = soc.comments.filter(c => c.status === "approved");
  const total = reviews.reduce((a, r) => a + (Number(r.rating) || 0), 0);
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(r => { if (distribution[r.rating] !== undefined) distribution[r.rating]++; });
  const commentCounts = {};
  comments.forEach(c => { commentCounts[c.workId] = (commentCounts[c.workId] || 0) + 1; });
  return {
    settings: { reviewsOn: soc.settings.reviewsOn, commentsOn: soc.settings.commentsOn },
    reviews, comments, commentCounts,
    summary: { count: reviews.length, average: reviews.length ? Math.round(total / reviews.length * 10) / 10 : 0, distribution }
  };
}
const socialHits = new Map();
function socialRateLimited(ip) {
  const now = Date.now(), windowMs = 3600 * 1000;
  const hits = (socialHits.get(ip) || []).filter(t => now - t < windowMs);
  hits.push(now); socialHits.set(ip, hits);
  return hits.length > 8;
}
function cleanText(v, max) { return String(v || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max); }
/* Preferred: a dedicated private Blob store (BLOB_PRIVATE_READ_WRITE_TOKEN).
   If only the public store is connected, private data is AES-256-GCM
   encrypted with a key derived from SESSION_SECRET before it touches the
   public store, so credentials/inbox/templates are never readable. */
const HAS_PRIVATE_STORE = !!process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
function privateKey() { return crypto.createHash("sha256").update("private-store:" + SESSION_SECRET).digest(); }
function encryptPrivate(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", privateKey(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: enc.toString("base64") });
}
function decryptPrivate(text) {
  try {
    const pack = JSON.parse(text);
    const decipher = crypto.createDecipheriv("aes-256-gcm", privateKey(), Buffer.from(pack.iv, "base64"));
    decipher.setAuthTag(Buffer.from(pack.tag, "base64"));
    return JSON.parse(Buffer.concat([decipher.update(Buffer.from(pack.data, "base64")), decipher.final()]).toString("utf8"));
  } catch (e) { return {}; }
}
async function readPrivate() {
  if (LOCAL || HAS_PRIVATE_STORE) return Object.assign(emptyPrivate(), await readJSON(PRIVATE_PATH, "private", {}));
  const text = await storeGetText("private.json.enc", "public");
  return Object.assign(emptyPrivate(), text ? decryptPrivate(text) : {});
}
async function writePrivate(p) {
  if (LOCAL || HAS_PRIVATE_STORE) return writeJSON(PRIVATE_PATH, p, "private");
  await storePut("private.json.enc", encryptPrivate(p), { access: "public", contentType: "application/json" });
}

/* ---------------- auth ---------------- */
function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString("hex");
}
function timingSafeEqual(a, b) {
  const ba = Buffer.from(String(a)), bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return body + "." + sig;
}
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach(part => {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}
async function currentSession(req) {
  if (!SESSION_SECRET) return null;
  const raw = parseCookies(req).session;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expect = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (!timingSafeEqual(sig, expect)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")); } catch (e) { return null; }
  if (!payload.exp || payload.exp < Date.now()) return null;
  const priv = await readPrivate();
  if (!priv.credentials) return null;
  if (payload.u !== priv.credentials.username) return null;
  if (payload.sv !== priv.credentials.sessionVersion) return null;
  return { username: payload.u, priv };
}
function sessionCookie(value, maxAge) {
  return "session=" + encodeURIComponent(value) + "; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=" + maxAge;
}
function issueSession(res, cred) {
  const token = signSession({ u: cred.username, sv: cred.sessionVersion, exp: Date.now() + 7 * 24 * 3600 * 1000 });
  res.setHeader("Set-Cookie", sessionCookie(token, 7 * 24 * 3600));
}

/* ---------------- helpers ---------------- */
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined && req.body !== null) {
      if (typeof req.body === "object") return resolve(req.body);
      try { return resolve(JSON.parse(req.body)); } catch (e) { return resolve({}); }
    }
    let size = 0; const chunks = [];
    req.on("data", ch => { size += ch.length; if (size > MAX_BODY) { reject(new Error("too large")); req.destroy(); } else chunks.push(ch); });
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (!text) return resolve({});
      try { resolve(JSON.parse(text)); } catch (e) { resolve({}); }
    });
    req.on("error", reject);
  });
}
function originOk(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch (e) { return false; }
}
const CONTENT_KEYS = ["version", "settings", "theme", "contact", "home", "about", "services", "work", "testimonials"];
function sanitizeContent(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  CONTENT_KEYS.forEach(k => { if (input[k] !== undefined) out[k] = input[k]; });
  if (Array.isArray(out.work)) out.work = out.work.map(w => {
    const copy = Object.assign({}, w);
    delete copy.promptTemplate; // private — stored separately, never public
    return copy;
  });
  return out;
}
function checkImage(dataUrl) {
  const m = /^data:(image\/(jpeg|png|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) return { error: "Unsupported image type. Use JPG, PNG or WebP." };
  const buf = Buffer.from(m[3], "base64");
  if (buf.length > MAX_UPLOAD) return { error: "Image is over 4 MB after compression." };
  const sig = buf.slice(0, 12);
  const isJpeg = sig[0] === 0xff && sig[1] === 0xd8;
  const isPng = sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4e && sig[3] === 0x47;
  const isWebp = sig.slice(0, 4).toString() === "RIFF" && sig.slice(8, 12).toString() === "WEBP";
  const isSvg = m[1] === "image/svg+xml";
  if (isSvg) {
    const text = buf.toString("utf8").toLowerCase();
    if (text.includes("<script") || text.includes("onload") || text.includes("javascript:")) return { error: "SVG contains scripts and was rejected." };
  } else if (!isJpeg && !isPng && !isWebp) {
    return { error: "File signature does not match an image." };
  }
  const ext = m[1] === "image/jpeg" ? "jpg" : m[1] === "image/png" ? "png" : m[1] === "image/webp" ? "webp" : "svg";
  return { buf, ext, mime: m[1] };
}
const contactHits = new Map();
function rateLimited(ip) {
  const now = Date.now(), windowMs = 3600 * 1000;
  const hits = (contactHits.get(ip) || []).filter(t => now - t < windowMs);
  hits.push(now); contactHits.set(ip, hits);
  return hits.length > 6;
}

/* ---------------- handler ---------------- */
module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, "http://localhost");
    const route = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
    const method = req.method || "GET";

    if (route.startsWith("img/") && LOCAL && method === "GET") {
      const name = path.basename(route.slice(4));
      const file = localFile("uploads/" + name);
      if (!fs.existsSync(file)) { res.statusCode = 404; return res.end("not found"); }
      const ext = name.split(".").pop().toLowerCase();
      res.setHeader("Content-Type", { jpg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml" }[ext] || "application/octet-stream");
      return res.end(fs.readFileSync(file));
    }

    if (method !== "GET" && !originOk(req)) return send(res, 403, { ok: false, error: "Bad origin" });

    /* public content */
    if (route === "content" && method === "GET") {
      const content = await readJSON(CONTENT_PATH, "public", null);
      return send(res, 200, { ok: true, content });
    }

    /* contact submit (only public write) */
    if (route === "contact" && method === "POST") {
      const body = await readBody(req);
      if (body.website) return send(res, 200, { ok: true }); // honeypot: silent drop
      const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
      if (rateLimited(ip)) return send(res, 429, { ok: false, error: "Too many messages. Please try again later or use WhatsApp." });
      const name = String(body.name || "").trim().slice(0, 120);
      const email = String(body.email || "").trim().slice(0, 200);
      const phone = String(body.phone || "").trim().slice(0, 40);
      const service = String(body.service || "").trim().slice(0, 80);
      const message = String(body.message || "").trim().slice(0, 5000);
      const photoLink = String(body.photoLink || "").trim().slice(0, 500);
      if (name.length < 2) return send(res, 400, { ok: false, error: "Please enter your name." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return send(res, 400, { ok: false, error: "Please enter a valid email." });
      if (!service) return send(res, 400, { ok: false, error: "Please choose a service." });
      if (message.length < 10) return send(res, 400, { ok: false, error: "Message is too short." });
      let photo = "";
      if (body.photo) {
        const checked = checkImage(body.photo);
        if (checked.error) return send(res, 400, { ok: false, error: checked.error });
        photo = String(body.photo); // stored inside the private inbox record only
      }
      const priv = await readPrivate();
      priv.messages.unshift({
        id: "msg-" + Date.now().toString(36) + "-" + crypto.randomBytes(3).toString("hex"),
        name, email, phone, service, message, photoLink, photo,
        read: false, at: new Date().toISOString()
      });
      await writePrivate(priv);
      return send(res, 200, { ok: true });
    }

    /* public reviews & comments */
    if (route === "social" && method === "GET") {
      const priv = await readPrivate();
      return send(res, 200, Object.assign({ ok: true }, publicSocial(priv)));
    }
    if ((route === "reviews" || route === "comments") && method === "POST") {
      const body = await readBody(req);
      if (body.website) return send(res, 200, { ok: true }); // honeypot: silent drop
      const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
      if (socialRateLimited(ip)) return send(res, 429, { ok: false, error: "Too many submissions from this connection. Please try again later." });
      const priv = await readPrivate();
      const soc = socialOf(priv);
      const name = cleanText(body.name, 60);
      if (name.length < 2) return send(res, 400, { ok: false, error: "Please enter your name." });
      const status = soc.settings.requireApproval ? "pending" : "approved";
      const base = { id: (route === "reviews" ? "rev-" : "com-") + Date.now().toString(36) + "-" + crypto.randomBytes(3).toString("hex"),
        name, status, at: new Date().toISOString() };
      if (route === "reviews") {
        if (!soc.settings.reviewsOn) return send(res, 403, { ok: false, error: "Reviews are currently closed." });
        const rating = Math.round(Number(body.rating));
        const text = cleanText(body.text, 1000);
        if (!(rating >= 1 && rating <= 5)) return send(res, 400, { ok: false, error: "Please choose a star rating." });
        if (text.length < 5) return send(res, 400, { ok: false, error: "Please write a little more in your review." });
        soc.reviews.unshift(Object.assign(base, { rating, text, serviceTag: cleanText(body.serviceTag, 80) }));
        soc.reviews = soc.reviews.slice(0, 2000);
      } else {
        if (!soc.settings.commentsOn) return send(res, 403, { ok: false, error: "Comments are currently closed." });
        const workId = cleanText(body.workId, 80);
        const text = cleanText(body.text, 600);
        if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workId)) return send(res, 400, { ok: false, error: "Missing design reference." });
        if (text.length < 2) return send(res, 400, { ok: false, error: "Please write your comment." });
        soc.comments.unshift(Object.assign(base, { workId, text }));
        soc.comments = soc.comments.slice(0, 2000);
      }
      await writePrivate(priv);
      return send(res, 200, Object.assign({ ok: true, status }, publicSocial(priv)));
    }

    /* auth status / setup / login / logout */
    if (route === "auth/status" && method === "GET") {
      const priv = await readPrivate();
      const session = await currentSession(req);
      return send(res, 200, { ok: true, needsSetup: !priv.credentials, loggedIn: !!session, username: session ? session.username : null, configured: !!(SESSION_SECRET && (LOCAL || PUBLIC_TOKEN)) });
    }
    if (route === "auth/setup" && method === "POST") {
      if (!SESSION_SECRET) return send(res, 503, { ok: false, error: "SESSION_SECRET is not set in Vercel Environment Variables." });
      const body = await readBody(req);
      const priv = await readPrivate();
      if (priv.credentials) return send(res, 403, { ok: false, error: "Admin account already exists. Setup is disabled." });
      if (!SETUP_TOKEN || !timingSafeEqual(String(body.setupToken || ""), SETUP_TOKEN)) return send(res, 403, { ok: false, error: "Wrong setup token." });
      const username = String(body.username || "").trim().slice(0, 40);
      const password = String(body.password || "");
      if (username.length < 3) return send(res, 400, { ok: false, error: "Username must be at least 3 characters." });
      if (password.length < 10) return send(res, 400, { ok: false, error: "Password must be at least 10 characters." });
      const salt = crypto.randomBytes(16).toString("hex");
      priv.credentials = { username, salt, hash: hashPassword(password, salt), sessionVersion: 1 };
      priv.lockout = { fails: 0, until: 0 };
      await writePrivate(priv);
      issueSession(res, priv.credentials);
      return send(res, 200, { ok: true, username });
    }
    if (route === "auth/login" && method === "POST") {
      if (!SESSION_SECRET) return send(res, 503, { ok: false, error: "Server is not configured yet (SESSION_SECRET missing)." });
      const body = await readBody(req);
      const priv = await readPrivate();
      if (!priv.credentials) return send(res, 403, { ok: false, error: "No admin account yet. Run first-time setup." });
      if (priv.lockout.until > Date.now()) {
        const mins = Math.ceil((priv.lockout.until - Date.now()) / 60000);
        return send(res, 429, { ok: false, error: "Too many wrong attempts. Login locked for " + mins + " more minute(s)." });
      }
      const okUser = timingSafeEqual(String(body.username || ""), priv.credentials.username);
      const okPass = timingSafeEqual(hashPassword(String(body.password || ""), priv.credentials.salt), priv.credentials.hash);
      if (!okUser || !okPass) {
        priv.lockout.fails = (priv.lockout.fails || 0) + 1;
        if (priv.lockout.fails >= 5) { priv.lockout.until = Date.now() + 5 * 60 * 1000; priv.lockout.fails = 0; }
        await writePrivate(priv);
        return send(res, 401, { ok: false, error: "Wrong username or password." });
      }
      priv.lockout = { fails: 0, until: 0 };
      await writePrivate(priv);
      issueSession(res, priv.credentials);
      return send(res, 200, { ok: true, username: priv.credentials.username });
    }
    if (route === "auth/logout" && method === "POST") {
      res.setHeader("Set-Cookie", sessionCookie("", 0));
      return send(res, 200, { ok: true });
    }

    /* everything below needs a session */
    const session = await currentSession(req);
    if (!session) return send(res, 401, { ok: false, error: "Login required." });
    const priv = session.priv;

    if (route === "admin/content" && method === "GET") {
      const content = await readJSON(CONTENT_PATH, "public", null);
      return send(res, 200, { ok: true, content, promptTemplates: priv.promptTemplates || {} });
    }
    if (route === "content" && method === "PUT") {
      const body = await readBody(req);
      const clean = sanitizeContent(body.content);
      if (!clean.settings || !Array.isArray(clean.services)) return send(res, 400, { ok: false, error: "Invalid content." });
      const existing = await readJSON(CONTENT_PATH, "public", null);
      clean.version = Math.max(Date.now(), Number(existing && existing.version || 0) + 1);
      if (body.promptTemplates && typeof body.promptTemplates === "object") {
        const templates = {};
        Object.keys(body.promptTemplates).slice(0, 500).forEach(k => {
          templates[String(k).slice(0, 80)] = String(body.promptTemplates[k] || "").slice(0, 20000);
        });
        priv.promptTemplates = templates;
        await writePrivate(priv);
      }
      await writeJSON(CONTENT_PATH, clean, "public");
      return send(res, 200, { ok: true, version: clean.version });
    }
    if (route === "auth/change" && method === "POST") {
      const body = await readBody(req);
      const cred = priv.credentials;
      if (!timingSafeEqual(hashPassword(String(body.currentPassword || ""), cred.salt), cred.hash)) {
        return send(res, 401, { ok: false, error: "Current password is wrong." });
      }
      if (body.newUsername) {
        const u = String(body.newUsername).trim().slice(0, 40);
        if (u.length < 3) return send(res, 400, { ok: false, error: "Username must be at least 3 characters." });
        cred.username = u;
      }
      if (body.newPassword) {
        if (String(body.newPassword).length < 10) return send(res, 400, { ok: false, error: "Password must be at least 10 characters." });
        cred.salt = crypto.randomBytes(16).toString("hex");
        cred.hash = hashPassword(String(body.newPassword), cred.salt);
      }
      cred.sessionVersion = (cred.sessionVersion || 1) + 1; // invalidate every other session
      await writePrivate(priv);
      issueSession(res, cred);
      return send(res, 200, { ok: true, username: cred.username });
    }
    if (route === "inbox" && method === "GET") {
      return send(res, 200, { ok: true, messages: priv.messages || [] });
    }
    if (route === "inbox/read" && method === "POST") {
      const body = await readBody(req);
      const msg = (priv.messages || []).filter(m => m.id === body.id)[0];
      if (msg) { msg.read = !!body.read; await writePrivate(priv); }
      return send(res, 200, { ok: true });
    }
    if (route === "inbox" && method === "DELETE") {
      const id = url.searchParams.get("id");
      priv.messages = (priv.messages || []).filter(m => m.id !== id);
      await writePrivate(priv);
      return send(res, 200, { ok: true });
    }
    if (route === "admin/social" && method === "GET") {
      const soc = socialOf(priv);
      const pub = publicSocial(priv);
      return send(res, 200, { ok: true, reviews: soc.reviews, comments: soc.comments,
        settings: soc.settings, summary: pub.summary,
        counts: { reviews: soc.reviews.length, comments: soc.comments.length,
          pending: soc.reviews.concat(soc.comments).filter(x => x.status === "pending").length } });
    }
    if (route === "admin/social/action" && method === "POST") {
      const body = await readBody(req);
      const soc = socialOf(priv);
      const list = body.type === "review" ? soc.reviews : body.type === "comment" ? soc.comments : null;
      if (!list) return send(res, 400, { ok: false, error: "Unknown type." });
      const item = list.filter(x => x.id === body.id)[0];
      if (!item && body.action !== "delete") return send(res, 404, { ok: false, error: "Item not found." });
      if (body.action === "approve") item.status = "approved";
      else if (body.action === "hide") item.status = "hidden";
      else if (body.action === "pending") item.status = "pending";
      else if (body.action === "delete") {
        if (body.type === "review") soc.reviews = soc.reviews.filter(x => x.id !== body.id);
        else soc.comments = soc.comments.filter(x => x.id !== body.id);
      } else return send(res, 400, { ok: false, error: "Unknown action." });
      await writePrivate(priv);
      return send(res, 200, { ok: true });
    }
    if (route === "admin/social/settings" && method === "POST") {
      const body = await readBody(req);
      const soc = socialOf(priv);
      ["reviewsOn", "commentsOn", "requireApproval"].forEach(k => {
        if (typeof body[k] === "boolean") soc.settings[k] = body[k];
      });
      await writePrivate(priv);
      return send(res, 200, { ok: true, settings: soc.settings });
    }
    if (route === "upload" && method === "POST") {
      const body = await readBody(req);
      const checked = checkImage(body.dataUrl);
      if (checked.error) return send(res, 400, { ok: false, error: checked.error });
      const safe = String(body.filename || "image").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/\.[^.]*$/, "").slice(0, 60) || "image";
      const pathname = "uploads/" + Date.now().toString(36) + "-" + safe + "." + checked.ext;
      const saved = await storePut(pathname, checked.buf, { access: "public", contentType: checked.mime });
      return send(res, 200, { ok: true, url: saved.url, pathname });
    }
    if (route === "media" && method === "GET") {
      const files = await storeList("uploads/");
      return send(res, 200, { ok: true, files: files.map(f => ({ url: f.url, pathname: f.pathname, size: f.size, uploadedAt: f.uploadedAt })) });
    }
    if (route === "media" && method === "DELETE") {
      const target = url.searchParams.get("url");
      if (!target) return send(res, 400, { ok: false, error: "Missing url" });
      await storeDelete(target);
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { ok: false, error: "Unknown route" });
  } catch (err) {
    console.error(err);
    return send(res, 500, { ok: false, error: "Server error: " + (err && err.message ? err.message : "unknown") });
  }
};
