/* Shared renderer: builds every public page from the content object.
   Used in the browser after boot, and by tools/prerender.js in Node to
   bake the same markup into the .html files. One renderer = no drift. */
(function (root) {
  "use strict";
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Visibility: Admin > Visibility (Hide/Show). Missing key = visible.
     A hidden section/service is not rendered for the public at all;
     it stays fully editable inside the Admin Panel. */
  function vis(c, key) {
    var v = c && c.settings && c.settings.visibility;
    return !v || v[key] !== false;
  }
  function groupVis(c, group) {
    var v = c && c.settings && c.settings.visibility;
    return !v || !v.groups || v.groups[group] !== false;
  }
  function visibleServices(c) {
    return (c.services || []).filter(function (s) { return s.published !== false && groupVis(c, s.group); });
  }
  function accentize(text, accent) {
    text = String(text || ""); accent = String(accent || "");
    if (accent && text.indexOf(accent) !== -1) {
      var parts = text.split(accent);
      return esc(parts[0]) + '<span class="grad-text">' + esc(accent) + "</span>" + esc(parts.slice(1).join(accent));
    }
    return esc(text);
  }
  var ICONS = {
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5 21 7v10l-5-3.5"/>',
    cube: '<path d="M12 3 4 7v10l8 4 8-4V7l-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 4h2l2.4 11h10.2L20 8H6"/>',
    shirt: '<path d="M8 4 3 8l3 3 2-1.6V20h8V9.4L18 11l3-3-5-4a4 4 0 0 1-8 0z"/>',
    wand: '<path d="m5 19 9.5-9.5M15 4l.7 1.8L17.5 6.5l-1.8.7L15 9l-.7-1.8L12.5 6.5l1.8-.7L15 4zM19 11l.5 1.3L20.8 12.8l-1.3.5L19 14.6l-.5-1.3-1.3-.5 1.3-.5L19 11zM6 3l.5 1.3L7.8 4.8 6.5 5.3 6 6.6 5.5 5.3 4.2 4.8 5.5 4.3 6 3z"/>',
    share: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.4 10.8 6.7-4M8.4 13.2l6.7 4"/>',
    megaphone: '<path d="M4 10v4h3l9 5V5L7 10H4z"/><path d="M16 9a4.5 4.5 0 0 1 0 6M7 14l1.4 6h3L10.2 15"/>',
    pen: '<path d="m14.5 5.5 4 4L9 19H5v-4l9.5-9.5z"/><path d="m13 7 4 4"/>',
    layout: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M9.5 9.5v10"/>',
    code: '<path d="m8 8-4.5 4L8 16M16 8l4.5 4L16 16M13.5 5l-3 14"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    phone: '<path d="M6.6 3.5 4 6a13.5 13.5 0 0 0 14 14l2.5-2.6-4.2-2-1.9 1.9a10.6 10.6 0 0 1-5.7-5.7l1.9-1.9-2-4.2z"/>',
    chat: '<path d="M20 12a8 8 0 1 1-3.4-6.5L20 5l-.6 3.3c.4 1.1.6 2.4.6 3.7z"/><path d="M8.5 10.5c.5 2.6 2.4 4.5 5 5l1.3-1.6 2.7 1.2c-.3 1.4-1.3 2.1-2.7 2-4.9-.4-8.6-4.1-9-9-.1-1.4.6-2.4 2-2.7l1.2 2.7-1.5 1.4z"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.camera) + "</svg>"; }
  var SOCIAL_ICONS = {
    instagram: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 4 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>',
    behance: '<svg viewBox="0 0 24 24"><path d="M8.2 10.6c.8-.4 1.3-1 1.3-2 0-1.9-1.4-2.6-3.3-2.6H0v12h6.4c2.1 0 4.3-1 4.3-3.5 0-1.4-.7-2.5-2-3l-.5-.9zM2.6 8.1h3c.8 0 1.4.3 1.4 1.2S6.4 10.5 5.6 10.5h-3V8.1zm3.3 7.7H2.6v-3h3.4c1 0 1.7.5 1.7 1.5s-.8 1.5-1.8 1.5zM21.6 8h-5.4v1.7h5.4V8zM18.9 10.3c-3 0-5 2.1-5 5s2 5.1 5.1 5.1c2.4 0 4-1.1 4.7-3.2h-2.5c-.3.8-1.1 1.2-2.1 1.2-1.4 0-2.3-.8-2.4-2.2h7.2c.3-3.4-1.6-5.9-5-5.9zm-2.2 4c.2-1.2 1-2 2.2-2s2 .8 2.1 2h-4.3z"/></svg>',
    adobeStock: '<svg viewBox="0 0 24 24"><text x="12" y="17.4" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="16.5" font-weight="800" letter-spacing="-1.2">St</text></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9.5 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.7 4.8 6.1V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21h-4z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.9 10.9c.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24"><path d="M13.6 21v-6.9h2.3l.35-2.7H13.6V9.7c0-.78.22-1.31 1.34-1.31h1.43V5.98c-.25-.03-1.1-.11-2.08-.11-2.06 0-3.47 1.26-3.47 3.56v1.97H8.5v2.7h2.32V21h2.78z"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M20.2 12.6a8.2 8.2 0 1 1-2.4-5.7"/><path d="M15.8 8.2a3.9 3.9 0 1 0 1.2 3.4c.5 1.9 2.2 2.7 3.9 2"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.2-.3.4-.1.7.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>',
    email: '<svg viewBox="0 0 24 24"><path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-13zm1.7.4L12 11.6l7.3-5.7H4.7zM19 8.2l-7 5.5-7-5.5V18h14V8.2z"/></svg>'
  };
  var SOCIAL_LABELS = { facebook: "Facebook", instagram: "Instagram", threads: "Threads", behance: "Behance", adobeStock: "Adobe Stock", linkedin: "LinkedIn", github: "GitHub", whatsapp: "WhatsApp", email: "Email" };
  function socials(c) {
    var s = c.contact.socials || {}, out = "";
    ["facebook", "instagram", "threads", "behance", "adobeStock", "linkedin", "github"].forEach(function (k) {
      if (s[k]) out += '<a class="soc soc-' + k + '" href="' + esc(s[k]) + '" target="_blank" rel="noopener" aria-label="' + SOCIAL_LABELS[k] + '" title="' + SOCIAL_LABELS[k] + '">' + SOCIAL_ICONS[k] + "</a>";
    });
    if (c.contact.whatsapp) out += '<a class="soc soc-whatsapp" href="' + waLink(c) + '" target="_blank" rel="noopener" aria-label="WhatsApp" title="WhatsApp">' + SOCIAL_ICONS.whatsapp + "</a>";
    if (c.contact.email) out += '<a class="soc soc-email" href="mailto:' + esc(c.contact.email) + '" aria-label="Email" title="Email">' + SOCIAL_ICONS.email + "</a>";
    return out;
  }
  function waLink(c) {
    return "https://wa.me/" + esc(c.contact.whatsapp) + "?text=" + encodeURIComponent(c.contact.whatsappGreeting || "");
  }
  var NAV = [["index.html", "Home", "home"], ["services.html", "Services", "services"], ["work.html", "My Work", "work"], ["about.html", "About Me", "about"], ["testimonials.html", "Testimonials", "testimonials"], ["contact.html", "Contact", "contact"]];
  function header(c, page) {
    var logo = c.settings.logoImage ? '<img src="' + esc(c.settings.logoImage) + '" alt="">' : esc(c.settings.logoInitials || "M");
    return '<header class="site"><div class="wrap nav">' +
      '<a class="brand" href="index.html"><span class="logo">' + logo + "</span>" + esc(c.settings.brandName) + "</a>" +
      '<button class="theme-toggle" id="themeToggle" type="button" aria-label="Switch to dark mode" aria-pressed="false" title="Dark mode">' +
      '<span class="tt-sun" aria-hidden="true">☀</span><span class="tt-moon" aria-hidden="true">☾</span></button>' +
      '<button class="burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button>' +
      '<nav class="nav-links" id="navLinks">' +
      NAV.map(function (n) { return '<a href="' + n[0] + '"' + (n[2] === page ? ' class="active"' : "") + ">" + n[1] + "</a>"; }).join("") +
      '<a class="btn btn-primary btn-sm nav-cta" href="contact.html">Hire Me</a></nav></div></header>';
  }
  function footer(c) {
    var svc = visibleServices(c).map(function (s) { return '<li><a href="services.html">' + esc(s.name) + "</a></li>"; }).join("");
    return '<footer class="site"><div class="wrap"><div class="foot-grid">' +
      '<div><a class="brand" href="index.html"><span class="logo">' + (c.settings.logoImage ? '<img src="' + esc(c.settings.logoImage) + '" alt="">' : esc(c.settings.logoInitials || "M")) + "</span>" + esc(c.settings.brandName) + "</a>" +
      "<p style=\"margin-top:1rem\">" + esc(c.settings.footerSummary) + '</p><div class="socials" style="margin-top:1.2rem">' + socials(c) + "</div></div>" +
      "<div><h4>Quick Links</h4><ul>" + NAV.map(function (n) { return '<li><a href="' + n[0] + '">' + n[1] + "</a></li>"; }).join("") + "</ul></div>" +
      "<div><h4>Services</h4><ul>" + svc + "</ul></div>" +
      "<div><h4>Contact</h4><ul>" +
      '<li><a href="mailto:' + esc(c.contact.email) + '">' + esc(c.contact.email) + "</a></li>" +
      '<li><a href="tel:' + esc(String(c.contact.phone).replace(/[^+\d]/g, "")) + '">' + esc(c.contact.phone) + "</a></li>" +
      '<li><a href="' + waLink(c) + '" target="_blank" rel="noopener">WhatsApp</a></li>' +
      "<li>" + esc(c.contact.locationLine) + "</li></ul></div></div>" +
      '<div class="foot-bottom"><span>© 2026 ' + esc(c.contact.name) + '. All rights reserved.</span><a class="admin-link" href="admin.html">Admin</a></div>' +
      "</div></footer>";
  }
  function cta(c, h, accent, text, secondary) {
    if (!vis(c, "cta")) return "";
    return '<section class="wrap"><div class="cta reveal"><h2>' + accentize(h, accent) + "</h2><p>" + esc(text) + '</p><div class="row">' +
      '<a class="btn btn-primary magnetic" href="contact.html">Start a Project</a>' + (secondary || "") + "</div></div></section>";
  }
  function ctaSecondary(c) {
    return '<a class="btn btn-ghost magnetic" href="mailto:' + esc(c.contact.email) + '">' + esc(c.contact.email) + '</a>' +
      '<a class="btn btn-ghost magnetic" href="' + waLink(c) + '" target="_blank" rel="noopener">WhatsApp</a>';
  }
  function baSlider(before, after, title) {
    return '<div class="ba" data-ba style="--pos:50%"><img src="' + esc(before) + '" alt="' + esc(title) + ' before"><img class="after" src="' + esc(after) + '" alt="' + esc(title) + ' after"><span class="lbl b">BEFORE</span><span class="lbl a">AFTER</span><span class="handle"></span></div>';
  }
  function serviceCard(c, s, full) {
    var visual = "";
    if (s.flagship && s.visual === "beforeafter") {
      // Final creative only here. The Before/After comparison lives inside
      // My Work, where a visitor opens a piece to inspect the proof.
      var w = c.work.filter(function (x) { return x.beforeImage && x.published; })[0];
      if (w) visual = '<div class="card-visual final-visual"><img src="' + esc(w.image) + '" alt="' + esc(w.title) + '"><span class="final-chip">✦ Final Creative</span><span class="final-shine"></span></div>';
    } else if (s.flagship && s.visual === "video") {
      var vw = c.work.filter(function (x) { return x.video && x.published; })[0];
      visual = '<div class="card-visual"><div class="video-ph">' + (vw ? '<video muted loop playsinline preload="metadata" src="' + esc(vw.video) + '"></video>' : "") + '<span class="play">▶</span></div></div>';
    }
    if (!visual && s.visualImage) {
      visual = '<div class="card-visual"><img src="' + esc(s.visualImage) + '" alt="' + esc(s.name) + ' — live work by Mahfuj Ahmed" loading="lazy"></div>';
    }
    var list = full ? '<p style="font-weight:800;margin-top:1rem">What\'s Included</p><ul>' + s.included.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>"
      : "<ul>" + s.included.slice(0, 3).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
    var packages = "";
    if (full && s.packages && s.packages.length) {
      packages = '<div class="pkg-grid">' + s.packages.map(function (pk) {
        return '<div class="pkg' + (pk.popular ? " popular" : "") + '">' +
          (pk.popular ? '<span class="pkg-badge">MOST POPULAR</span>' : "") +
          "<h4>" + esc(pk.name) + '</h4><div class="pkg-price">' + esc(pk.price) + "</div>" +
          '<small class="pkg-note">' + esc(pk.note || "") + "</small><ul>" +
          (pk.features || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
          '<a class="btn ' + (pk.popular ? "btn-primary" : "btn-ghost") + ' btn-sm pkg-cta" href="contact.html?service=' + esc(s.slug) + "&package=" + encodeURIComponent(pk.name + " (" + pk.price + ")") + '">Order This Package</a></div>';
      }).join("") + '</div><p class="pkg-foot">Final price depends on pages, features and content — send your requirement and I will confirm an exact quote before any payment. No hidden charges.</p>';
    }
    var priceLine = (!full && s.packages && s.packages.length)
      ? '<p class="price-from">Packages from <b>' + esc(s.packages[0].price) + "</b></p>" : "";
    var chips = s.chips && s.chips.length ? '<div class="chips">' + s.chips.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" : "";
    var foot = full
      ? '<div class="foot"><small>' + esc(s.footerNote || "Pricing on request") + '</small><a class="btn btn-primary btn-sm" href="contact.html?service=' + esc(s.slug) + '">Get Started</a></div>'
      : '<a class="learn" href="services.html">Learn more →</a>';
    return '<article class="card reveal' + (full && s.packages && s.packages.length ? " card-wide" : "") + '" data-filter="' + esc(s.filter) + '">' + visual +
      '<div class="top"><span class="icon">' + icon(s.icon) + '</span><span class="tag">' + esc(s.group) + "</span></div>" +
      "<h3>" + esc(s.name) + "</h3><p>" + esc(s.description) + "</p>" + priceLine + list + chips + packages + foot + "</article>";
  }
  function servicesBlock(c, full) {
    var visible = visibleServices(c);
    if (!visible.length) return '<div class="empty reveal"><h3>Services are being updated.</h3><p>Message me with what you need and I will reply with the best option and a clear quote.</p><a class="btn btn-primary" href="contact.html">Start a Project</a></div>';
    var flag = visible.filter(function (s) { return s.flagship; });
    var rest = visible.filter(function (s) { return !s.flagship; });
    var allFilters = [["all", "All"], ["photo", "Photo"], ["video", "Video"], ["ecommerce", "E-commerce"], ["social", "Social"], ["brand", "Brand"], ["web", "Web"]];
    var filters = allFilters.filter(function (f) {
      return f[0] === "all" || visible.some(function (s) { return s.filter === f[0]; });
    });
    return '<div class="filters" data-filters>' + filters.map(function (f, i) {
      return '<button type="button" data-f="' + f[0] + '"' + (i === 0 ? ' class="active"' : "") + ">" + f[1] + "</button>";
    }).join("") + "</div>" +
      (flag.length ? '<div class="flag-grid">' + flag.map(function (s) { return serviceCard(c, s, full); }).join("") + "</div>" : "") +
      '<div class="svc-grid">' + rest.map(function (s) { return serviceCard(c, s, full); }).join("") + "</div>";
  }
  function workCard(w, i) {
    var splitVideo = w.video && w.beforeImage;
    var thumb = splitVideo
      ? '<span class="ba-video-split">' +
        '<span class="bvs-half"><img src="' + esc(w.beforeImage) + '" alt="' + esc(w.title) + ' — before" loading="lazy"><em>BEFORE</em></span>' +
        '<span class="bvs-half"><video class="card-auto-video" muted loop playsinline preload="metadata" poster="' + esc(w.image) + '" src="' + esc(w.video) + '"></video><em class="bvs-after">AFTER ▶</em></span>' +
        '</span>'
      : '<img src="' + esc(w.image) + '" alt="' + esc(w.title) + '" loading="lazy">';
    return '<button type="button" class="work-card reveal" data-work="' + i + '" aria-label="Open ' + esc(w.title) + '">' +
      '<span class="work-thumb" style="display:block">' +
      (w.concept ? '<span class="badge">CONCEPT SAMPLE</span>' : "") +
      (w.link ? '<span class="badge live-b">' + esc(w.linkBadge || '● LIVE WEBSITE') + '</span>' : "") +
      (splitVideo ? '<span class="badge play-b">BEFORE → AFTER ▶' + (w.gallery && w.gallery.length > 1 ? ' • ' + w.gallery.length + ' ADS' : '') + '</span>' : (w.video ? '<span class="badge play-b">▶ VIDEO</span>' : "")) +
      (w.boardImage ? '<span class="badge play-b">BEFORE → AFTER' + (w.gallery && w.gallery.length > 1 ? ' • ' + w.gallery.length + ' ADS' : '') + '</span>' : "") +
      (!w.video && !w.boardImage && w.gallery && w.gallery.length > 1 ? '<span class="badge play-b">' + w.gallery.length + ' DESIGNS</span>' : "") +
      thumb + '<span class="zoom">🔍</span></span>' +
      '<span class="work-body" style="display:block"><h3>' + esc(w.title) + "</h3><p>" + esc(w.description) + "</p>" +
      '<span class="work-meta">' +
      (w.showTag && w.serviceTag ? '<span class="tag">' + esc(w.serviceTag) + "</span>" : "") +
      '<span class="comment-count" data-comment-count="' + esc(w.id) + '">💬 Comments</span></span>' +
      "</span></button>";
  }
  function publishedWork(c) { return c.work.filter(function (w) { return w.published; }); }
  function featuredWork(c) {
    var pub = publishedWork(c);
    var feat = pub.filter(function (w) { return w.featured; });
    var rest = pub.filter(function (w) { return !w.featured; });
    return feat.concat(rest).slice(0, 4);
  }
  function stars(n) { n = Math.max(0, Math.min(5, Number(n) || 0)); return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); }
  function avatar(t) {
    if (t.photo) return '<span class="avatar"><img src="' + esc(t.photo) + '" alt=""></span>';
    var initials = String(t.name || "?").split(/\s+/).map(function (x) { return x[0]; }).slice(0, 2).join("").toUpperCase();
    var hues = [[124, 58, 237], [34, 211, 238], [219, 39, 119], [245, 158, 11], [16, 185, 129], [59, 130, 246]];
    var h = 0; String(t.name || "").split("").forEach(function (ch) { h += ch.charCodeAt(0); });
    var a = hues[h % hues.length], b = hues[(h + 2) % hues.length];
    var c1 = t.color1 || ("rgb(" + a.join(",") + ")"), c2 = t.color2 || ("rgb(" + b.join(",") + ")");
    return '<span class="avatar" style="background:linear-gradient(135deg,' + esc(c1) + "," + esc(c2) + ')">' + esc(initials) + "</span>";
  }
  function personLine(t) {
    return '<div class="person">' + avatar(t) + "<div><b>" + esc(t.name) + "</b><small>" + esc(t.role || "") + "</small></div></div>";
  }
  function pageHead(crumb, eyebrow, h1, lead) {
    return '<section class="wrap page-head"><nav class="crumbs"><a href="index.html">Home</a> / ' + esc(crumb) + '</nav>' +
      '<span class="eyebrow">' + esc(eyebrow) + "</span><h1>" + h1 + '</h1><p class="lead">' + esc(lead) + "</p></section>";
  }

  function liveWebsites(c) {
    if (!vis(c, "liveWebsites")) return "";
    var pub = publishedWork(c);
    var sites = pub.filter(function (w) { return w.link; });
    if (!sites.length) return "";
    return '<section class="wrap sec"><div class="sec-head reveal"><span class="eyebrow">Proof, Not Promises</span>' +
      '<h2>Live websites I <span class="grad-text">designed &amp; built</span></h2>' +
      "<p>These are real, live websites — every one designed &amp; built by me with <b>AI vibe coding</b>, directed, reviewed and polished by hand. Not mockups of imaginary clients: open any of them, use it on your phone, and imagine your business looking this professional. Your website can be next.</p></div>" +
      '<div class="work-grid">' + sites.map(function (w) { return workCard(w, pub.indexOf(w)); }).join("") + "</div></section>";
  }
  function reviewSection(c) {
    if (!vis(c, "publicReviews")) return "";
    var opts = visibleServices(c).map(function (s) { return '<option value="' + esc(s.name) + '">' + esc(s.name) + "</option>"; }).join("");
    return '<section class="wrap sec" id="leaveReview"><div class="sec-head reveal"><span class="eyebrow">Public Reviews</span>' +
      '<h2>Rate my work, <span class="grad-text">leave a review</span></h2>' +
      "<p>Worked with me, or just explored my designs and live websites? Your honest rating and review help the next client decide — and help me improve. Reviews appear here instantly and are counted in my dashboard.</p></div>" +
      '<div class="review-layout"><div class="panel review-summary reveal" id="reviewSummary"><p class="sub">Loading reviews…</p></div>' +
      '<div class="panel reveal"><h3 style="margin-bottom:.4rem">Write your review</h3>' +
      '<form id="reviewForm" novalidate>' +
      '<div class="field"><label>Your rating *</label><div class="star-input" id="starInput" role="radiogroup" aria-label="Star rating">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-star="' + n + '" aria-label="' + n + ' star">★</button>'; }).join("") +
      '</div></div>' +
      '<div class="field"><label for="rv-name">Your name *</label><input id="rv-name" name="name" autocomplete="name" placeholder="Your name"></div>' +
      '<div class="field"><label for="rv-service">Service (optional)</label><select id="rv-service" name="serviceTag"><option value="">General feedback</option>' + opts + "</select></div>" +
      '<div class="field"><label for="rv-text">Your review *</label><textarea id="rv-text" name="text" placeholder="How was the design, communication and delivery?"></textarea></div>' +
      '<div class="honeypot" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="form-error" id="reviewError"></div>' +
      '<button class="btn btn-primary" type="submit" id="reviewBtn" style="width:100%;justify-content:center">Publish Review</button>' +
      '<p class="privacy">Your name and review are shown publicly on this page. Spam and abusive reviews are removed from the admin panel.</p>' +
      "</form></div></div>" +
      '<div class="public-reviews" id="publicReviews"><p class="sub" style="text-align:center">Loading reviews…</p></div></section>';
  }

  var PAGES = {
    home: function (c) {
      var names = String(c.contact.name).trim().split(/\s+/);
      var first = names[0] || "", last = names.slice(1).join(" ") || "";
      var feat = featuredWork(c);
      var pub = publishedWork(c);
      var testi = c.testimonials.filter(function (t) { return t.published; });
      var marqueeItems = c.home.marquee.concat(c.home.marquee).map(function (m) { return "<span>" + esc(m) + " <b>✦</b></span>"; }).join("");
      var mini1 = feat[1] || feat[0], mini2 = feat[2] || feat[0];
      return (vis(c, "hero") ? '<section class="wrap hero creative-hero" data-hero><span class="hero-glow" aria-hidden="true"></span><span class="hero-blob b1" aria-hidden="true"></span><span class="hero-blob b2" aria-hidden="true"></span><span class="hero-blob b3" aria-hidden="true"></span>' +
        '<span class="sparkle sp1" aria-hidden="true">✦</span><span class="sparkle sp2" aria-hidden="true">✧</span><span class="sparkle sp3" aria-hidden="true">✦</span><span class="sparkle sp4" aria-hidden="true">●</span><span class="sparkle sp5" aria-hidden="true">✧</span><span class="sparkle sp6" aria-hidden="true">✦</span>' +
        '<div class="hero-grid"><div class="hero-copy">' +
        '<span class="pill"><span class="dot"></span>' + esc(c.contact.availability) + "</span>" +
        '<p class="hero-hello">Hello, I\'m</p>' +
        "<h1><span class=\"line\"><span>" + esc(first) + '</span></span><span class="line grad-line"><span>' + esc(last) + "</span></span></h1>" +
        '<p class="profession">' + esc(c.contact.profession) + '</p>' +
        '<p class="rotator" data-rotator="' + esc(JSON.stringify(c.home.specialities)) + '"><span class="rot-dot"></span><span class="word">' + esc(c.home.specialities[0] || "") + "</span></p>" +
        '<p class="tagline">“' + accentize(c.home.tagline, c.home.taglineAccent) + '”</p>' +
        '<p class="intro">' + esc(c.home.intro) + "</p>" +
        '<div class="hero-btns"><a class="btn btn-primary magnetic" href="work.html">View My Work ✦</a><a class="btn btn-ghost magnetic" href="contact.html">Hire Me</a></div>' +
        '<div class="hero-socials"><span>Follow me</span><div class="socials">' + socials(c) + "</div></div></div>" +
        '<div class="portrait-wrap visual-stage"><span class="stage-arch" aria-hidden="true"></span><span class="stage-ring" aria-hidden="true"></span>' +
        '<div class="portrait" data-tilt><img src="' + esc(c.settings.portrait) + '" alt="' + esc(c.contact.name) + '"><span class="portrait-shine" aria-hidden="true"></span></div>' +
        (mini1 ? '<figure class="mini-work mw1"><img src="' + esc(mini1.image) + '" alt=""><figcaption>' + esc(mini1.serviceTag || "Product Visual") + "</figcaption></figure>" : "") +
        (mini2 ? '<figure class="mini-work mw2"><img src="' + esc(mini2.image) + '" alt=""><figcaption>' + esc(mini2.serviceTag || "Social Creative") + "</figcaption></figure>" : "") +
        '<span class="hero-chip chip-a"><i></i>AI Product Photography</span>' +
        '<span class="hero-chip chip-b"><i></i>Social Media Ads</span>' +
        '<span class="hero-chip chip-c"><i></i>Brand Visuals</span>' +
        '<span class="spin-badge" aria-hidden="true"><svg viewBox="0 0 100 100"><defs><path id="badgeCircle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"/></defs><text><textPath href="#badgeCircle">GRAPHIC DESIGNER • AI VISUALS • SOCIAL ADS • </textPath></text></svg><b>✦</b></span>' +
        '<div class="float-card one"><b>' + esc(c.home.floatCard1Value) + "</b><small>" + esc(c.home.floatCard1Label) + "</small></div>" +
        '<div class="float-card two"><b>' + esc(c.home.floatCard2Value) + "</b><small>" + esc(c.home.floatCard2Label) + "</small></div></div></div>" +
        '<div class="scroll-hint"><span>Scroll ↓</span></div></section>' : "") +
        (c.home.statsOn && vis(c, "stats") ? '<section class="wrap"><div class="stats reveal">' + c.home.stats.map(function (s) {
          return '<div class="stat"><b data-count="' + esc(s.value) + '">' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>";
        }).join("") + "</div></section>" : "") +
        (vis(c, "homeServices") ? '<section class="wrap sec"><div class="sec-head reveal"><span class="eyebrow">' + esc(c.home.servicesEyebrow) + "</span><h2>" + accentize(c.home.servicesHeading, c.home.servicesHeadingAccent) + "</h2><p>" + esc(c.home.servicesIntro) + "</p></div>" +
        servicesBlock(c, false) + "</section>" : "") +
        (vis(c, "featuredWork") ? '<section class="wrap sec"><div class="sec-head reveal"><span class="eyebrow">' + esc(c.home.featuredEyebrow) + "</span><h2>" + accentize(c.home.featuredHeading, c.home.featuredHeadingAccent) + "</h2></div>" +
        (feat.length ? '<div class="work-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">' + feat.map(function (w) { return workCard(w, pub.indexOf(w)); }).join("") + "</div>"
          : '<div class="empty reveal"><h3>New work is being prepared.</h3><p>Fresh pieces are on the way — start a project and yours could be featured here.</p><a class="btn btn-primary" href="contact.html">Start a Project</a></div>') +
        '<div style="text-align:center;margin-top:2.2rem"><a class="btn btn-ghost magnetic" href="work.html">View Full Portfolio</a></div></section>' : "") +
        (vis(c, "homeAbout") ? '<section class="wrap sec"><div class="split"><div class="about-photo reveal"><img src="' + esc(c.settings.portrait) + '" alt="' + esc(c.contact.name) + '">' +
        '<div class="about-badge"><b>' + esc(c.home.aboutBadgeValue) + "</b><small>" + esc(c.home.aboutBadgeLabel) + "</small></div></div>" +
        '<div class="reveal"><span class="eyebrow">About Me</span><h2>' + accentize(c.home.aboutHeading, c.home.aboutHeadingAccent) + "</h2>" +
        "<p>" + esc(c.home.aboutPara1) + "</p><p>" + esc(c.home.aboutPara2) + "</p>" +
        '<ul class="ticks">' + c.home.aboutBullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>" +
        '<a class="btn btn-primary magnetic" href="about.html">Learn More About Me</a></div></div></section>' : "") +
        (vis(c, "toolkit") ? '<section class="wrap sec"><div class="sec-head reveal"><span class="eyebrow">Toolkit</span><h2>' + esc(c.home.toolsHeading) + '</h2></div><div class="tool-chips reveal">' +
        c.home.tools.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div></section>" : "") +
        (vis(c, "marquee") ? '<div class="marquee" aria-hidden="true"><div class="marquee-track">' + marqueeItems + "</div></div>" : "") +
        (c.home.testimonialsOn && vis(c, "homeTestimonials") && testi.length ? '<section class="wrap sec"><div class="sec-head reveal" style="margin-inline:auto;text-align:center"><span class="eyebrow">Client Feedback</span><h2>What clients <span class="grad-text">say</span></h2></div>' +
          '<div class="slider" data-slider>' + testi.map(function (t, i) {
            return '<div class="slide' + (i === 0 ? " on" : "") + '"><div class="stars">' + stars(t.stars) + '</div><blockquote style="font-family:var(--font-h);font-size:1.35rem;margin:1rem 0 1.4rem">“' + esc(t.text) + '”</blockquote><div style="display:flex;justify-content:center">' + personLine(t) + "</div></div>";
          }).join("") + '<div class="dots">' + testi.map(function (_, i) { return '<button type="button" data-slide="' + i + '"' + (i === 0 ? ' class="on"' : "") + ' aria-label="Review ' + (i + 1) + '"></button>'; }).join("") + "</div></div></section>" : "") +
        cta(c, c.home.ctaHeading, c.home.ctaHeadingAccent, c.home.ctaText, ctaSecondary(c));
    },
    services: function (c) {
      return pageHead("Services", "What I Do", 'Services built to<br><span class="grad-text">sell your product</span>',
        "Send me one clear photo of your product and I will turn it into premium visuals — posters, videos, listing images and full campaigns — using AI generation guided by real design craft. Websites and UI/UX are designed & built with AI vibe coding, directed and polished by me. Every design is delivered with a Before/After comparison, so you can see exactly what changed, and the final files arrive ready to post, list or advertise. " + c.contact.locationLine + ".") +
        (vis(c, "servicesSteps") ? '<section class="wrap"><div class="steps reveal">' +
        ["Send your product photo", "Concept & design", "Review & revision", "Final files + Before/After"].map(function (s, i) {
          return '<div class="step"><b>0' + (i + 1) + "</b>" + esc(s) + "</div>";
        }).join("") + "</div></section>" : "") +
        (vis(c, "servicesList") ? '<section class="wrap sec">' + servicesBlock(c, true) + "</section>" : "") +
        liveWebsites(c) +
        cta(c, "Have a product that deserves better visuals?", "better visuals?",
          "Send me your product photo and tell me where you sell — I will reply with the best service and a clear quote.", ctaSecondary(c));
    },
    work: function (c) {
      var pub = publishedWork(c);
      return pageHead("My Work", "Selected Work", 'Work that makes products<br><span class="grad-text">impossible to ignore</span>',
        "Every piece here started as an ordinary product photo. I rebuild it with AI generation guided by real design craft — typography, composition and colour — into posters, listing images, videos and campaigns made to sell. The live websites below were designed & built with AI vibe coding, human-directed and polished. Open any piece to see it full-size; where a Before image is included, drag the slider to compare.") +
        (vis(c, "workGrid") ? '<section class="wrap sec">' +
        (pub.length ? '<div class="work-grid">' + pub.map(function (w, i) { return workCard(w, i); }).join("") + "</div>"
          : '<div class="empty reveal"><div class="q">✦</div><h3>New work is being prepared.</h3><p>Fresh pieces are on the way. Start a project and your product could be the first one featured here.</p><a class="btn btn-primary" href="contact.html">Start a Project</a></div>') +
        "</section>" : "") +
        cta(c, "Want your product to look like this?", "like this?",
          "Send me your product photo and tell me where you sell — I will reply with the best service and a clear quote.", ctaSecondary(c));
    },
    about: function (c) {
      return pageHead("About Me", "About Me", esc(c.about.heading1) + '<br><span class="grad-text">' + esc(c.about.heading2) + "</span>", c.about.intro) +
        '<section class="wrap sec"><div class="split" style="align-items:start">' +
        '<div class="reveal"><div class="about-photo"><img src="' + esc(c.settings.portrait) + '" alt="' + esc(c.contact.name) + '" data-tilt></div>' +
        '<div style="text-align:center;margin-top:1.3rem"><span class="pill"><span class="dot"></span>' + esc(c.contact.availability) + '</span><p style="color:var(--muted);margin-top:.7rem;font-weight:600">' + esc(c.about.locationShort) + "</p></div></div>" +
        '<div class="reveal"><span class="eyebrow">My Story</span><p class="opening">' + esc(c.about.openingLine) + "</p>" +
        c.about.paragraphs.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
        '<div class="signature"><span class="sig">' + esc(c.contact.name) + "</span><small>" + esc(c.contact.profession) + "</small></div></div></div></section>" +
        cta(c, c.about.ctaHeading, c.about.ctaHeadingAccent, c.about.ctaText,
          '<a class="btn btn-ghost magnetic" href="work.html">See My Work</a>');
    },
    testimonials: function (c) {
      var testi = c.testimonials.filter(function (t) { return t.published; });
      var body;
      if (!testi.length) {
        body = '<section class="wrap sec"><div class="empty reveal"><div class="q grad-text">“</div><h3>Your review could be the first one here</h3>' +
          "<p>I am currently taking on new projects. Explore my live websites and sample designs, and if the work earns it, leave your honest rating below — it publishes instantly.</p>" +
          '<div style="display:flex;gap:.8rem;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary magnetic" href="#leaveReview">Leave a Review</a><a class="btn btn-ghost magnetic" href="work.html">See My Work</a></div></div></section>';
      } else {
        var f = testi.filter(function (t) { return t.featured; })[0] || testi[0];
        body = '<section class="wrap sec"><div class="featured-review reveal" id="featuredReview">' +
          '<div class="q">“</div><span class="tag" data-fr="tag">' + esc(f.serviceTag || "") + '</span>' +
          '<blockquote data-fr="text">' + esc(f.text) + '</blockquote><div class="stars" data-fr="stars">' + stars(f.stars) + "</div>" +
          '<div style="margin-top:1.2rem" data-fr="person">' + personLine(f) + "</div></div>" +
          '<div class="review-grid">' + testi.map(function (t, i) {
            return '<button type="button" class="card review-card reveal' + (t === f ? " active" : "") + '" data-review="' + i + '">' +
              '<span class="tag">' + esc(t.serviceTag || "") + '</span><div class="stars" style="margin-top:.7rem">' + stars(t.stars) + "</div>" +
              "<blockquote>" + esc(t.text) + "</blockquote>" + personLine(t) + "</button>";
          }).join("") + "</div></section>";
      }
      return pageHead("Testimonials", "Client Feedback", 'What clients say<br><span class="grad-text">about working with me</span>',
        "I am building my client list around one promise: your product stays true to the original, every design arrives with a Before/After comparison, and you always know exactly what you are approving. Feedback from real projects is published here as it comes in — with each client's permission.") +
        (vis(c, "testimonialsList") ? body : "") + reviewSection(c) +
        cta(c, "Have a product that deserves better visuals?", "better visuals?",
          "Send me your product photo and tell me where you sell — I will reply with the best service and a clear quote.", ctaSecondary(c));
    },
    contact: function (c) {
      var opts = visibleServices(c).map(function (s) { return '<option value="' + esc(s.slug) + '">' + esc(s.name) + "</option>"; }).join("") +
        '<option value="not-sure">Not sure yet — advise me</option>';
      function field(id, label, inner, err) {
        return '<div class="field" data-field="' + id + '"><label for="' + id + '">' + label + "</label>" + inner + '<p class="err">' + err + "</p></div>";
      }
      var form = '<div class="panel reveal" id="formPanel"><h2>' + esc(c.contact.formHeading) + '</h2><p class="sub">' + esc(c.contact.formSub) + "</p>" +
        '<div class="form-error" id="formError"></div><form id="contactForm" novalidate>' +
        field("cf-name", "Your Name *", '<input id="cf-name" name="name" autocomplete="name" placeholder="Your full name">', "Please enter your name.") +
        field("cf-email", "Email Address *", '<input id="cf-email" name="email" type="email" autocomplete="email" placeholder="you@example.com">', "Please enter a valid email address.") +
        field("cf-phone", "Phone / WhatsApp (optional)", '<input id="cf-phone" name="phone" autocomplete="tel" placeholder="+880 …">', "") +
        field("cf-service", "Service Needed *", '<select id="cf-service" name="service"><option value="">Choose a service…</option>' + opts + "</select>", "Please choose a service.") +
        '<div class="field"><label>Product Photo (optional)</label><div class="drop" id="photoDrop" tabindex="0" role="button" aria-label="Upload product photo">📷 Drag &amp; drop your product photo here, or click to browse<br><small>One clear photo is enough for an accurate quote. JPG / PNG / WebP.</small></div>' +
        '<input type="file" id="photoInput" accept="image/jpeg,image/png,image/webp" hidden>' +
        '<input id="cf-photo-link" name="photoLink" placeholder="…or paste a link to your product / listing" style="margin-top:.7rem;width:100%;background:var(--input-bg);border:1px solid var(--border);border-radius:13px;color:var(--text);padding:.85rem 1rem;font-family:inherit"></div>' +
        field("cf-message", "Your Message *", '<textarea id="cf-message" name="message" placeholder="Tell me about your product, where you sell it, and what you need — poster, video, listing set, full campaign…"></textarea>', "Please write at least 10 characters.") +
        '<div class="honeypot" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<button class="btn btn-primary magnetic" type="submit" id="sendBtn" style="width:100%;justify-content:center">Send Message</button>' +
        '<p class="privacy">' + esc(c.contact.privacyLine) + "</p></form></div>";
      var cards = "";
      if (c.contact.email) cards += '<a class="ccard reveal" href="mailto:' + esc(c.contact.email) + '"><span class="icon">' + icon("mail") + "</span><span><small>Email</small><b>" + esc(c.contact.email) + "</b><p>Best for project details and files.</p></span></a>";
      if (c.contact.whatsapp) cards += '<a class="ccard reveal" href="' + waLink(c) + '" target="_blank" rel="noopener"><span class="icon">' + icon("chat") + "</span><span><small>WhatsApp</small><b>" + esc(c.contact.phone) + "</b><p>Fastest reply — send your product photo here too.</p></span></a>";
      if (c.contact.phone) cards += '<a class="ccard reveal" href="tel:' + esc(String(c.contact.phone).replace(/[^+\d]/g, "")) + '"><span class="icon">' + icon("phone") + "</span><span><small>Phone</small><b>" + esc(c.contact.phone) + "</b><p>Call or text, Dhaka time (GMT+6).</p></span></a>";
      var soc = socials(c);
      var right = "<div>" + cards +
        (soc ? '<div class="find-box reveal"><h3>Find Me Online</h3><div class="socials">' + soc + "</div></div>" : "") +
        '<p class="based">' + esc(c.contact.locationLine) + ".</p></div>";
      return pageHead("Contact", "Get In Touch", esc(c.contact.pageHeading1) + '<br><span class="grad-text">' + esc(c.contact.pageHeading2) + "</span>", c.contact.pageIntro) +
        '<section class="wrap"><div class="contact-grid">' + form + right + "</div></section>";
    }
  };

  function renderPage(c, page) {
    var fn = PAGES[page] || PAGES.home;
    return header(c, page) + "<main>" + fn(c) + "</main>" + footer(c) +
      '<div class="viewer" id="viewer" role="dialog" aria-modal="true" aria-label="Work viewer">' +
      '<button class="v-close" id="vClose" aria-label="Close">✕</button>' +
      '<button class="v-nav v-prev" id="vPrev" aria-label="Previous">‹</button>' +
      '<button class="v-nav v-next" id="vNext" aria-label="Next">›</button>' +
      '<div class="viewer-box"><div class="viewer-media" id="vMedia"></div><div class="viewer-body"><h3 id="vTitle"></h3><p id="vDesc"></p>' +
      '<div id="vLink"></div><div class="viewer-social" id="vSocial"></div></div></div></div>';
  }
  root.SiteRender = { renderPage: renderPage, esc: esc, stars: stars, avatar: avatar, personLine: personLine, baSlider: baSlider, publishedWork: publishedWork };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SiteRender;
})(typeof window !== "undefined" ? window : globalThis);
