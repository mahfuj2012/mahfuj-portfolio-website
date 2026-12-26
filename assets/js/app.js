/* Boot + interactions. Loads saved content from the server (if any),
   re-renders only when its version differs from the baked-in defaults,
   then wires every interaction. Safe to run on a plain static host:
   if /api/content is unreachable the default content simply stays. */
(function () {
  "use strict";
  var page = document.body.getAttribute("data-page") || "home";
  var content = window.DEFAULT_CONTENT;
  var app = document.getElementById("app");

  // Visitor colour mode: light by default, dark only if the visitor chose it.
  // Admin accent colours still drive the gradient in both modes; the mode
  // itself owns background/text so an old saved dark theme cannot force dark.
  try {
    document.documentElement.setAttribute("data-theme",
      localStorage.getItem("portfolio-theme") === "dark" ? "dark" : "light");
  } catch (e) { document.documentElement.setAttribute("data-theme", "light"); }
  function applyTheme(c) {
    var t = c.theme || {}, r = document.documentElement.style;
    if (t.accent1) r.setProperty("--accent1", t.accent1);
    if (t.accent2) r.setProperty("--accent2", t.accent2);
    if (c.settings && c.settings.siteTitle && page === "home") document.title = c.settings.siteTitle;
    if (c.settings && c.settings.favicon) {
      var link = document.querySelector('link[rel="icon"]') || document.createElement("link");
      link.rel = "icon"; link.href = c.settings.favicon; document.head.appendChild(link);
    }
  }
  function render() {
    if (!app) return; // admin page: only helpers (compressImage) are needed
    applyTheme(content);
    app.innerHTML = window.SiteRender.renderPage(content, page);
    wire();
  }
  function mergeDefaults(saved) {
    // Shallow-merge per top-level section so older saves never break new fields.
    var out = JSON.parse(JSON.stringify(window.DEFAULT_CONTENT));
    Object.keys(saved || {}).forEach(function (k) {
      if (Array.isArray(saved[k])) out[k] = saved[k];
      else if (saved[k] && typeof saved[k] === "object") out[k] = Object.assign({}, out[k], saved[k]);
      else if (saved[k] !== undefined) out[k] = saved[k];
    });
    if (saved.contact && saved.contact.socials) out.contact.socials = Object.assign({}, window.DEFAULT_CONTENT.contact.socials, saved.contact.socials);
      Object.keys(window.DEFAULT_CONTENT.contact.socials).forEach(function (k) { if (!out.contact.socials[k]) out.contact.socials[k] = window.DEFAULT_CONTENT.contact.socials[k]; });
    // Mahfuj Visuals Page replaced the personal profile link (2026-12-24).
    if (out.contact.socials.facebook && out.contact.socials.facebook.indexOf("mahfujahmed1220") > -1) out.contact.socials.facebook = window.DEFAULT_CONTENT.contact.socials.facebook;
    // Upgrade path: older saved content gains new default fields (service
    // visuals/packages, live-website work items) without losing admin edits.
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

  /* ---------- interactions (re-queried after every render) ---------- */
  function wire() {
    var themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      var syncThemeBtn = function () {
        var dark = document.documentElement.getAttribute("data-theme") === "dark";
        themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
        themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
        themeBtn.title = dark ? "Light mode" : "Dark mode";
      };
      syncThemeBtn();
      themeBtn.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("portfolio-theme", next); } catch (e) {}
        syncThemeBtn();
      });
    }
    var burger = document.getElementById("burger"), nav = document.getElementById("navLinks");
    if (burger && nav) burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // reveal on scroll
    var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 }) : null;
    document.querySelectorAll(".reveal").forEach(function (el) {
      if (io) io.observe(el); else el.classList.add("in");
    });

    // spotlight cards
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
      });
    });

    // magnetic buttons
    if (window.matchMedia("(hover:hover)").matches) {
      document.querySelectorAll(".magnetic").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          btn.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.14) + "px," + ((e.clientY - r.top - r.height / 2) * 0.22) + "px)";
        });
        btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
      });
      // portrait tilt
      document.querySelectorAll("[data-tilt]").forEach(function (el) {
        var wrap = el.closest(".portrait-wrap") || el.parentElement;
        wrap.addEventListener("pointermove", function (e) {
          var r = wrap.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = "perspective(900px) rotateY(" + (x * 9) + "deg) rotateX(" + (-y * 9) + "deg)";
        });
        wrap.addEventListener("pointerleave", function () { el.style.transform = ""; });
      });
    }

    // hero animation: cursor glow + layered parallax (desktop pointer only)
    var hero = document.querySelector("[data-hero]");
    if (hero && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty("--px", x.toFixed(3));
        hero.style.setProperty("--py", y.toFixed(3));
        hero.style.setProperty("--gx", (e.clientX - r.left) + "px");
        hero.style.setProperty("--gy", (e.clientY - r.top) + "px");
      });
      hero.addEventListener("pointerleave", function () {
        hero.style.setProperty("--px", "0");
        hero.style.setProperty("--py", "0");
      });
    }

    // rotating specialities
    var rot = document.querySelector("[data-rotator]");
    if (rot) {
      var words = [];
      try { words = JSON.parse(rot.getAttribute("data-rotator")); } catch (e) { words = []; }
      var wordEl = rot.querySelector(".word"), idx = 0;
      if (words.length > 1 && wordEl) setInterval(function () {
        wordEl.classList.add("out");
        setTimeout(function () {
          idx = (idx + 1) % words.length;
          wordEl.textContent = words[idx];
          wordEl.classList.remove("out");
        }, 360);
      }, 2600);
    }

    // count-up stats
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var raw = el.getAttribute("data-count");
      var num = parseFloat(String(raw).replace(/[^0-9.]/g, ""));
      if (isNaN(num)) return;
      var suffix = String(raw).replace(/[0-9.]/g, "");
      var started = false;
      var cio = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting || started) return;
        started = true; cio.disconnect();
        var t0 = performance.now(), dur = 1300;
        (function tick(t) {
          var p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(num * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      }, { threshold: 0.4 });
      cio.observe(el);
    });

    // service filters
    var filters = document.querySelector("[data-filters]");
    if (filters) filters.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-f]"); if (!btn) return;
      filters.querySelectorAll("button").forEach(function (b) { b.classList.toggle("active", b === btn); });
      var f = btn.getAttribute("data-f");
      document.querySelectorAll(".card[data-filter]").forEach(function (card) {
        card.classList.toggle("dim", f !== "all" && card.getAttribute("data-filter") !== f);
      });
    });

    // before/after sliders
    document.querySelectorAll("[data-ba]").forEach(function (ba) {
      function setPos(clientX) {
        var r = ba.getBoundingClientRect();
        var p = Math.max(2, Math.min(98, (clientX - r.left) / r.width * 100));
        ba.style.setProperty("--pos", p + "%");
      }
      var down = false;
      ba.addEventListener("pointerdown", function (e) { down = true; ba.setPointerCapture(e.pointerId); setPos(e.clientX); });
      ba.addEventListener("pointermove", function (e) { if (down) setPos(e.clientX); });
      ba.addEventListener("pointerup", function () { down = false; });
    });

    // before/after card videos: autoplay when scrolled into view, pause when out
    if ("IntersectionObserver" in window) {
      var vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { e.target.play().catch(function () {}); }
          else { e.target.pause(); }
        });
      }, { threshold: 0.35 });
      document.querySelectorAll(".card-auto-video").forEach(function (v) { vio.observe(v); });
    }

    // hover video previews
    document.querySelectorAll(".video-ph video").forEach(function (v) {
      var host = v.closest(".card") || v.parentElement;
      host.addEventListener("pointerenter", function () { v.play().catch(function () {}); });
      host.addEventListener("pointerleave", function () { v.pause(); });
    });

    wireViewer();
    wireSocial();
    wireTestimonials();
    wireSlider();
    wireContact();
  }

  /* ---------- work viewer ---------- */
  var viewerState = { list: [], idx: 0, lastFocus: null };
  function wireViewer() {
    var viewer = document.getElementById("viewer");
    if (!viewer) return;
    var pub = window.SiteRender.publishedWork(content);
    viewerState.list = pub;
    document.querySelectorAll("[data-work]").forEach(function (card) {
      card.addEventListener("click", function () { openViewer(Number(card.getAttribute("data-work")), card); });
    });
    document.getElementById("vClose").addEventListener("click", closeViewer);
    document.getElementById("vPrev").addEventListener("click", function () { stepViewer(-1); });
    document.getElementById("vNext").addEventListener("click", function () { stepViewer(1); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) closeViewer(); });
    document.addEventListener("keydown", function (e) {
      if (!viewer.classList.contains("open")) return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") stepViewer(-1);
      if (e.key === "ArrowRight") stepViewer(1);
      if (e.key === "Tab") { // simple focus trap
        var focusables = viewer.querySelectorAll("button, [href], video[controls], input, textarea");
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function openViewer(idx, fromEl) {
    var viewer = document.getElementById("viewer");
    viewerState.idx = idx; viewerState.lastFocus = fromEl || document.activeElement;
    showViewerItem();
    viewer.classList.add("open");
    document.body.classList.add("locked");
    document.getElementById("vClose").focus();
  }
  function showViewerItem() {
    var w = viewerState.list[viewerState.idx];
    if (!w) return;
    var media = document.getElementById("vMedia");
    if (w.video && /\.mp4($|\?)/i.test(w.video) && w.beforeImage) {
      // Before image beside the After video, autoplaying.
      media.innerHTML = '<div class="viewer-ba-video">' +
        '<figure><img src="' + window.SiteRender.esc(w.beforeImage) + '" alt="' + window.SiteRender.esc(w.title) + ' — before"><figcaption>BEFORE</figcaption></figure>' +
        '<span class="vbv-arrow">→</span>' +
        '<figure><video controls autoplay muted loop playsinline poster="' + window.SiteRender.esc(w.image) + '" src="' + window.SiteRender.esc(w.video) + '"></video><figcaption class="vbv-after">AFTER ▶</figcaption></figure>' +
        '</div>';
    } else if (w.video && /\.mp4($|\?)/i.test(w.video)) {
      media.innerHTML = '<video controls autoplay muted loop playsinline src="' + window.SiteRender.esc(w.video) + '"></video>';
    } else if (w.boardImage) {
      // Before/After artboard presentation: original product -> final ad, same size.
      media.innerHTML = '<img class="main" src="' + window.SiteRender.esc(w.boardImage) + '" alt="' + window.SiteRender.esc(w.title) + ' — Before and After">';
    } else if (w.beforeImage) {
      media.innerHTML = window.SiteRender.baSlider(w.beforeImage, w.image, w.title);
      var ba = media.querySelector("[data-ba]");
      if (ba) {
        var down = false;
        function setPos(x) { var r = ba.getBoundingClientRect(); ba.style.setProperty("--pos", Math.max(2, Math.min(98, (x - r.left) / r.width * 100)) + "%"); }
        ba.addEventListener("pointerdown", function (e) { down = true; ba.setPointerCapture(e.pointerId); setPos(e.clientX); });
        ba.addEventListener("pointermove", function (e) { if (down) setPos(e.clientX); });
        ba.addEventListener("pointerup", function () { down = false; });
      }
    } else if (w.video) {
      media.innerHTML = '<div style="padding:2rem;text-align:center"><a class="btn btn-primary" target="_blank" rel="noopener" href="' + window.SiteRender.esc(w.video) + '">▶ Watch Video</a><img class="main" style="margin-top:1.2rem" src="' + window.SiteRender.esc(w.image) + '" alt="' + window.SiteRender.esc(w.title) + '"></div>';
    } else {
      media.innerHTML = '<img class="main" src="' + window.SiteRender.esc(w.image) + '" alt="' + window.SiteRender.esc(w.title) + '">';
    }
    if (w.gallery && w.gallery.length > 1) {
      var gal = '<div class="viewer-gallery"><h4>More ads of this product — scroll down ↓</h4>';
      w.gallery.slice(1).forEach(function (g, gi) {
        gal += '<figure><figcaption>Ad ' + (gi + 2) + ' of ' + w.gallery.length + (g.title ? ' — ' + window.SiteRender.esc(g.title) : '') + '</figcaption>';
        if (g.type === "video") {
          gal += '<video controls muted loop playsinline preload="metadata"' + (g.poster ? ' poster="' + window.SiteRender.esc(g.poster) + '"' : '') + ' src="' + window.SiteRender.esc(g.src) + '"></video>';
        } else {
          gal += '<img src="' + window.SiteRender.esc(g.src) + '" alt="' + window.SiteRender.esc(g.title || w.title) + '" loading="lazy">';
        }
        gal += '</figure>';
      });
      gal += '</div>';
      media.innerHTML += gal;
    }
    document.getElementById("vTitle").textContent = w.title;
    document.getElementById("vDesc").textContent = w.description;
    var linkBox = document.getElementById("vLink");
    if (linkBox) {
      linkBox.innerHTML = w.link
        ? '<a class="btn btn-primary btn-sm" href="' + window.SiteRender.esc(w.link) + '" target="_blank" rel="noopener">' + window.SiteRender.esc(w.linkLabel || "Visit Live Website ↗") + '</a>' +
          ' <a class="btn btn-ghost btn-sm" href="contact.html?service=' + (w.serviceTag === "UI/UX Design" ? "ui-ux-design" : "ai-full-stack-website") + '">' + window.SiteRender.esc(w.ctaLabel || "I Want a Website Like This") + '</a>'
        : "";
    }
    renderViewerComments(w);
  }

  /* ---------- public reviews & comments ---------- */
  var socialData = null;
  function escHtml(v) { return window.SiteRender.esc(v); }
  function starsHtml(n) { return '<span class="stars">' + window.SiteRender.stars(n) + "</span>"; }
  function timeAgo(iso) {
    var t = new Date(iso).getTime();
    if (!t) return "";
    var mins = Math.max(1, Math.round((Date.now() - t) / 60000));
    if (mins < 60) return mins + " min ago";
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
    var days = Math.round(hrs / 24);
    if (days < 30) return days + (days === 1 ? " day ago" : " days ago");
    return new Date(iso).toLocaleDateString();
  }
  function fetchSocial() {
    return fetch("/api/social", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.ok) { socialData = j; paintSocial(); } return j; })
      .catch(function () { return null; });
  }
  function paintSocial() {
    if (!socialData) return;
    document.querySelectorAll("[data-comment-count]").forEach(function (el) {
      var n = (socialData.commentCounts || {})[el.getAttribute("data-comment-count")] || 0;
      el.textContent = "💬 " + (n ? n + (n === 1 ? " comment" : " comments") : "Comment");
    });
    paintReviews();
    var viewer = document.getElementById("viewer");
    if (viewer && viewer.classList.contains("open")) {
      var w = viewerState.list[viewerState.idx];
      if (w) renderViewerComments(w, true);
    }
  }
  function paintReviews() {
    var box = document.getElementById("publicReviews");
    var summary = document.getElementById("reviewSummary");
    if (!box && !summary) return;
    var reviews = socialData.reviews || [], sum = socialData.summary || { count: 0, average: 0, distribution: {} };
    if (summary) {
      if (!sum.count) {
        summary.innerHTML = '<div class="big-rating">—</div><p class="sub">No public reviews yet.<br>Be the first to rate my work.</p>';
      } else {
        var bars = [5, 4, 3, 2, 1].map(function (n) {
          var c = (sum.distribution || {})[n] || 0;
          var pct = sum.count ? Math.round(c / sum.count * 100) : 0;
          return '<div class="dist-row"><span>' + n + ' ★</span><span class="dist-bar"><i style="width:' + pct + '%"></i></span><span>' + c + "</span></div>";
        }).join("");
        summary.innerHTML = '<div class="big-rating">' + sum.average.toFixed(1) + '</div>' + starsHtml(Math.round(sum.average)) +
          '<p class="sub" style="margin:.5rem 0 1.1rem">Based on <b>' + sum.count + "</b> public review" + (sum.count === 1 ? "" : "s") + "</p>" + bars;
      }
    }
    if (box) {
      box.innerHTML = reviews.length ? '<div class="review-grid">' + reviews.map(function (r) {
        return '<article class="card public-review">' + starsHtml(r.rating) +
          "<blockquote>“" + escHtml(r.text) + "”</blockquote>" +
          '<div class="person">' + window.SiteRender.avatar({ name: r.name }) +
          "<div><b>" + escHtml(r.name) + "</b><small>" + escHtml(r.serviceTag || "General feedback") + " · " + escHtml(timeAgo(r.at)) + "</small></div></div></article>";
      }).join("") + "</div>"
        : '<p class="sub" style="text-align:center">No reviews yet — yours will appear here the moment you publish it.</p>';
    }
  }
  function renderViewerComments(w, keepForm) {
    var box = document.getElementById("vSocial");
    if (!box) return;
    var comments = socialData ? (socialData.comments || []).filter(function (c) { return c.workId === w.id; }) : [];
    var savedName = "";
    try { savedName = localStorage.getItem("portfolio-commenter") || ""; } catch (e) {}
    var listHtml = comments.length
      ? comments.map(function (c) {
          return '<div class="comment">' + window.SiteRender.avatar({ name: c.name }) +
            '<div><b>' + escHtml(c.name) + '</b> <small>' + escHtml(timeAgo(c.at)) + "</small><p>" + escHtml(c.text) + "</p></div></div>";
        }).join("")
      : '<p class="sub">No comments yet — tell me what you think of this design.</p>';
    if (keepForm && box.querySelector("#commentForm")) {
      var list = box.querySelector(".comment-list");
      if (list) list.innerHTML = listHtml;
      var head = box.querySelector(".comments-head");
      if (head) head.textContent = "💬 Comments (" + comments.length + ")";
      return;
    }
    box.innerHTML = '<h4 class="comments-head">💬 Comments (' + comments.length + ')</h4><div class="comment-list">' + listHtml + "</div>" +
      '<form id="commentForm" class="comment-form" novalidate>' +
      '<input id="cm-name" placeholder="Your name" autocomplete="name" value="' + escHtml(savedName) + '">' +
      '<textarea id="cm-text" placeholder="Write a comment about this design…" rows="2"></textarea>' +
      '<div class="honeypot" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="form-error" id="commentError"></div>' +
      '<button class="btn btn-primary btn-sm" type="submit" id="commentBtn">Post Comment</button></form>';
    var form = box.querySelector("#commentForm");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = box.querySelector("#cm-name").value.trim();
      var text = box.querySelector("#cm-text").value.trim();
      var err = box.querySelector("#commentError");
      var btn = box.querySelector("#commentBtn");
      function fail(msg) { err.textContent = msg; err.style.display = "block"; }
      if (name.length < 2) return fail("Please enter your name.");
      if (text.length < 2) return fail("Please write your comment.");
      err.style.display = "none"; btn.disabled = true; btn.textContent = "Posting…";
      fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workId: w.id, name: name, text: text, website: form.querySelector('[name="website"]').value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          btn.disabled = false; btn.textContent = "Post Comment";
          if (!res.ok || !res.j.ok) return fail(res.j.error || "Could not post — please try again.");
          try { localStorage.setItem("portfolio-commenter", name); } catch (e2) {}
          socialData = res.j;
          box.querySelector("#cm-text").value = "";
          if (res.j.status === "pending") fail("Thanks! Your comment is waiting for approval and will appear shortly.");
          paintSocial();
        })
        .catch(function () { btn.disabled = false; btn.textContent = "Post Comment"; fail("Network problem — please try again."); });
    });
  }
  function wireSocial() {
    fetchSocial();
    var form = document.getElementById("reviewForm");
    if (!form) return;
    var rating = 0;
    var starBtns = form.querySelectorAll("#starInput button");
    function paintStars() {
      starBtns.forEach(function (b) { b.classList.toggle("on", Number(b.getAttribute("data-star")) <= rating); });
    }
    starBtns.forEach(function (b) {
      b.addEventListener("click", function () { rating = Number(b.getAttribute("data-star")); paintStars(); });
      b.addEventListener("pointerenter", function () {
        var n = Number(b.getAttribute("data-star"));
        starBtns.forEach(function (x) { x.classList.toggle("on", Number(x.getAttribute("data-star")) <= n); });
      });
    });
    form.querySelector("#starInput").addEventListener("pointerleave", paintStars);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("rv-name").value.trim();
      var text = document.getElementById("rv-text").value.trim();
      var serviceTag = document.getElementById("rv-service").value;
      var err = document.getElementById("reviewError");
      var btn = document.getElementById("reviewBtn");
      function fail(msg) { err.textContent = msg; err.style.display = "block"; err.scrollIntoView({ behavior: "smooth", block: "center" }); }
      if (!rating) return fail("Please tap the stars to choose your rating.");
      if (name.length < 2) return fail("Please enter your name.");
      if (text.length < 5) return fail("Please write a little more in your review.");
      err.style.display = "none"; btn.disabled = true; btn.textContent = "Publishing…";
      fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name, rating: rating, text: text, serviceTag: serviceTag, website: form.querySelector('[name="website"]').value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          btn.disabled = false; btn.textContent = "Publish Review";
          if (!res.ok || !res.j.ok) return fail(res.j.error || "Could not publish — please try again.");
          socialData = res.j;
          form.reset(); rating = 0; paintStars();
          paintSocial();
          var box = document.getElementById("publicReviews");
          if (res.j.status === "pending") fail("Thank you! Your review is waiting for approval and will appear here shortly.");
          else if (box) box.scrollIntoView({ behavior: "smooth", block: "start" });
        })
        .catch(function () { btn.disabled = false; btn.textContent = "Publish Review"; fail("Network problem — please try again."); });
    });
  }
  function stepViewer(d) {
    var n = viewerState.list.length; if (!n) return;
    viewerState.idx = (viewerState.idx + d + n) % n;
    showViewerItem();
  }
  function closeViewer() {
    var viewer = document.getElementById("viewer");
    viewer.classList.remove("open");
    document.body.classList.remove("locked");
    document.getElementById("vMedia").innerHTML = "";
    if (viewerState.lastFocus && viewerState.lastFocus.focus) viewerState.lastFocus.focus();
  }

  /* ---------- testimonials ---------- */
  function wireTestimonials() {
    var panel = document.getElementById("featuredReview");
    if (!panel) return;
    var testi = content.testimonials.filter(function (t) { return t.published; });
    document.querySelectorAll("[data-review]").forEach(function (card) {
      card.addEventListener("click", function () {
        var t = testi[Number(card.getAttribute("data-review"))];
        if (!t) return;
        panel.style.opacity = "0";
        setTimeout(function () {
          panel.querySelector('[data-fr="tag"]').textContent = t.serviceTag || "";
          panel.querySelector('[data-fr="text"]').textContent = t.text;
          panel.querySelector('[data-fr="stars"]').textContent = window.SiteRender.stars(t.stars);
          panel.querySelector('[data-fr="person"]').innerHTML = window.SiteRender.personLine(t);
          panel.style.opacity = "1";
        }, 220);
        panel.style.transition = "opacity .22s";
        document.querySelectorAll("[data-review]").forEach(function (c) { c.classList.toggle("active", c === card); });
        panel.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }
  function wireSlider() {
    var slider = document.querySelector("[data-slider]");
    if (!slider) return;
    var slides = slider.querySelectorAll(".slide"), dots = slider.querySelectorAll("[data-slide]"), cur = 0, timer;
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.classList.toggle("on", j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle("on", j === cur); });
    }
    function auto() { clearInterval(timer); if (slides.length > 1) timer = setInterval(function () { go(cur + 1); }, 5200); }
    dots.forEach(function (d) { d.addEventListener("click", function () { go(Number(d.getAttribute("data-slide"))); auto(); }); });
    auto();
  }

  /* ---------- contact form ---------- */
  function compressImage(file, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", quality || 0.85));
      };
      img.onerror = reject;
      img.src = url;
    });
  }
  window.compressImage = compressImage;

  function wireContact() {
    var form = document.getElementById("contactForm");
    if (!form) return;
    var params = new URLSearchParams(location.search);
    var svc = params.get("service");
    var select = document.getElementById("cf-service");
    if (svc && select && select.querySelector('option[value="' + svc + '"]')) select.value = svc;
    var pkg = params.get("package");
    if (pkg) {
      var msgEl = document.getElementById("cf-message");
      if (msgEl && !msgEl.value) msgEl.value = "Hi Mahfuj, I want to order the " + pkg + " package. Here is what I need: ";
    }

    var photoData = "";
    var drop = document.getElementById("photoDrop"), input = document.getElementById("photoInput");
    function handleFile(file) {
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { drop.innerHTML = "⚠️ Please choose a JPG, PNG or WebP image."; return; }
      compressImage(file, 1600, 0.85).then(function (dataUrl) {
        photoData = dataUrl;
        drop.innerHTML = '<img src="' + dataUrl + '" alt="Your product photo"><br>✓ Photo attached — click to change';
      }).catch(function () { drop.innerHTML = "⚠️ That image could not be read. Try another one."; });
    }
    drop.addEventListener("click", function () { input.click(); });
    drop.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    input.addEventListener("change", function () { handleFile(input.files[0]); });
    ["dragover", "dragenter"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { handleFile(e.dataTransfer.files[0]); });

    var validators = {
      "cf-name": function (v) { return v.trim().length >= 2; },
      "cf-email": function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
      "cf-service": function (v) { return !!v; },
      "cf-message": function (v) { return v.trim().length >= 10; }
    };
    Object.keys(validators).forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener("blur", function () {
        el.closest(".field").classList.toggle("bad", !validators[id](el.value));
      });
      el.addEventListener("input", function () { el.closest(".field").classList.remove("bad"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(validators).forEach(function (id) {
        var el = document.getElementById(id);
        var bad = !validators[id](el.value);
        el.closest(".field").classList.toggle("bad", bad);
        if (bad && !firstBad) firstBad = el;
      });
      if (firstBad) { firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); firstBad.focus(); return; }
      var btn = document.getElementById("sendBtn"), errBox = document.getElementById("formError");
      btn.disabled = true; btn.textContent = "Sending…"; errBox.style.display = "none";
      var payload = {
        name: document.getElementById("cf-name").value.trim(),
        email: document.getElementById("cf-email").value.trim(),
        phone: document.getElementById("cf-phone").value.trim(),
        service: select.value,
        message: document.getElementById("cf-message").value.trim(),
        photoLink: document.getElementById("cf-photo-link").value.trim(),
        photo: photoData,
        website: form.querySelector('[name="website"]').value
      };
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.j.ok) throw new Error(res.j.error || "send failed");
          document.getElementById("formPanel").innerHTML =
            '<div class="success"><div class="tick">✓</div><h2>Message Sent</h2>' +
            "<p>Thank you — your message is in my inbox. I will reply by email or WhatsApp as soon as I can. If it is urgent, message me on WhatsApp.</p>" +
            '<button class="btn btn-ghost" type="button" onclick="location.reload()">Write Another Message</button></div>';
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = "Send Message";
          errBox.textContent = "Something went wrong sending — please try again, or reach me on WhatsApp / email using the cards beside this form. Your message is still here, nothing was lost.";
          errBox.style.display = "block";
          errBox.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    });
  }

  /* ---------- custom cursor ---------- */
  (function cursor() {
    if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    var dot = document.createElement("div"); dot.className = "cursor-dot";
    var ring = document.createElement("div"); ring.className = "cursor-ring";
    document.body.appendChild(dot); document.body.appendChild(ring);
    var x = -100, y = -100, rx = -100, ry = -100;
    document.addEventListener("pointermove", function (e) { x = e.clientX; y = e.clientY; dot.style.left = x + "px"; dot.style.top = y + "px"; });
    (function loop() {
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16;
      ring.style.left = rx + "px"; ring.style.top = ry + "px";
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- boot ---------- */
  render();
  fetch("/api/content", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (saved) {
      if (saved && saved.content) {
        content = mergeDefaults(saved.content);
        render();
      }
    })
    .catch(function () { /* static hosting: defaults stay */ });
})();
