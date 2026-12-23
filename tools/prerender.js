/* Bakes each page's markup into its .html file using the SAME renderer
   the browser uses, so Google sees real text and pages load instantly.
   Run after changing assets/js/content.js defaults:  npm run prerender
   (Admin Panel saves do NOT need this — they load live from the server.) */
"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const content = require(path.join(root, "assets/js/content.js"));
const SiteRender = require(path.join(root, "assets/js/render.js"));

const PAGES = [
  ["index.html", "home", content.settings.siteTitle],
  ["services.html", "services", "Services — " + content.contact.name + " | AI Product Photography, Videos & Advertising"],
  ["work.html", "work", "My Work — " + content.contact.name],
  ["about.html", "about", "About Me — " + content.contact.name],
  ["testimonials.html", "testimonials", "Testimonials — " + content.contact.name],
  ["contact.html", "contact", "Contact — " + content.contact.name]
];

function pageHtml(file, page, title) {
  const body = SiteRender.renderPage(content, page);
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<script>try{document.documentElement.setAttribute("data-theme",localStorage.getItem("portfolio-theme")==="dark"?"dark":"light")}catch(e){}</script>
<meta name="theme-color" content="#F8F7FF">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${content.settings.metaDescription}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${content.settings.metaDescription}">
<meta property="og:type" content="website">
<meta property="og:image" content="${content.settings.portrait}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%237C3AED'/%3E%3Cstop offset='1' stop-color='%2322D3EE'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='42' text-anchor='middle' font-family='Arial' font-weight='800' font-size='26' fill='white'%3EMA%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body data-page="${page}">
<div class="bg-fx"><div class="orb a"></div><div class="orb b"></div></div>
<div class="bg-grid"></div>
<div id="app">${body}</div>
<script src="assets/js/content.js"></script>
<script src="assets/js/render.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
`;
}

PAGES.forEach(([file, page, title]) => {
  fs.writeFileSync(path.join(root, file), pageHtml(file, page, title));
  console.log("wrote", file);
});
console.log("Prerender complete. Admin saves still load live — no need to re-run for content edits.");
