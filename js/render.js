(function () {
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "style") node.setAttribute("style", attrs[k]);
        else if (k === "class") node.className = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (k.indexOf("on") === 0 && typeof attrs[k] === "function") node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function hexToRgba(hex, alpha) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function dot(color, size) {
    size = size || 8;
    return el("span", {
      class: "dot",
      style: "width:" + size + "px;height:" + size + "px;background:" + color + ";"
    });
  }

  function renderHighlights(root) {
    var D = window.HB;
    var grid = el("div", { class: "hl-grid" });
    D.highlights.forEach(function (h) {
      grid.appendChild(el("div", { class: "hl-cell" }, [
        el("div", { class: "hl-value" }, [h.value]),
        el("div", { class: "hl-label" }, [h.label])
      ]));
    });
    root.appendChild(grid);
  }

  function renderIndex(chips) {
    var D = window.HB;
    var count = document.querySelector(".idx-count");
    // Projects with index: false skip the chip row, which only has room for one line.
    var listed = D.projects.filter(function (p) { return p.index !== false; });
    if (count) count.textContent = listed.length;
    listed.forEach(function (p) {
      var a = el("a", { href: "#project-" + p.id, class: "chip" }, [
        dot(p.accent, 7),
        el("span", null, [p.chip || p.name])
      ]);
      chips.appendChild(a);
    });
  }

  function phoneMock(p) {
    return el("div", {
      class: "phone-mock",
      style: "background:linear-gradient(165deg," + p.accent + "," + hexToRgba(p.accent, 0.4) + ");"
    }, [
      el("div", { class: "phone-mock__inner" }, [
        el("div", { class: "phone-mock__icon", style: "background:" + p.accent + ";" }, [p.name.charAt(0)]),
        el("div", { class: "phone-mock__name" }, [p.name]),
        el("div", { class: "phone-mock__chips" }, p.stack.slice(0, 3).map(function (s) {
          return el("span", { class: "phone-mock__chip" }, [s]);
        }))
      ])
    ]);
  }

  function featuredRow(p, reverse, first) {
    var info = el("div", { class: "fr-info" }, [
      el("div", { class: "fr-meta" }, [dot(p.accent), el("span", null, [p.company + " · " + p.year])]),
      el("h3", { class: "fr-name", id: "project-" + p.id }, [p.name]),
      el("p", { class: "fr-desc" }, [p.description]),
      p.kpis && p.kpis.length ? el("div", {
        class: "fr-kpis",
        style: "grid-template-columns:repeat(" + p.kpis.length + ",1fr);"
      }, p.kpis.map(function (k) {
        return el("div", null, [
          el("div", { class: "fr-kpi-v" }, [k.value]),
          el("div", { class: "fr-kpi-l" }, [k.label])
        ]);
      })) : null,
      el("div", { class: "fr-stack" }, p.stack.map(function (s) {
        return el("span", { class: "chip-tag" }, [s]);
      })),
      el("a", { class: "fr-link", href: p.link.url, target: "_blank", rel: "noopener", style: "color:" + p.accent + ";" }, [
        p.link.label + " ", el("span", null, ["→"])
      ])
    ]);

    var canvas = el("div", { class: "fr-canvas-wrap" }, [
      p.image
        ? el("div", { class: "fr-canvas fr-canvas--flat" }, [
            el("img", first
              // The first project is near the top of the page: load it straight away.
              ? { src: p.image, alt: p.name + " app screenshots", class: "fr-img-flat", fetchpriority: "high" }
              : { src: p.image, alt: p.name + " app screenshots", class: "fr-img-flat", loading: "lazy" })
          ])
        : el("div", {
            class: "fr-canvas",
            style: "background:linear-gradient(135deg," + hexToRgba(p.accent, 0.07) + "," + hexToRgba(p.accent, 0.15) + ");"
          }, [phoneMock(p)])
    ]);

    var row = el("article", { class: "fr-row" + (reverse ? " fr-row--rev" : "") }, [info, canvas]);
    return row;
  }

  function renderFeatured(root) {
    var D = window.HB;
    var featured = D.projects.slice(0, 5);
    featured.forEach(function (p, i) { root.appendChild(featuredRow(p, i % 2 === 1, i === 0)); });
  }

  function renderSide(root) {
    var D = window.HB;
    var secondary = D.projects.slice(5);
    secondary.forEach(function (p) {
      var body = el("div", { class: "side-card__body" }, [
        el("div", { class: "side-meta" }, [dot(p.accent), el("span", null, [p.company + " · " + p.year])]),
        el("div", { class: "side-name" }, [p.name]),
        el("div", { class: "side-desc" }, [p.tagline || p.description]),
        el("div", { class: "side-stack" }, p.stack.map(function (s) {
          return el("span", { class: "chip-tag" }, [s]);
        })),
        el("a", { class: "side-link", href: p.link.url, target: "_blank", rel: "noopener", style: "color:" + p.accent + ";" }, [
          p.link.label + " ", el("span", null, ["→"])
        ])
      ]);
      var children = [];
      if (p.video) {
        children.push(el("div", { class: "side-card__media" }, [sideVideo(p)]));
      } else if (p.image) {
        children.push(el("div", { class: "side-card__media" }, [
          el("img", { src: p.image, alt: p.name + " preview", loading: "lazy" })
        ]));
      }
      children.push(body);
      var cls = "side-card" + (p.image || p.video ? " side-card--with-image" : "");
      root.appendChild(el("article", { class: cls, id: "project-" + p.id }, children));
    });
  }

  // Muted demo loop that only plays while on screen. With reduced motion it stays on
  // the poster and shows controls, so nothing moves unless the visitor asks.
  function sideVideo(p, extraClass) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var video = el("video", {
      poster: p.poster || "",
      preload: "none",
      muted: "",
      playsinline: "",
      loop: "",
      "aria-label": p.name + " demo video",
      class: extraClass || ""
    }, [el("source", { src: p.video, type: "video/mp4" })]);
    video.muted = true; // the property, not just the attribute, is what allows autoplay
    if (reduce) {
      video.controls = true;
      return video;
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          var played = video.play();
          if (played && played.catch) played.catch(function () {});
        } else {
          video.pause();
        }
      }, { threshold: 0.35 }).observe(video);
    }
    return video;
  }

  // Latest posts from js/posts.js (synced from Hashnode by a GitHub Action),
  // with hand-written tag/excerpt from data.js winning when the URL matches.
  function recentPosts() {
    var D = window.HB;
    var curated = (D.blog && D.blog.posts) || [];
    var synced = window.HB_POSTS || curated;
    return synced.map(function (p) {
      var match = curated.filter(function (c) { return c.url === p.url; })[0];
      return match ? Object.assign({}, p, { tag: match.tag, excerpt: match.excerpt }) : p;
    });
  }

  function formatDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[parseInt(date.slice(5, 7), 10) - 1] + " " + date.slice(0, 4);
  }

  function renderWriting(root) {
    var D = window.HB;
    var posts = recentPosts();
    if (!posts.length) return;
    var post = posts[0];

    root.appendChild(el("div", { class: "writing__header" }, [
      el("div", { class: "section-label", style: "margin-bottom:0;" }, ["Writing"]),
      el("a", {
        class: "writing__all",
        href: D.blog.url,
        target: "_blank",
        rel: "noopener"
      }, ["All posts on Hashnode ", el("span", null, ["↗"])])
    ]));

    root.appendChild(el("a", {
      class: "writing__featured",
      href: post.url,
      target: "_blank",
      rel: "noopener"
    }, [
      el("div", { class: "writing__bar" }),
      el("div", { class: "writing__top" }, [
        el("span", { class: "writing__pill" }, ["Latest"]),
        el("span", { class: "writing__tag" }, [post.tag])
      ]),
      el("h3", { class: "writing__title" }, [post.title]),
      el("p", { class: "writing__excerpt" }, [post.excerpt]),
      el("div", { class: "writing__foot" }, [
        el("span", null, [formatDate(post.date)]),
        el("span", { class: "writing__dot" }),
        el("span", null, [post.readTime]),
        el("span", { class: "writing__read" }, ["Read →"])
      ])
    ]));
  }

  // Desktop-only side rail in the right gutter; CSS hides it when there isn't room.
  function renderRail(root) {
    var D = window.HB;
    var posts = recentPosts().slice(0, 5);
    if (!posts.length) return;

    root.appendChild(el("div", { class: "section-label rail__label" }, ["Recent writing"]));
    posts.forEach(function (p, i) {
      // Newest post gets a full cover + excerpt; the rest are compact rows with a thumbnail.
      var lead = i === 0;
      root.appendChild(el("a", { class: "rail__post" + (lead ? " rail__post--lead" : ""), href: p.url, target: "_blank", rel: "noopener" }, [
        p.cover ? el("img", { class: lead ? "rail__cover" : "rail__thumb", src: p.cover, alt: "", loading: "lazy" }) : null,
        el("div", { class: "rail__text" }, [
          el("div", { class: "rail__meta" }, [formatDate(p.date) + " · " + p.readTime]),
          el("div", { class: "rail__title" }, [p.title]),
          lead && p.excerpt ? el("div", { class: "rail__excerpt" }, [p.excerpt]) : null
        ])
      ]));
    });
    root.appendChild(el("a", { class: "writing__all rail__all", href: D.blog.url, target: "_blank", rel: "noopener" }, [
      "All posts ", el("span", null, ["↗"])
    ]));

    autoHideRail(root, ".writing-wrap");
  }

  // Fade a rail out while it would duplicate or cover the page:
  //  - while its in-page twin section is at least 80% on screen (for a section taller
  //    than the viewport, while it fills at least 80% of the viewport), and
  //  - only when the footer actually reaches the rail, not merely when it scrolls into view.
  // Measured on scroll and resize (one rAF per frame), so it follows window resizing too.
  function autoHideRail(root, twinSelector) {
    var twin = twinSelector && document.querySelector(twinSelector);
    var footer = document.querySelector(".footer");
    var queued = false;

    function update() {
      queued = false;
      var vh = window.innerHeight;
      var twinShown = false;
      if (twin) {
        var t = twin.getBoundingClientRect();
        var seen = Math.max(0, Math.min(t.bottom, vh) - Math.max(t.top, 0));
        var full = Math.min(t.height, vh);
        twinShown = full > 0 && seen / full >= 0.8;
      }
      // getBoundingClientRect is layout-only, so it works while the rail is faded out.
      var overFooter = footer ? footer.getBoundingClientRect().top < root.getBoundingClientRect().bottom + 24 : false;
      root.classList.toggle("rail--hidden", twinShown || overFooter);
    }
    function schedule() {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
  }

  // Left-gutter twin of the writing rail (wide desktops only; CSS hides it otherwise).
  // A project with a video leads with the demo; the rest are compact rows with a thumbnail.
  function renderSideRail(root) {
    var D = window.HB;
    var side = D.projects.slice(5);
    if (!side.length) return;
    var lead = side.filter(function (p) { return p.video; })[0];
    var rest = side.filter(function (p) { return p !== lead; });

    root.appendChild(el("div", { class: "section-label rail__label" }, ["Side projects"]));
    if (lead) {
      root.appendChild(el("div", { class: "rail__post rail__post--lead" }, [
        sideVideo(lead, "rail__cover"),
        el("a", { class: "rail__text", href: lead.link.url, target: "_blank", rel: "noopener" }, [
          el("div", { class: "rail__meta" }, [lead.company + " · " + lead.year]),
          el("div", { class: "rail__title" }, [lead.name]),
          lead.tagline ? el("div", { class: "rail__excerpt" }, [lead.tagline]) : null,
          el("div", { class: "rail__link", style: "color:" + lead.accent + ";" }, [lead.link.label + " →"])
        ])
      ]));
    }
    rest.forEach(function (p) {
      root.appendChild(el("a", { class: "rail__post", href: p.link.url, target: "_blank", rel: "noopener" }, [
        p.image ? el("img", { class: "rail__thumb", src: p.image, alt: "", loading: "lazy" }) : null,
        el("div", { class: "rail__text" }, [
          el("div", { class: "rail__meta" }, [p.company + " · " + p.year]),
          el("div", { class: "rail__title" }, [p.name])
        ])
      ]));
    });
    autoHideRail(root, ".side-wrap");
  }

  function renderExperience(root) {
    var D = window.HB;
    D.experience.forEach(function (e) {
      root.appendChild(el("div", { class: "exp-row" }, [
        el("div", { class: "exp-co" }, [e.co]),
        el("div", { class: "exp-role" }, [e.role]),
        el("div", { class: "exp-yr" }, [e.years])
      ]));
    });
  }

  function renderFooter(root) {
    var D = window.HB;
    var links = [
      { label: "Email", value: D.email, href: "mailto:" + D.email },
      { label: "GitHub", value: D.github, href: D.githubUrl },
      { label: "LinkedIn", value: D.linkedin, href: D.linkedinUrl },
      { label: "Location", value: D.location, href: null }
    ];
    var grid = root.querySelector(".footer-links");
    links.forEach(function (l) {
      var inner = l.href
        ? el("a", { href: l.href, target: "_blank", rel: "noopener", class: "footer-value" }, [l.value])
        : el("div", { class: "footer-value" }, [l.value]);
      grid.appendChild(el("div", { class: "footer-link" }, [
        el("div", { class: "footer-label" }, [l.label]),
        inner
      ]));
    });
    var year = new Date().getFullYear();
    root.querySelector(".footer-copy").textContent = "© " + D.name + ", " + year;
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderHighlights(document.querySelector("[data-render='highlights']"));
    renderIndex(document.querySelector("[data-render='index']"));
    renderFeatured(document.querySelector("[data-render='featured']"));
    renderSide(document.querySelector("[data-render='side']"));
    var writingRoot = document.querySelector("[data-render='writing']");
    if (writingRoot) renderWriting(writingRoot);
    var railRoot = document.querySelector("[data-render='rail']");
    if (railRoot) renderRail(railRoot);
    var sideRailRoot = document.querySelector("[data-render='side-rail']");
    if (sideRailRoot) renderSideRail(sideRailRoot);
    renderExperience(document.querySelector("[data-render='experience']"));
    renderFooter(document.querySelector("[data-render='footer']"));
  });
})();
