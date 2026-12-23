/* Local development server: serves the static site and routes /api/*
   to the real api/index.js handler with LOCAL_DEV storage (.local-data/).
   Run: npm run dev   →   http://localhost:3000
   First admin setup token locally: local-setup-token
   (Production uses Vercel + Blob; this file is never deployed as a server.) */
"use strict";
process.env.LOCAL_DEV = process.env.LOCAL_DEV || "1";
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const handler = require(path.join(root, "api/index.js"));
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".md": "text/plain" };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) return handler(req, res);
  let file = url.pathname === "/" ? "/index.html" : url.pathname;
  if (file === "/admin") file = "/admin.html";
  const full = path.normalize(path.join(root, file));
  if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.statusCode = 404; res.setHeader("Content-Type", "text/html");
    return res.end("<h1>404</h1><p>Page not found. <a href='/'>Go home</a></p>");
  }
  res.setHeader("Content-Type", TYPES[path.extname(full)] || "application/octet-stream");
  res.end(fs.readFileSync(full));
});
const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log("Portfolio dev server: http://localhost:" + port);
  console.log("Admin: http://localhost:" + port + "/admin.html  (first setup token: local-setup-token)");
});
