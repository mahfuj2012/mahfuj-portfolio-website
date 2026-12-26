/* Admin Panel — edits the same content object the public pages render.
   Every Save posts to /api/content and persists server-side (Vercel Blob).
   Prompt templates travel separately and are stored in the private store. */
(function () {
  "use strict";
  var root = document.getElementById("adminApp");
  var content = null, templates = {}, messages = [], social = null, section = "dashboard", username = "";
  var esc = window.SiteRender.esc;

  function toast(msg, isErr) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3400);
  }
  function api(path, opts) {
    opts = opts || {};
    return fetch(path, {
      method: opts.method || "GET",
      headers: { "Content-Type": "application/json" },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || j.ok === false) throw new Error(j.error || ("Request failed (" + r.status + ")"));
        return j;
      });
    });
  }
  function mergeDefaults(saved) {
    var out = JSON.parse(JSON.stringify(window.DEFAULT_CONTENT));
    if (!saved) return out;
    Object.keys(saved).forEach(function (k) {
      if (Array.isArray(saved[k])) out[k] = saved[k];
      else if (saved[k] && typeof saved[k] === "object") out[k] = Object.assign({}, out[k], saved[k]);
      else if (saved[k] !== undefined) out[k] = saved[k];
    });
    if (saved.contact && saved.contact.socials) out.contact.socials = Object.assign({}, window.DEFAULT_CONTENT.contact.socials, saved.contact.socials);
      Object.keys(window.DEFAULT_CONTENT.contact.socials).forEach(function (k) { if (!out.contact.socials[k]) out.contact.socials[k] = window.DEFAULT_CONTENT.contact.socials[k]; });
    // Mahfuj Visuals Page replaced the personal profile link (2026-12-24).
    if (out.contact.socials.facebook && out.contact.socials.facebook.indexOf("mahfujahmed1220") > -1) out.contact.socials.facebook = window.DEFAULT_CONTENT.contact.socials.facebook;
    if (Array.isArray(out.services)) {
      var defSvc = {};
      window.DEFAULT_CONTENT.services.forEach(function (d) { defSvc[d.slug] = d; });
      out.services = out.services.map(function (svc) {
        var d = defSvc[svc.slug];
        if (!d) return svc;
        var merged = Object.assign({}, d, svc);
        if (!svc.visualImage && d.visualImage) merged.visualImage = d.visualImage;
        if ((saved.version || 0) < 3 && (svc.slug === "ui-ux-design" || svc.slug === "ai-full-stack-website")) {
          merged.description = d.description; merged.included = d.included;
          merged.chips = d.chips; merged.packages = d.packages; merged.footerNote = d.footerNote;
        }
        if (!svc.packages && d.packages) {
          merged.packages = d.packages;
          if (!svc.footerNote || svc.footerNote === "Pricing on request") merged.footerNote = d.footerNote;
          merged.description = d.description;
          merged.included = d.included;
        }
        return merged;
      });
    }
    if (Array.isArray(out.work)) {
      var have = {};
      out.work.forEach(function (w) { have[w.id] = true; });
      var fresh = window.DEFAULT_CONTENT.work.filter(function (w) { return /^(site-|mv-)/.test(w.id) && !have[w.id]; });
      if (fresh.length) out.work = fresh.concat(out.work);
      // NIVEA board fix (2026-12-26): saved content gains the proper
      // Before/After board so the main design is never slider-cropped.
      var defNivea = window.DEFAULT_CONTENT.work.filter(function (w) { return w.id === "work-001"; })[0];
      var defWatch = window.DEFAULT_CONTENT.work.filter(function (w) { return w.id === "mv-32-watch-compositing"; })[0];
      if (defWatch) out.work = out.work.map(function (w) {
        if (w.id !== "mv-32-watch-compositing") return w;
        return Object.assign({}, w, { description: defWatch.description, gallery: defWatch.gallery, serviceTag: defWatch.serviceTag, showTag: true });
      });
      if (defNivea) out.work = out.work.map(function (w) {
        if (w.id !== "work-001") return w;
        return Object.assign({}, w, { title: defNivea.title, description: defNivea.description, beforeImage: defNivea.beforeImage, boardImage: defNivea.boardImage, showTag: true });
      });
      if ((saved.version || 0) < 3) {
        var defWork = {};
        window.DEFAULT_CONTENT.work.forEach(function (w) { defWork[w.id] = w; });
        out.work = out.work.map(function (w) {
          if (/^site-/.test(w.id) && defWork[w.id]) return Object.assign({}, w, { description: defWork[w.id].description });
          return w;
        });
      }
    }
    return out;
  }
  function applyTheme() {
    var t = content.theme || {}, r = document.documentElement.style;
    if (t.bg) r.setProperty("--bg", t.bg);
    if (t.accent1) r.setProperty("--accent1", t.accent1);
    if (t.accent2) r.setProperty("--accent2", t.accent2);
    if (t.text) r.setProperty("--text", t.text);
  }
  function save() {
    return api("/api/content", { method: "PUT", body: { content: content, promptTemplates: templates } })
      .then(function (j) { content.version = j.version; toast("✓ Saved — live on the website now."); })
      .catch(function (e) { toast("Save failed: " + e.message, true); throw e; });
  }

  /* ---------- field helpers ---------- */
  function f(label, id, value, type) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" type="' + (type || "text") + '" value="' + esc(value || "") + '"></div>';
  }
  function ta(label, id, value, tall) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><textarea id="' + id + '"' + (tall ? ' class="tall"' : "") + ">" + esc(value || "") + "</textarea></div>";
  }
  function lines(label, id, arr, hint) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><textarea id="' + id + '">' + esc((arr || []).join("\n")) + "</textarea>" +
      (hint ? '<p class="hint">' + esc(hint) + "</p>" : "") + "</div>";
  }
  function check(label, id, on) {
    return '<label class="check"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "> " + esc(label) + "</label>";
  }
  function sel(label, id, value, options) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '">' +
      options.map(function (o) {
        var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
        return '<option value="' + esc(v) + '"' + (v === value ? " selected" : "") + ">" + esc(t) + "</option>";
      }).join("") + "</select></div>";
  }
  function imgField(label, id, value) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><div class="img-field">' +
      (value ? '<img class="img-prev" id="' + id + '-prev" src="' + esc(value) + '" alt="">' : '<img class="img-prev" id="' + id + '-prev" alt="" style="display:none">') +
      '<input id="' + id + '" value="' + esc(value || "") + '" placeholder="Image URL or upload →">' +
      '<span class="row-btns"><button type="button" class="mini" data-choose="' + id + '">Choose</button>' +
      '<button type="button" class="mini" data-upload="' + id + '">Upload</button></span></div></div>';
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function checked(id) { var el = document.getElementById(id); return !!(el && el.checked); }
  function lineArr(id) { return val(id).split("\n").map(function (s) { return s.trim(); }).filter(Boolean); }
  function saveBar(extra) {
    return '<div class="savebar"><button class="btn btn-primary" id="saveBtn" type="button">Save Changes</button>' +
      '<span class="hint">Saves to the server and goes live immediately.</span>' + (extra || "") + "</div>";
  }
  function bindSave(collect) {
    var btn = document.getElementById("saveBtn");
    if (btn) btn.addEventListener("click", function () {
      btn.disabled = true; btn.textContent = "Saving…";
      try { collect(); } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = "Save Changes"; return; }
      save().then(function () { render(); }).catch(function () { btn.disabled = false; btn.textContent = "Save Changes"; });
    });
    bindImageButtons();
  }
  function bindImageButtons() {
    document.querySelectorAll("[data-upload]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var input = document.createElement("input");
        input.type = "file"; input.accept = "image/jpeg,image/png,image/webp,image/svg+xml";
        input.onchange = function () { if (input.files[0]) uploadImage(input.files[0], btn.getAttribute("data-upload")); };
        input.click();
      });
    });
    document.querySelectorAll("[data-choose]").forEach(function (btn) {
      btn.addEventListener("click", function () { openMediaPicker(btn.getAttribute("data-choose")); });
    });
  }
  function uploadImage(file, targetId) {
    toast("Uploading image…");
    var done = function (dataUrl) {
      api("/api/upload", { method: "POST", body: { filename: file.name, dataUrl: dataUrl } })
        .then(function (j) {
          if (targetId) {
            document.getElementById(targetId).value = j.url;
            var prev = document.getElementById(targetId + "-prev");
            if (prev) { prev.src = j.url; prev.style.display = ""; }
          }
          toast("✓ Image uploaded. Press Save to publish it.");
          return j;
        })
        .catch(function (e) { toast("Upload failed: " + e.message, true); });
    };
    if (file.type === "image/svg+xml") {
      var reader = new FileReader();
      reader.onload = function () { done(reader.result); };
      reader.readAsDataURL(file);
    } else {
      window.compressImage(file, 1800, 0.86).then(done).catch(function () { toast("Could not read that image.", true); });
    }
  }
  function openMediaPicker(targetId) {
    var modal = document.getElementById("mediaModal");
    modal.classList.add("open");
    var grid = document.getElementById("mediaGrid");
    grid.innerHTML = '<p class="hint">Loading media…</p>';
    api("/api/media").then(function (j) {
      if (!j.files.length) { grid.innerHTML = '<p class="hint">No uploaded images yet. Use Upload in the Media section or any image field.</p>'; return; }
      grid.innerHTML = j.files.map(function (file) {
        return '<div class="media-item"><img src="' + esc(file.url) + '" alt=""><div class="mbody"><small>' + esc(file.pathname) + '</small>' +
          '<span class="row-btns"><button type="button" class="mini" data-pick="' + esc(file.url) + '">Use</button>' +
          '<button type="button" class="mini" data-copy="' + esc(file.url) + '">Copy URL</button></span></div></div>';
      }).join("");
      grid.querySelectorAll("[data-pick]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (targetId) {
            document.getElementById(targetId).value = b.getAttribute("data-pick");
            var prev = document.getElementById(targetId + "-prev");
            if (prev) { prev.src = b.getAttribute("data-pick"); prev.style.display = ""; }
          }
          modal.classList.remove("open");
        });
      });
      grid.querySelectorAll("[data-copy]").forEach(function (b) {
        b.addEventListener("click", function () {
          navigator.clipboard && navigator.clipboard.writeText(b.getAttribute("data-copy"));
          toast("URL copied.");
        });
      });
    }).catch(function (e) { grid.innerHTML = '<p class="hint">' + esc(e.message) + "</p>"; });
  }

  /* ---------- list item controls ---------- */
  function itemHead(title, i, total) {
    return '<div class="item-head"><b>' + esc(title) + '</b><span class="row-btns">' +
      '<button type="button" class="mini" data-move="-1" data-i="' + i + '"' + (i === 0 ? " disabled" : "") + '>↑ Up</button>' +
      '<button type="button" class="mini" data-move="1" data-i="' + i + '"' + (i === total - 1 ? " disabled" : "") + '>↓ Down</button>' +
      '<button type="button" class="mini" data-dup="' + i + '">Duplicate</button>' +
      '<button type="button" class="mini danger" data-del="' + i + '">Delete</button></span></div>';
  }
  function bindListControls(list, collect, rerender) {
    document.querySelectorAll("[data-move]").forEach(function (b) {
      b.addEventListener("click", function () {
        collect();
        var i = Number(b.getAttribute("data-i")), j = i + Number(b.getAttribute("data-move"));
        if (j < 0 || j >= list.length) return;
        var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
        rerender();
      });
    });
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Delete this item? This takes effect when you press Save.")) return;
        collect(); list.splice(Number(b.getAttribute("data-del")), 1); rerender();
      });
    });
    document.querySelectorAll("[data-dup]").forEach(function (b) {
      b.addEventListener("click", function () {
        collect();
        var copy = JSON.parse(JSON.stringify(list[Number(b.getAttribute("data-dup"))]));
        if (copy.id) copy.id = copy.id + "-copy-" + Date.now().toString(36);
        if (copy.slug) copy.slug = copy.slug + "-copy";
        list.splice(Number(b.getAttribute("data-dup")) + 1, 0, copy);
        rerender();
      });
    });
  }

  /* ---------- sections ---------- */
  var SECTIONS = [
    ["dashboard", "Dashboard"], ["home", "Home Page"], ["work", "My Work"], ["services", "Services"],
    ["visibility", "Visibility (Hide/Show)"],
    ["about", "About Me"], ["testimonials", "Testimonials"], ["social", "Reviews & Comments"], ["contact", "Contact Information"],
    ["inbox", "Inbox"], ["media", "Images / Media"], ["theme", "Theme / Colors"],
    ["settings", "Website Settings"], ["account", "Admin Account"]
  ];
  function shell(inner) {
    var unread = messages.filter(function (m) { return !m.read; }).length;
    root.innerHTML = '<div class="admin-shell"><aside class="side">' +
      '<a class="brand" href="index.html"><span class="logo">' + esc(content.settings.logoInitials || "M") + "</span>" + esc(content.settings.brandName) + "</a>" +
      "<nav>" + SECTIONS.map(function (s) {
        return '<button type="button" data-sec="' + s[0] + '"' + (section === s[0] ? ' class="active"' : "") + ">" + s[1] +
          (s[0] === "inbox" && unread ? ' <span class="count-badge">' + unread + "</span>" : "") +
          (s[0] === "social" && social && social.counts && social.counts.pending ? ' <span class="count-badge">' + social.counts.pending + "</span>" : "") + "</button>";
      }).join("") + "</nav>" +
      '<div style="margin-top:1.6rem;display:flex;flex-direction:column;gap:.6rem">' +
      '<a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener" style="justify-content:center">View Website ↗</a>' +
      '<button class="btn btn-ghost btn-sm" id="logoutBtn" type="button" style="justify-content:center">Sign Out (' + esc(username) + ")</button></div></aside>" +
      '<main class="main">' + inner + "</main></div>" +
      '<div class="modal" id="mediaModal"><div class="modal-box"><div class="item-head"><b>Choose an image</b>' +
      '<button type="button" class="mini" id="mediaClose">✕ Close</button></div><div class="media-grid" id="mediaGrid"></div></div></div>';
    document.querySelectorAll("[data-sec]").forEach(function (b) {
      b.addEventListener("click", function () { section = b.getAttribute("data-sec"); render(); window.scrollTo(0, 0); });
    });
    document.getElementById("logoutBtn").addEventListener("click", function () {
      api("/api/auth/logout", { method: "POST", body: {} }).then(function () { location.reload(); });
    });
    document.getElementById("mediaClose").addEventListener("click", function () {
      document.getElementById("mediaModal").classList.remove("open");
    });
  }
  function head(title, lead) { return "<h1>" + esc(title) + '</h1><p class="lead">' + esc(lead) + "</p>"; }

  function renderDashboard() {
    var pub = content.work.filter(function (w) { return w.published; }).length;
    var draft = content.work.length - pub;
    var reviews = content.testimonials.filter(function (t) { return t.published; }).length;
    var unread = messages.filter(function (m) { return !m.read; }).length;
    shell(head("Dashboard", "Everything on your website, editable from here. Changes save to the server and go live immediately — no rebuild, no redeploy.") +
      '<div class="dash-grid">' +
      '<button class="dash-card" data-go="work"><b>' + pub + '</b><span>Published work (' + draft + ' draft)</span></button>' +
      '<button class="dash-card" data-go="services"><b>' + content.services.length + '</b><span>Services</span></button>' +
      '<button class="dash-card" data-go="testimonials"><b>' + reviews + '</b><span>Published reviews</span></button>' +
      '<button class="dash-card" data-go="inbox"><b>' + unread + '</b><span>Unread messages</span></button>' +
      '<button class="dash-card" data-go="social"><b>' + (social && social.summary ? social.summary.count : 0) + '</b><span>Public reviews' +
      (social && social.summary && social.summary.count ? " · " + social.summary.average.toFixed(1) + "★ average" : "") +
      (social && social.counts && social.counts.pending ? " · " + social.counts.pending + " pending" : "") + '</span></button>' +
      '<button class="dash-card" data-go="social"><b>' + (social && social.counts ? social.counts.comments : 0) + '</b><span>Design comments</span></button></div>' +
      '<div class="panel"><h2>Quick start</h2><p class="sub">Add a finished design in <b>My Work</b> (upload screenshot → title → Publish), read enquiries in <b>Inbox</b>, and paste a real client review in <b>Testimonials</b> when one arrives.</p>' +
      '<div class="row-btns"><button class="btn btn-primary btn-sm" data-go="work" type="button">Add Work</button>' +
      '<button class="btn btn-ghost btn-sm" data-go="inbox" type="button">Open Inbox</button>' +
      '<a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">View Website ↗</a></div></div>');
    document.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { section = b.getAttribute("data-go"); render(); window.scrollTo(0, 0); });
    });
  }

  function renderHome() {
    var h = content.home, c = content.contact;
    shell(head("Home Page", "Hero, stats, section headings, about teaser, tools and the closing call to action.") +
      '<div class="panel"><h2>Hero</h2><p class="sub">Name, profession and availability live in Contact Information; portrait lives in Website Settings (shared with About Me).</p>' +
      f("Tagline", "h-tagline", h.tagline) + f("Tagline gradient part", "h-taglineAccent", h.taglineAccent) +
      lines("Rotating specialities (one per line)", "h-specialities", h.specialities) +
      ta("Intro paragraph", "h-intro", h.intro, true) +
      '<div class="grid2">' + f("Floating card 1 value", "h-f1v", h.floatCard1Value) + f("Floating card 1 label", "h-f1l", h.floatCard1Label) +
      f("Floating card 2 value", "h-f2v", h.floatCard2Value) + f("Floating card 2 label", "h-f2l", h.floatCard2Label) + "</div></div>" +
      '<div class="panel"><h2>Stats</h2>' + check("Show stats panel", "h-statsOn", h.statsOn) +
      h.stats.map(function (s, i) {
        return '<div class="grid2">' + f("Stat " + (i + 1) + " value", "h-stat-v" + i, s.value) + f("Stat " + (i + 1) + " label", "h-stat-l" + i, s.label) + "</div>";
      }).join("") + '<p class="hint">Only honest numbers you can stand behind.</p></div>' +
      '<div class="panel"><h2>Sections</h2>' +
      f("Services eyebrow", "h-svcEyebrow", h.servicesEyebrow) + f("Services heading", "h-svcHeading", h.servicesHeading) +
      f("Services heading gradient part", "h-svcAccent", h.servicesHeadingAccent) + ta("Services intro", "h-svcIntro", h.servicesIntro) +
      f("Featured work eyebrow", "h-featEyebrow", h.featuredEyebrow) + f("Featured heading", "h-featHeading", h.featuredHeading) +
      f("Featured heading gradient part", "h-featAccent", h.featuredHeadingAccent) + "</div>" +
      '<div class="panel"><h2>About teaser</h2><div class="grid2">' +
      f("Badge value", "h-badgeV", h.aboutBadgeValue) + f("Badge label", "h-badgeL", h.aboutBadgeLabel) + "</div>" +
      f("Heading", "h-aboutHeading", h.aboutHeading) + f("Heading gradient part", "h-aboutAccent", h.aboutHeadingAccent) +
      ta("Paragraph 1", "h-about1", h.aboutPara1, true) + ta("Paragraph 2", "h-about2", h.aboutPara2, true) +
      lines("Ticked bullets (one per line)", "h-aboutBullets", h.aboutBullets) + "</div>" +
      '<div class="panel"><h2>Tools, marquee & CTA</h2>' +
      f("Tools heading", "h-toolsHeading", h.toolsHeading) +
      lines("Tool chips (one per line)", "h-tools", h.tools, "Only tools you can honestly claim.") +
      lines("Marquee keywords (one per line)", "h-marquee", h.marquee) +
      check("Show testimonials slider (auto-hides with zero published reviews)", "h-testiOn", h.testimonialsOn) +
      f("Closing CTA heading", "h-ctaHeading", h.ctaHeading) + f("CTA gradient part", "h-ctaAccent", h.ctaHeadingAccent) +
      ta("Closing CTA text", "h-ctaText", h.ctaText) + "</div>" + saveBar());
    bindSave(function () {
      h.tagline = val("h-tagline"); h.taglineAccent = val("h-taglineAccent");
      h.specialities = lineArr("h-specialities"); h.intro = val("h-intro");
      h.floatCard1Value = val("h-f1v"); h.floatCard1Label = val("h-f1l");
      h.floatCard2Value = val("h-f2v"); h.floatCard2Label = val("h-f2l");
      h.statsOn = checked("h-statsOn");
      h.stats = h.stats.map(function (s, i) { return { value: val("h-stat-v" + i), label: val("h-stat-l" + i) }; });
      h.servicesEyebrow = val("h-svcEyebrow"); h.servicesHeading = val("h-svcHeading");
      h.servicesHeadingAccent = val("h-svcAccent"); h.servicesIntro = val("h-svcIntro");
      h.featuredEyebrow = val("h-featEyebrow"); h.featuredHeading = val("h-featHeading");
      h.featuredHeadingAccent = val("h-featAccent");
      h.aboutBadgeValue = val("h-badgeV"); h.aboutBadgeLabel = val("h-badgeL");
      h.aboutHeading = val("h-aboutHeading"); h.aboutHeadingAccent = val("h-aboutAccent");
      h.aboutPara1 = val("h-about1"); h.aboutPara2 = val("h-about2");
      h.aboutBullets = lineArr("h-aboutBullets");
      h.toolsHeading = val("h-toolsHeading"); h.tools = lineArr("h-tools");
      h.marquee = lineArr("h-marquee"); h.testimonialsOn = checked("h-testiOn");
      h.ctaHeading = val("h-ctaHeading"); h.ctaHeadingAccent = val("h-ctaAccent"); h.ctaText = val("h-ctaText");
      void c;
    });
  }

  function renderWork() {
    var list = content.work;
    var serviceNames = content.services.map(function (s) { return s.name; });
    shell(head("My Work", "Upload a screenshot, add a title and description, press Publish — it appears on My Work (and Home if featured) immediately. Prompt templates are private and never shown to visitors.") +
      '<div class="row-btns" style="margin-bottom:1.2rem"><button class="btn btn-primary btn-sm" id="addWork" type="button">+ Add Work</button>' +
      '<button class="btn btn-ghost btn-sm" id="bulkWork" type="button">Bulk Upload Screenshots</button>' +
      '<button class="btn btn-ghost btn-sm" id="delSamples" type="button">Delete All Concept Samples</button></div>' +
      list.map(function (w, i) {
        return '<div class="item">' + itemHead((w.published ? "● Published — " : "○ Draft — ") + (w.title || "Untitled"), i, list.length) +
          f("Title", "w-title-" + i, w.title) + ta("Description", "w-desc-" + i, w.description) +
          imgField("Screenshot", "w-image-" + i, w.image) +
          imgField("Before image (optional — enables Before/After slider)", "w-before-" + i, w.beforeImage) +
          f("Video (optional MP4 URL or video link)", "w-video-" + i, w.video) +
          f("Live website link (optional — shows LIVE badge + Visit button)", "w-link-" + i, w.link) +
          '<div class="grid2">' + sel("Service tag", "w-tag-" + i, w.serviceTag, [""].concat(serviceNames)) +
          f("Item ID (keep stable)", "w-id-" + i, w.id) + "</div>" +
          ta("Private prompt template (admin-only, never public)", "w-template-" + i, templates[w.id] || "") +
          check("Published (off = draft, hidden from visitors)", "w-pub-" + i, w.published) +
          check("Featured on Home Page", "w-feat-" + i, w.featured) +
          check("Concept Sample badge", "w-concept-" + i, w.concept) +
          check("Show service tag on card", "w-showtag-" + i, w.showTag) + "</div>";
      }).join("") + saveBar());
    function collect() {
      list.forEach(function (w, i) {
        var oldId = w.id;
        w.title = val("w-title-" + i); w.description = val("w-desc-" + i);
        w.image = val("w-image-" + i); w.beforeImage = val("w-before-" + i);
        w.video = val("w-video-" + i); w.link = val("w-link-" + i); w.serviceTag = val("w-tag-" + i);
        w.id = val("w-id-" + i) || oldId;
        var tpl = val("w-template-" + i);
        if (oldId !== w.id && templates[oldId] !== undefined) delete templates[oldId];
        if (tpl) templates[w.id] = tpl; else delete templates[w.id];
        w.published = checked("w-pub-" + i); w.featured = checked("w-feat-" + i);
        w.concept = checked("w-concept-" + i); w.showTag = checked("w-showtag-" + i);
      });
    }
    bindListControls(list, collect, renderWork);
    bindSave(collect);
    document.getElementById("addWork").addEventListener("click", function () {
      collect();
      list.unshift({ id: "work-" + Date.now().toString(36), title: "", description: "", image: "", beforeImage: "", video: "", serviceTag: "", showTag: false, concept: false, published: false, featured: false });
      renderWork(); window.scrollTo(0, 0);
    });
    document.getElementById("delSamples").addEventListener("click", function () {
      if (!confirm("Delete every item with the Concept Sample badge? Press Save afterwards to publish the change.")) return;
      collect();
      content.work = list = list.filter(function (w) { return !w.concept; });
      renderWork();
    });
    document.getElementById("bulkWork").addEventListener("click", function () {
      var input = document.createElement("input");
      input.type = "file"; input.accept = "image/jpeg,image/png,image/webp"; input.multiple = true;
      input.onchange = function () {
        collect();
        var files = Array.from(input.files || []);
        if (!files.length) return;
        toast("Uploading " + files.length + " screenshot(s)…");
        var chain = Promise.resolve();
        files.forEach(function (file) {
          chain = chain.then(function () {
            return window.compressImage(file, 1800, 0.86).then(function (dataUrl) {
              return api("/api/upload", { method: "POST", body: { filename: file.name, dataUrl: dataUrl } });
            }).then(function (j) {
              list.unshift({ id: "work-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: file.name.replace(/\.[^.]*$/, "").replace(/[-_]+/g, " "), description: "", image: j.url, beforeImage: "", video: "", serviceTag: "", showTag: false, concept: false, published: false, featured: false });
            });
          });
        });
        chain.then(function () { toast("✓ Uploaded as drafts — add titles, tick Published, then Save."); renderWork(); })
          .catch(function (e) { toast("Bulk upload stopped: " + e.message, true); renderWork(); });
      };
      input.click();
    });
  }

  function renderServices() {
    var list = content.services;
    var icons = ["camera", "video", "cube", "cart", "shirt", "wand", "share", "megaphone", "pen", "layout", "code"];
    shell(head("Services", "These fill the Services page, Home cards, footer list and Contact dropdown from one list. Keep slugs stable — Get Started links use them.") +
      '<div class="row-btns" style="margin-bottom:1.2rem"><button class="btn btn-primary btn-sm" id="addSvc" type="button">+ Add Service</button></div>' +
      list.map(function (s, i) {
        return '<div class="item">' + itemHead((s.published === false ? "🚫 HIDDEN — " : "👁 ") + (s.flagship ? "★ Flagship — " : "") + (s.name || "Untitled service"), i, list.length) +
          check("👁 Show this service publicly — uncheck to HIDE it (public will not see it anywhere; only you see/edit it here in Admin)", "s-pub-" + i, s.published !== false) +
          f("Service name", "s-name-" + i, s.name) +
          '<div class="grid3">' + sel("Group tag", "s-group-" + i, s.group, ["CREATE", "PROMOTE", "BRAND & BUILD"]) +
          sel("Filter group", "s-filter-" + i, s.filter, [["photo", "Photo"], ["video", "Video"], ["ecommerce", "E-commerce"], ["social", "Social"], ["brand", "Brand"], ["web", "Web"]]) +
          sel("Icon", "s-icon-" + i, s.icon, icons) + "</div>" +
          ta("Description", "s-desc-" + i, s.description) +
          lines("What's Included (one per line)", "s-included-" + i, s.included) +
          f("Deliverable chips (comma separated)", "s-chips-" + i, (s.chips || []).join(", ")) +
          '<div class="grid2">' + f("Footer note", "s-note-" + i, s.footerNote) + f("Slug (keep stable)", "s-slug-" + i, s.slug) + "</div>" +
          imgField("Service visual image (optional — shown on the card)", "s-visualImage-" + i, s.visualImage) +
          ta("💰 Pricing packages — edit name, PRICE, note, features here (JSON; leave [] for no packages)", "s-packages-" + i, JSON.stringify(s.packages || [], null, 1), true) +
          check("Flagship wide card", "s-flag-" + i, s.flagship) +
          sel("Flagship card visual", "s-visual-" + i, s.visual || "", [["", "None"], ["beforeafter", "Before/After slider"], ["video", "Video preview"]]) + "</div>";
      }).join("") + saveBar());
    function collect() {
      list.forEach(function (s, i) {
        s.name = val("s-name-" + i); s.group = val("s-group-" + i); s.filter = val("s-filter-" + i);
        s.icon = val("s-icon-" + i); s.description = val("s-desc-" + i);
        s.included = lineArr("s-included-" + i);
        s.chips = val("s-chips-" + i).split(",").map(function (x) { return x.trim(); }).filter(Boolean);
        s.footerNote = val("s-note-" + i); s.slug = val("s-slug-" + i) || s.slug;
        s.published = checked("s-pub-" + i);
        s.flagship = checked("s-flag-" + i); s.visual = val("s-visual-" + i);
        s.visualImage = val("s-visualImage-" + i);
        try { s.packages = JSON.parse(val("s-packages-" + i) || "[]"); }
        catch (e) { throw new Error("Packages JSON is invalid for service " + (i + 1) + " (" + s.name + "). Fix it or set [] ."); }
        if (!Array.isArray(s.packages)) throw new Error("Packages must be a JSON list for service " + (i + 1) + ".");
      });
    }
    bindListControls(list, collect, renderServices);
    bindSave(collect);
    document.getElementById("addSvc").addEventListener("click", function () {
      collect();
      list.push({ slug: "service-" + Date.now().toString(36), name: "", group: "CREATE", filter: "photo", icon: "camera", flagship: false, published: true, visual: "", description: "", included: [], chips: [], footerNote: "Pricing on request" });
      renderServices();
    });
  }

  var VIS_SECTIONS = [
    ["hero", "Home — Hero (photo, name, intro, social icons)"],
    ["stats", "Home — Stats strip (7 categories, 117+ concepts…)"],
    ["homeServices", "Home — Services section (all service cards on Home)"],
    ["featuredWork", "Home — Featured work section"],
    ["homeAbout", "Home — About Me section"],
    ["toolkit", "Home — Toolkit section"],
    ["marquee", "Home — Scrolling marquee strip"],
    ["homeTestimonials", "Home — Client feedback slider"],
    ["servicesSteps", "Services page — 4 steps strip"],
    ["servicesList", "Services page — All service cards + packages"],
    ["liveWebsites", "Services page — Live websites section (OrchaFresh / OK Courier / BT Courier)"],
    ["workGrid", "My Work page — Design/website grid"],
    ["testimonialsList", "Testimonials page — Client reviews list"],
    ["publicReviews", "Testimonials page — Public rating + review form"],
    ["cta", "All pages — Bottom 'Start a Project' banner"]
  ];
  function ensureVisibility() {
    if (!content.settings.visibility || typeof content.settings.visibility !== "object") content.settings.visibility = {};
    if (!content.settings.visibility.groups || typeof content.settings.visibility.groups !== "object") content.settings.visibility.groups = {};
    return content.settings.visibility;
  }
  function renderVisibility() {
    var v = ensureVisibility();
    var groups = ["CREATE", "PROMOTE", "BRAND & BUILD"];
    function priceSummary(svc) {
      if (svc.packages && svc.packages.length) return svc.packages.map(function (pk) { return pk.name + " " + pk.price; }).join(" · ");
      return svc.footerNote || "Pricing on request";
    }
    shell(head("Visibility (Hide/Show)", "Tick = public can see it. Untick = completely hidden from the public website (Home, Services, footer, contact dropdown — everywhere), but it stays here in your Admin Panel, fully editable, and you can show it again anytime. Nothing is deleted. Press Save Changes and it is live instantly.") +
      '<div class="panel"><h2>Page sections — whole section on/off</h2>' +
      VIS_SECTIONS.map(function (row) {
        return check(row[1], "vis-" + row[0], v[row[0]] !== false);
      }).join("") + "</div>" +
      '<div class="panel"><h2>Service groups — whole group on/off</h2>' +
      '<p class="sub">Example: untick BRAND &amp; BUILD to hide Logo + UI/UX + Website services together, or keep the group on and hide single services below.</p>' +
      groups.map(function (g, i) {
        var names = content.services.filter(function (svc) { return svc.group === g; }).map(function (svc) { return svc.name; }).join(", ");
        return check(g + " — " + names, "vis-group-" + i, v.groups[g] !== false);
      }).join("") + "</div>" +
      '<div class="panel"><h2>Individual services — one by one on/off</h2>' +
      '<p class="sub">Hide any single service (poster, product design, UI/UX, website…) without touching the others. To edit its price, description, packages or anything else, open the Services menu — every field is editable there, hidden or not.</p>' +
      content.services.map(function (svc, i) {
        return check((svc.published === false ? "🚫 " : "👁 ") + svc.name + "  [" + svc.group + "]  —  " + priceSummary(svc), "vis-svc-" + i, svc.published !== false);
      }).join("") + "</div>" +
      '<div class="panel"><h2>Individual designs / websites — one by one on/off</h2>' +
      '<p class="sub">Same as the Published tick in My Work. Hidden designs also disappear from Home featured work and the live-websites section.</p>' +
      content.work.map(function (w, i) {
        return check((w.published ? "👁 " : "🚫 ") + (w.title || "Untitled"), "vis-work-" + i, !!w.published);
      }).join("") + "</div>" + saveBar());
    bindSave(function () {
      VIS_SECTIONS.forEach(function (row) { v[row[0]] = checked("vis-" + row[0]); });
      groups.forEach(function (g, i) { v.groups[g] = checked("vis-group-" + i); });
      content.services.forEach(function (svc, i) { svc.published = checked("vis-svc-" + i); });
      content.work.forEach(function (w, i) { w.published = checked("vis-work-" + i); });
    });
  }

  function renderAbout() {
    var a = content.about;
    shell(head("About Me", "Photo and story. The portrait is shared with the Home hero — change it in Website Settings.") +
      '<div class="panel"><h2>Page header</h2><div class="grid2">' +
      f("Heading line 1", "a-h1", a.heading1) + f("Heading line 2 (gradient)", "a-h2", a.heading2) + "</div>" +
      ta("Intro paragraph", "a-intro", a.intro, true) +
      f("Opening line", "a-opening", a.openingLine) +
      f("Location line under photo", "a-loc", a.locationShort) + "</div>" +
      '<div class="panel"><h2>Story paragraphs</h2>' +
      a.paragraphs.map(function (p, i) { return ta("Paragraph " + (i + 1), "a-p" + i, p, true); }).join("") +
      '<div class="row-btns"><button type="button" class="mini" id="addPara">+ Add paragraph</button>' +
      '<button type="button" class="mini danger" id="delPara">Remove last paragraph</button></div></div>' +
      '<div class="panel"><h2>Call to action</h2>' +
      f("CTA heading", "a-ctaH", a.ctaHeading) + f("CTA gradient part", "a-ctaA", a.ctaHeadingAccent) +
      ta("CTA text", "a-ctaT", a.ctaText) + "</div>" + saveBar());
    function collect() {
      a.heading1 = val("a-h1"); a.heading2 = val("a-h2"); a.intro = val("a-intro");
      a.openingLine = val("a-opening"); a.locationShort = val("a-loc");
      a.paragraphs = a.paragraphs.map(function (_, i) { return val("a-p" + i); }).filter(Boolean);
      a.ctaHeading = val("a-ctaH"); a.ctaHeadingAccent = val("a-ctaA"); a.ctaText = val("a-ctaT");
    }
    bindSave(collect);
    document.getElementById("addPara").addEventListener("click", function () { collect(); a.paragraphs.push(""); renderAbout(); });
    document.getElementById("delPara").addEventListener("click", function () { collect(); a.paragraphs.pop(); renderAbout(); });
  }

  function renderTestimonials() {
    var list = content.testimonials;
    var serviceNames = content.services.map(function (s) { return s.name; });
    shell(head("Testimonials", "Only real reviews from real clients, published with their permission. The public page shows an honest empty state until the first one is published, and the Home slider appears automatically.") +
      '<div class="row-btns" style="margin-bottom:1.2rem"><button class="btn btn-primary btn-sm" id="addRev" type="button">+ Add Review</button></div>' +
      (list.length ? "" : '<div class="panel"><p class="sub" style="margin:0">No reviews yet. When a client sends feedback, add it here exactly as they wrote it, tick the permission box, publish — done.</p></div>') +
      list.map(function (t, i) {
        return '<div class="item">' + itemHead((t.published ? "● Published — " : "○ Draft — ") + (t.name || "Unnamed client"), i, list.length) +
          '<div class="grid2">' + f("Client name (as agreed to show)", "t-name-" + i, t.name) +
          f("Role / company (optional)", "t-role-" + i, t.role) + "</div>" +
          '<div class="grid2">' + sel("Service tag", "t-tag-" + i, t.serviceTag, [""].concat(serviceNames)) +
          sel("Star rating (exactly as given)", "t-stars-" + i, String(t.stars || ""), [["", "Choose…"], ["5", "★★★★★ (5)"], ["4", "★★★★☆ (4)"], ["3", "★★★☆☆ (3)"], ["2", "★★☆☆☆ (2)"], ["1", "★☆☆☆☆ (1)"]]) + "</div>" +
          ta("Review text (exactly as the client wrote it)", "t-text-" + i, t.text, true) +
          imgField("Client photo (optional — initials avatar is used otherwise)", "t-photo-" + i, t.photo) +
          f("Source note (admin-only, e.g. WhatsApp / email)", "t-source-" + i, t.source) +
          check("Client agreed to publish this review", "t-perm-" + i, t.permission) +
          check("Published", "t-pub-" + i, t.published) +
          check("Pin as featured review", "t-feat-" + i, t.featured) + "</div>";
      }).join("") + saveBar());
    function collect() {
      list.forEach(function (t, i) {
        t.name = val("t-name-" + i); t.role = val("t-role-" + i);
        t.serviceTag = val("t-tag-" + i); t.stars = Number(val("t-stars-" + i)) || 0;
        t.text = val("t-text-" + i); t.photo = val("t-photo-" + i); t.source = val("t-source-" + i);
        t.permission = checked("t-perm-" + i);
        t.published = checked("t-pub-" + i);
        if (t.published && !t.permission) throw new Error("Review " + (i + 1) + " cannot publish without client permission ticked.");
        if (t.published && (!t.name || !t.text || !t.stars)) throw new Error("Review " + (i + 1) + " needs name, text and star rating before publishing.");
        t.featured = checked("t-feat-" + i);
      });
    }
    bindListControls(list, collect, renderTestimonials);
    bindSave(collect);
    document.getElementById("addRev").addEventListener("click", function () {
      collect();
      list.unshift({ name: "", role: "", serviceTag: "", stars: 0, text: "", photo: "", source: "", permission: false, published: false, featured: false });
      renderTestimonials(); window.scrollTo(0, 0);
    });
  }

  function socialItemHtml(type, x) {
    var workTitle = "";
    if (type === "comment") {
      var w = content.work.filter(function (i) { return i.id === x.workId; })[0];
      workTitle = w ? w.title : x.workId;
    }
    var statusBadge = x.status === "approved" ? '<span class="count-badge" style="background:#059669">LIVE</span>'
      : x.status === "pending" ? '<span class="count-badge">PENDING</span>'
      : '<span class="count-badge" style="background:#6b7280">HIDDEN</span>';
    return '<div class="msg"><div class="item-head" style="margin-bottom:.4rem"><b>' + esc(x.name) + " " + statusBadge + '</b>' +
      '<span class="meta">' + esc(new Date(x.at).toLocaleString()) + "</span></div>" +
      (type === "review"
        ? '<p class="meta"><span style="color:#f59e0b;letter-spacing:.15em">' + window.SiteRender.stars(x.rating) + "</span> " + x.rating + "/5" +
          (x.serviceTag ? " · " + esc(x.serviceTag) : "") + "</p>"
        : '<p class="meta">On: <b>' + esc(workTitle) + "</b></p>") +
      '<p style="margin:.7rem 0;white-space:pre-wrap">' + esc(x.text) + "</p>" +
      '<div class="row-btns">' +
      (x.status !== "approved" ? '<button type="button" class="mini" data-soc-act="approve" data-soc-type="' + type + '" data-soc-id="' + esc(x.id) + '">Approve / Show</button>' : "") +
      (x.status !== "hidden" ? '<button type="button" class="mini" data-soc-act="hide" data-soc-type="' + type + '" data-soc-id="' + esc(x.id) + '">Hide</button>' : "") +
      '<button type="button" class="mini danger" data-soc-act="delete" data-soc-type="' + type + '" data-soc-id="' + esc(x.id) + '">Delete</button>' +
      "</div></div>";
  }
  function renderSocial() {
    if (!social) {
      shell(head("Reviews & Comments", "Loading…"));
      loadSocial().then(render);
      return;
    }
    var st = social.settings || {};
    shell(head("Reviews & Comments", "Every public review and design comment, stored in your database. Approve, hide or delete anything here — changes are live instantly. The public average and count update automatically.") +
      '<div class="dash-grid">' +
      '<div class="dash-card"><b>' + social.summary.count + '</b><span>Live reviews</span></div>' +
      '<div class="dash-card"><b>' + (social.summary.count ? social.summary.average.toFixed(1) + "★" : "—") + '</b><span>Average rating</span></div>' +
      '<div class="dash-card"><b>' + social.counts.comments + '</b><span>Total comments</span></div>' +
      '<div class="dash-card"><b>' + social.counts.pending + '</b><span>Waiting approval</span></div></div>' +
      '<div class="panel"><h2>Controls</h2>' +
      check("Public reviews ON (visitors can rate & review)", "soc-reviewsOn", st.reviewsOn) +
      check("Design comments ON (visitors can comment on work)", "soc-commentsOn", st.commentsOn) +
      check("Require my approval before publishing (off = publish instantly)", "soc-requireApproval", st.requireApproval) +
      '<div class="row-btns" style="margin-top:1rem"><button class="btn btn-primary btn-sm" id="socSaveSettings" type="button">Save Controls</button>' +
      '<button class="btn btn-ghost btn-sm" id="socRefresh" type="button">↻ Refresh</button>' +
      '<a class="btn btn-ghost btn-sm" href="testimonials.html" target="_blank" rel="noopener">View Public Reviews ↗</a></div></div>' +
      "<h2 style=\"margin:1.6rem 0 1rem\">Reviews (" + social.reviews.length + ")</h2>" +
      (social.reviews.length ? social.reviews.map(function (r) { return socialItemHtml("review", r); }).join("")
        : '<div class="panel"><p class="sub" style="margin:0">No public reviews yet. Share your Testimonials page link and ask clients to rate you there.</p></div>') +
      "<h2 style=\"margin:1.6rem 0 1rem\">Design comments (" + social.comments.length + ")</h2>" +
      (social.comments.length ? social.comments.map(function (c) { return socialItemHtml("comment", c); }).join("")
        : '<div class="panel"><p class="sub" style="margin:0">No comments yet. Visitors can comment inside every design in My Work.</p></div>'));
    document.getElementById("socSaveSettings").addEventListener("click", function () {
      api("/api/admin/social/settings", { method: "POST", body: {
        reviewsOn: checked("soc-reviewsOn"), commentsOn: checked("soc-commentsOn"),
        requireApproval: checked("soc-requireApproval")
      } }).then(function () { toast("✓ Controls saved — live now."); return loadSocial(); }).then(render)
        .catch(function (e) { toast(e.message, true); });
    });
    document.getElementById("socRefresh").addEventListener("click", function () { loadSocial().then(render); });
    document.querySelectorAll("[data-soc-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var act = b.getAttribute("data-soc-act");
        if (act === "delete" && !confirm("Delete this permanently?")) return;
        api("/api/admin/social/action", { method: "POST", body: {
          type: b.getAttribute("data-soc-type"), id: b.getAttribute("data-soc-id"), action: act
        } }).then(function () { toast("✓ Done."); return loadSocial(); }).then(render)
          .catch(function (e) { toast(e.message, true); });
      });
    });
  }
  function loadSocial() {
    return api("/api/admin/social").then(function (j) { social = j; }).catch(function () { social = null; });
  }

  function renderContact() {
    var c = content.contact;
    shell(head("Contact Information", "Fills the Contact page, footer and every email / phone / WhatsApp link. Empty fields hide their card or icon automatically.") +
      '<div class="panel"><h2>Identity</h2><div class="grid2">' +
      f("Full name", "c-name", c.name) + f("Profession", "c-prof", c.profession) + "</div>" +
      f("Availability pill text", "c-avail", c.availability) +
      f("Location line", "c-loc", c.locationLine) + "</div>" +
      '<div class="panel"><h2>Contact details</h2><div class="grid2">' +
      f("Email", "c-email", c.email, "email") + f("Phone (display)", "c-phone", c.phone) + "</div>" +
      f("WhatsApp number (digits with country code)", "c-wa", c.whatsapp) +
      f("WhatsApp prefilled greeting", "c-waGreet", c.whatsappGreeting) + "</div>" +
      '<div class="panel"><h2>Social links</h2><div class="grid2">' +
      f("Facebook URL", "c-fb", c.socials.facebook) + f("Instagram URL", "c-ig", c.socials.instagram) +
      f("Threads URL", "c-th", c.socials.threads) + f("Behance URL", "c-be", c.socials.behance) + f("Adobe Stock URL", "c-as", c.socials.adobeStock) +
      f("LinkedIn URL", "c-li", c.socials.linkedin) + f("GitHub URL", "c-gh", c.socials.github) + "</div></div>" +
      '<div class="panel"><h2>Contact page wording</h2><div class="grid2">' +
      f("Heading line 1", "c-h1", c.pageHeading1) + f("Heading line 2 (gradient)", "c-h2", c.pageHeading2) + "</div>" +
      ta("Intro paragraph", "c-intro", c.pageIntro, true) +
      '<div class="grid2">' + f("Form heading", "c-formH", c.formHeading) + f("Form sub-heading", "c-formS", c.formSub) + "</div>" +
      ta("Privacy line", "c-privacy", c.privacyLine) + "</div>" + saveBar());
    bindSave(function () {
      c.name = val("c-name"); c.profession = val("c-prof"); c.availability = val("c-avail");
      c.locationLine = val("c-loc"); c.email = val("c-email"); c.phone = val("c-phone");
      c.whatsapp = val("c-wa").replace(/[^\d]/g, ""); c.whatsappGreeting = val("c-waGreet");
      c.socials = { facebook: val("c-fb"), instagram: val("c-ig"), threads: val("c-th"), behance: val("c-be"), adobeStock: val("c-as"), linkedin: val("c-li"), github: val("c-gh") };
      c.pageHeading1 = val("c-h1"); c.pageHeading2 = val("c-h2"); c.pageIntro = val("c-intro");
      c.formHeading = val("c-formH"); c.formSub = val("c-formS"); c.privacyLine = val("c-privacy");
      content.settings.brandName = c.name;
    });
  }

  function renderInbox() {
    shell(head("Inbox", "Every message from the Contact form, newest first. Product photos attached by clients are private — only you see them here.") +
      (messages.length ? messages.map(function (m) {
        var wa = m.phone ? "https://wa.me/" + m.phone.replace(/[^\d]/g, "") : "";
        return '<div class="msg' + (m.read ? "" : " unread") + '"><div class="item-head" style="margin-bottom:.4rem"><b>' + esc(m.name) +
          (m.read ? "" : ' <span class="count-badge">NEW</span>') + '</b><span class="meta">' + esc(new Date(m.at).toLocaleString()) + "</span></div>" +
          '<p class="meta">' + esc(m.email) + (m.phone ? " · " + esc(m.phone) : "") + " · Service: <b>" + esc(m.service) + "</b></p>" +
          '<p style="margin:.7rem 0;white-space:pre-wrap">' + esc(m.message) + "</p>" +
          (m.photoLink ? '<p class="meta">Product link: <a href="' + esc(m.photoLink) + '" target="_blank" rel="noopener" style="color:var(--accent2)">' + esc(m.photoLink) + "</a></p>" : "") +
          (m.photo ? '<img class="photo" src="' + esc(m.photo) + '" alt="Client product photo">' : "") +
          '<div class="row-btns" style="margin-top:1rem">' +
          '<a class="mini" href="mailto:' + esc(m.email) + '?subject=' + encodeURIComponent("Re: Your project enquiry") + '">Reply by Email</a>' +
          (wa ? '<a class="mini" href="' + wa + '" target="_blank" rel="noopener">Reply on WhatsApp</a>' : "") +
          '<button type="button" class="mini" data-read="' + esc(m.id) + '" data-to="' + (m.read ? "0" : "1") + '">' + (m.read ? "Mark Unread" : "Mark Read") + "</button>" +
          '<button type="button" class="mini danger" data-delmsg="' + esc(m.id) + '">Delete</button></div></div>';
      }).join("") : '<div class="panel"><p class="sub" style="margin:0">No messages yet. When a visitor sends the Contact form, it lands here instantly.</p></div>'));
    document.querySelectorAll("[data-read]").forEach(function (b) {
      b.addEventListener("click", function () {
        api("/api/inbox/read", { method: "POST", body: { id: b.getAttribute("data-read"), read: b.getAttribute("data-to") === "1" } })
          .then(loadMessages).then(render).catch(function (e) { toast(e.message, true); });
      });
    });
    document.querySelectorAll("[data-delmsg]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Delete this message permanently?")) return;
        api("/api/inbox?id=" + encodeURIComponent(b.getAttribute("data-delmsg")), { method: "DELETE" })
          .then(loadMessages).then(render).catch(function (e) { toast(e.message, true); });
      });
    });
  }

  function renderMedia() {
    shell(head("Images / Media", "Uploaded public images. Copy a URL, or pick images directly inside any image field with its Choose button. Private inbox photos are never listed here.") +
      '<div class="row-btns" style="margin-bottom:1.2rem"><button class="btn btn-primary btn-sm" id="mediaUpload" type="button">Upload Image</button></div>' +
      '<div class="media-grid" id="mediaGridFull"><p class="hint">Loading…</p></div>');
    function load() {
      api("/api/media").then(function (j) {
        var grid = document.getElementById("mediaGridFull");
        if (!j.files.length) { grid.innerHTML = '<p class="hint">No uploads yet.</p>'; return; }
        var used = JSON.stringify(content);
        grid.innerHTML = j.files.map(function (file) {
          var inUse = used.indexOf(file.url) !== -1;
          return '<div class="media-item"><img src="' + esc(file.url) + '" alt=""><div class="mbody"><small>' + esc(file.pathname) +
            (file.size ? " · " + Math.round(file.size / 1024) + " KB" : "") + (inUse ? " · IN USE" : "") + '</small>' +
            '<span class="row-btns"><button type="button" class="mini" data-copy="' + esc(file.url) + '">Copy URL</button>' +
            '<button type="button" class="mini danger" data-delmedia="' + esc(file.url) + '" data-used="' + (inUse ? "1" : "") + '">Delete</button></span></div></div>';
        }).join("");
        grid.querySelectorAll("[data-copy]").forEach(function (b) {
          b.addEventListener("click", function () { navigator.clipboard && navigator.clipboard.writeText(b.getAttribute("data-copy")); toast("URL copied."); });
        });
        grid.querySelectorAll("[data-delmedia]").forEach(function (b) {
          b.addEventListener("click", function () {
            var warn = b.getAttribute("data-used") ? "This image is currently used on the website. Deleting it will break that spot. Continue?" : "Delete this image?";
            if (!confirm(warn)) return;
            api("/api/media?url=" + encodeURIComponent(b.getAttribute("data-delmedia")), { method: "DELETE" })
              .then(function () { toast("Image deleted."); load(); })
              .catch(function (e) { toast(e.message, true); });
          });
        });
      }).catch(function (e) { document.getElementById("mediaGridFull").innerHTML = '<p class="hint">' + esc(e.message) + "</p>"; });
    }
    load();
    document.getElementById("mediaUpload").addEventListener("click", function () {
      var input = document.createElement("input");
      input.type = "file"; input.accept = "image/jpeg,image/png,image/webp,image/svg+xml";
      input.onchange = function () {
        if (!input.files[0]) return;
        var file = input.files[0];
        var done = function (dataUrl) {
          api("/api/upload", { method: "POST", body: { filename: file.name, dataUrl: dataUrl } })
            .then(function () { toast("✓ Image uploaded."); load(); })
            .catch(function (e) { toast("Upload failed: " + e.message, true); });
        };
        if (file.type === "image/svg+xml") { var r = new FileReader(); r.onload = function () { done(r.result); }; r.readAsDataURL(file); }
        else window.compressImage(file, 1800, 0.86).then(done);
      };
      input.click();
    });
  }

  function renderTheme() {
    var t = content.theme;
    var presets = [
      ["Light Gradient (default)", "#F8F7FF", "#7C3AED", "#06B6D4", "#141126"],
      ["Violet / Cyan (dark)", "#070B14", "#7C3AED", "#22D3EE", "#F4F6FB"],
      ["Emerald / Lime", "#06120C", "#059669", "#A3E635", "#F2FBF5"],
      ["Sunset", "#140A07", "#EA580C", "#FACC15", "#FFF7ED"],
      ["Rose / Violet", "#120714", "#DB2777", "#8B5CF6", "#FDF2F8"],
      ["Ocean", "#04121F", "#2563EB", "#06B6D4", "#EFF6FF"],
      ["Gold / Noir", "#0D0B06", "#B45309", "#F59E0B", "#FFFBEB"]
    ];
    shell(head("Theme / Colors", "Visitors see the light gradient theme by default and can switch to dark mode themselves. Accent colours drive the gradient in both modes.") +
      '<div class="panel"><div class="grid2">' +
      f("Background", "th-bg", t.bg, "color") + f("Text", "th-text", t.text, "color") +
      f("Accent start", "th-a1", t.accent1, "color") + f("Accent end", "th-a2", t.accent2, "color") + "</div>" +
      '<p style="font-weight:800;margin-top:.6rem">Presets</p><div class="preset-row">' +
      presets.map(function (p, i) {
        return '<button type="button" class="preset" data-preset="' + i + '" title="' + esc(p[0]) + '" style="background:linear-gradient(120deg,' + p[2] + "," + p[3] + ')"></button>';
      }).join("") + "</div>" +
      '<div class="theme-preview" id="themePreview"><span class="eyebrow">Preview</span>' +
      '<h2 style="font-size:2rem;margin:.4rem 0">Scroll-stopping visuals, <span class="grad-text">designed to sell.</span></h2>' +
      '<p style="color:var(--muted);margin-bottom:1.1rem">This is how headings, buttons and cards will look with the chosen colours.</p>' +
      '<span class="btn btn-primary btn-sm">Start a Project</span> <span class="btn btn-ghost btn-sm">See My Work</span></div>' +
      '<button type="button" class="mini" id="themeReset">Restore original theme</button></div>' + saveBar());
    function preview() {
      content.theme = { bg: val("th-bg"), text: val("th-text"), accent1: val("th-a1"), accent2: val("th-a2") };
      applyTheme();
      document.getElementById("themePreview").style.background = content.theme.bg;
    }
    ["th-bg", "th-text", "th-a1", "th-a2"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", preview);
    });
    document.querySelectorAll("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = presets[Number(b.getAttribute("data-preset"))];
        document.getElementById("th-bg").value = p[1];
        document.getElementById("th-a1").value = p[2];
        document.getElementById("th-a2").value = p[3];
        document.getElementById("th-text").value = p[4];
        preview();
      });
    });
    document.getElementById("themeReset").addEventListener("click", function () {
      var d = window.DEFAULT_CONTENT.theme;
      document.getElementById("th-bg").value = d.bg;
      document.getElementById("th-a1").value = d.accent1;
      document.getElementById("th-a2").value = d.accent2;
      document.getElementById("th-text").value = d.text;
      preview();
    });
    preview();
    bindSave(preview);
  }

  function renderSettings() {
    var s = content.settings;
    shell(head("Website Settings", "Brand, logo, portrait, browser title and the content reset.") +
      '<div class="panel"><h2>Brand</h2><div class="grid2">' +
      f("Brand name", "set-brand", s.brandName) + f("Logo initials", "set-initials", s.logoInitials) + "</div>" +
      imgField("Logo image (replaces initials when set)", "set-logo", s.logoImage) +
      imgField("Browser tab icon / favicon", "set-favicon", s.favicon) +
      imgField("Portrait photo (Home hero + About Me)", "set-portrait", s.portrait) + "</div>" +
      '<div class="panel"><h2>Search & footer</h2>' +
      f("Browser title (Home)", "set-title", s.siteTitle) +
      ta("Meta description", "set-meta", s.metaDescription) +
      ta("Footer summary", "set-footer", s.footerSummary) + "</div>" +
      '<div class="panel"><h2>Reset content</h2><p class="sub">Restores the original default content. Uploaded images, your theme and your login are kept. This overwrites your edits — type RESET to confirm.</p>' +
      f("Type RESET to enable", "set-reset-confirm", "") +
      '<button type="button" class="btn btn-ghost" id="resetBtn">Reset to Original Content</button></div>' + saveBar());
    function collect() {
      s.brandName = val("set-brand"); s.logoInitials = val("set-initials");
      s.logoImage = val("set-logo"); s.favicon = val("set-favicon"); s.portrait = val("set-portrait");
      s.siteTitle = val("set-title"); s.metaDescription = val("set-meta"); s.footerSummary = val("set-footer");
    }
    bindSave(collect);
    document.getElementById("resetBtn").addEventListener("click", function () {
      if (val("set-reset-confirm") !== "RESET") { toast("Type RESET in the box first.", true); return; }
      if (!confirm("Really reset all content to the original defaults? Images, theme and login stay.")) return;
      var theme = content.theme;
      content = JSON.parse(JSON.stringify(window.DEFAULT_CONTENT));
      content.theme = theme;
      templates = {};
      save().then(function () { applyTheme(); render(); });
    });
  }

  function renderAccount() {
    shell(head("Admin Account", "Change your username or password. Changing either signs out every other session immediately.") +
      '<div class="panel"><p class="sub">Signed in as <b>' + esc(username) + "</b></p>" +
      f("Current password (required)", "acc-current", "", "password") +
      f("New username (leave empty to keep)", "acc-user", "") +
      f("New password (min 10 characters, leave empty to keep)", "acc-pass", "", "password") +
      f("Repeat new password", "acc-pass2", "", "password") +
      '<button class="btn btn-primary" id="accBtn" type="button">Update Account</button>' +
      '<p class="hint" style="margin-top:1.2rem">Forgot your password? In the Vercel dashboard, delete the <b>private.json</b> record from the private Blob store, set a new SETUP_TOKEN environment variable, redeploy, then open /admin to create the account again. Your content and images stay untouched — only inbox messages stored in that record would be lost, so export anything important first.</p></div>');
    document.getElementById("accBtn").addEventListener("click", function () {
      var current = val("acc-current"), user = val("acc-user"), pass = val("acc-pass"), pass2 = val("acc-pass2");
      if (!current) { toast("Enter your current password.", true); return; }
      if (pass && pass !== pass2) { toast("New passwords do not match.", true); return; }
      if (!user && !pass) { toast("Nothing to change — enter a new username or password.", true); return; }
      api("/api/auth/change", { method: "POST", body: { currentPassword: current, newUsername: user || undefined, newPassword: pass || undefined } })
        .then(function (j) { username = j.username; toast("✓ Account updated. Other sessions signed out."); render(); })
        .catch(function (e) { toast(e.message, true); });
    });
  }

  function render() {
    applyTheme();
    ({ dashboard: renderDashboard, home: renderHome, work: renderWork, services: renderServices, visibility: renderVisibility,
       about: renderAbout, testimonials: renderTestimonials, social: renderSocial, contact: renderContact, inbox: renderInbox,
       media: renderMedia, theme: renderTheme, settings: renderSettings, account: renderAccount }[section] || renderDashboard)();
  }
  function loadMessages() {
    return api("/api/inbox").then(function (j) { messages = j.messages || []; }).catch(function () { messages = []; });
  }

  /* ---------- login / setup ---------- */
  function authScreen(needsSetup, configured) {
    var setup = needsSetup;
    root.innerHTML = '<div class="login-wrap"><div class="panel login-box">' +
      '<span class="eyebrow">Admin Panel</span><h1 style="font-size:2rem;margin:.5rem 0">' + (setup ? "Create your admin account" : "Welcome back") + "</h1>" +
      '<p class="sub">' + (setup
        ? "One-time setup. Enter the SETUP_TOKEN you set in Vercel Environment Variables, choose your username and a strong password. After this, setup disables itself — delete the token from Vercel."
        : "Sign in to edit your website, read messages and publish work.") + "</p>" +
      (!configured ? '<div class="form-error" style="display:block">Server not configured yet: set SESSION_SECRET and connect the Blob stores in Vercel, then redeploy. See the setup guide.</div>' : "") +
      '<div class="form-error" id="authError"></div>' +
      (setup ? f("Setup token", "au-token", "", "password") : "") +
      f("Username", "au-user", setup ? "mahfuj" : "") +
      f("Password", "au-pass", "", "password") +
      (setup ? f("Repeat password", "au-pass2", "", "password") : "") +
      '<button class="btn btn-primary" id="authBtn" type="button" style="width:100%;justify-content:center">' + (setup ? "Create Account & Sign In" : "Sign In") + "</button>" +
      '<p class="privacy"><a href="index.html">← Back to website</a></p></div></div>';
    function submit() {
      var err = document.getElementById("authError");
      var user = val("au-user"), pass = val("au-pass");
      if (setup && pass !== val("au-pass2")) { err.textContent = "Passwords do not match."; err.style.display = "block"; return; }
      var btn = document.getElementById("authBtn");
      btn.disabled = true; btn.textContent = "Please wait…";
      var req = setup
        ? api("/api/auth/setup", { method: "POST", body: { setupToken: val("au-token"), username: user, password: pass } })
        : api("/api/auth/login", { method: "POST", body: { username: user, password: pass } });
      req.then(function () { boot(); }).catch(function (e) {
        err.textContent = e.message; err.style.display = "block";
        btn.disabled = false; btn.textContent = setup ? "Create Account & Sign In" : "Sign In";
      });
    }
    document.getElementById("authBtn").addEventListener("click", submit);
    root.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    });
  }

  function boot() {
    api("/api/auth/status").then(function (st) {
      if (!st.loggedIn) { authScreen(st.needsSetup, st.configured); return; }
      username = st.username || "";
      return api("/api/admin/content").then(function (j) {
        content = mergeDefaults(j.content);
        templates = j.promptTemplates || {};
        return loadMessages().then(loadSocial);
      }).then(render);
    }).catch(function (e) {
      root.innerHTML = '<div class="login-wrap"><div class="panel login-box"><h1 style="font-size:1.8rem">Admin unavailable</h1>' +
        '<p class="sub">' + esc(e.message) + "</p><p class=\"hint\">If you just deployed, finish the Vercel setup (Blob stores + SESSION_SECRET + SETUP_TOKEN) from the setup guide, then reload. " +
        'Locally, run <b>npm run dev</b> so the API is available.</p></div></div>';
    });
  }
  boot();
})();
