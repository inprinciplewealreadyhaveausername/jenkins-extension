/*
 * Jenkins: replace the view tab bar with a searchable dropdown.
 *
 * Install via Simple Theme Plugin (Manage Jenkins > Appearance):
 *   - "Extra JavaScript" -> URL of this file, or paste the contents inline.
 *
 * Only kicks in when the tab bar has more than THRESHOLD tabs, so pages with
 * a handful of views keep the normal tabs.
 */
(function () {
  "use strict";

  var THRESHOLD = 18;          // minimum number of views before switching to a dropdown
  var GROUP_SEPARATOR = "/";  // names like "release/26.30" get grouped by first segment

  function injectCss() {
    if (document.getElementById("view-dropdown-style")) return;
    var s = document.createElement("style");
    s.id = "view-dropdown-style";
    s.textContent = [
      ".vd-wrap{display:flex;align-items:center;gap:.5rem;margin:0 0 .75rem}",
      ".vd-btn{display:inline-flex;align-items:center;gap:.5rem;max-width:min(100%,48rem);",
      "  padding:.4rem .7rem;border:1px solid var(--input-border,var(--card-border-color,#8888));",
      "  border-radius:var(--form-input-border-radius,6px);",
      "  background:var(--card-background,var(--background,#fff));",
      "  color:var(--text-color,inherit);font:inherit;cursor:pointer}",
      ".vd-btn:hover{border-color:var(--input-border-hover,var(--link-color,#666))}",
      ".vd-btn-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}",
      ".vd-btn-caret{flex:0 0 auto;opacity:.7}",
      ".vd-panel{position:absolute;z-index:1000;min-width:22rem;max-width:min(90vw,52rem);",
      "  background:var(--card-background,var(--background,#fff));color:var(--text-color,inherit);",
      "  border:1px solid var(--card-border-color,#8886);border-radius:8px;",
      "  box-shadow:0 8px 24px rgba(0,0,0,.25);padding:.5rem;display:none}",
      ".vd-panel[data-open]{display:block}",
      ".vd-search{width:100%;box-sizing:border-box;padding:.4rem .6rem;margin-bottom:.4rem;",
      "  border:1px solid var(--input-border,#8888);border-radius:6px;",
      "  background:transparent;color:inherit;font:inherit}",
      ".vd-list{max-height:60vh;overflow-y:auto;margin:0;padding:0;list-style:none}",
      ".vd-group{padding:.35rem .6rem .15rem;font-size:.75rem;text-transform:uppercase;",
      "  letter-spacing:.04em;opacity:.6}",
      ".vd-item{display:block;padding:.35rem .6rem;border-radius:5px;text-decoration:none;",
      "  color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".vd-item:hover,.vd-item.vd-cursor{background:var(--item-background--hover,rgba(127,127,127,.18));",
      "  text-decoration:none;color:inherit}",
      ".vd-item[aria-current]{font-weight:700}",
      ".vd-empty{padding:.5rem .6rem;opacity:.6}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function collectViews(tabBar) {
    var out = [];
    tabBar.querySelectorAll(".tab > a").forEach(function (a) {
      if (a.classList.contains("addTab")) return;
      var tab = a.closest(".tab");
      out.push({
        name: (a.textContent || "").trim(),
        href: a.getAttribute("href"),
        active: !!tab && tab.classList.contains("active")
      });
    });
    return out;
  }

  function buildDropdown(views, addTab) {
    var active = views.filter(function (v) { return v.active; })[0];

    var wrap = document.createElement("div");
    wrap.className = "vd-wrap";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vd-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    var label = document.createElement("span");
    label.className = "vd-btn-label";
    label.textContent = (active ? active.name : "Select a view") +
      "  (" + views.length + ")";
    var caret = document.createElement("span");
    caret.className = "vd-btn-caret";
    caret.setAttribute("aria-hidden", "true");
    caret.textContent = "▾";
    btn.appendChild(label);
    btn.appendChild(caret);
    wrap.appendChild(btn);

    if (addTab) wrap.appendChild(addTab); // keep the "New View" + button

    var panel = document.createElement("div");
    panel.className = "vd-panel";
    var search = document.createElement("input");
    search.className = "vd-search";
    search.type = "search";
    search.placeholder = "Filter views...";
    search.setAttribute("aria-label", "Filter views");
    var list = document.createElement("ul");
    list.className = "vd-list";
    list.setAttribute("role", "listbox");
    panel.appendChild(search);
    panel.appendChild(list);
    document.body.appendChild(panel);

    function render(query) {
      var terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var matches = views.filter(function (v) {
        var n = v.name.toLowerCase();
        return terms.every(function (t) { return n.indexOf(t) !== -1; });
      });

      list.textContent = "";
      if (!matches.length) {
        var empty = document.createElement("li");
        empty.className = "vd-empty";
        empty.textContent = "No matching views";
        list.appendChild(empty);
        return;
      }

      var lastGroup = null;
      matches.forEach(function (v) {
        var idx = v.name.indexOf(GROUP_SEPARATOR);
        var group = idx > 0 ? v.name.slice(0, idx) : "—";
        if (group !== lastGroup) {
          var g = document.createElement("li");
          g.className = "vd-group";
          g.setAttribute("role", "presentation");
          g.textContent = group;
          list.appendChild(g);
          lastGroup = group;
        }
        var li = document.createElement("li");
        li.setAttribute("role", "presentation");
        var a = document.createElement("a");
        a.className = "vd-item";
        a.href = v.href;
        a.textContent = v.name;
        a.title = v.name;
        a.setAttribute("role", "option");
        if (v.active) a.setAttribute("aria-current", "page");
        li.appendChild(a);
        list.appendChild(li);
      });
    }

    function position() {
      var r = btn.getBoundingClientRect();
      panel.style.top = window.scrollY + r.bottom + 4 + "px";
      panel.style.left = window.scrollX + r.left + "px";
    }

    function isOpen() { return panel.hasAttribute("data-open"); }

    function open() {
      render(search.value);
      panel.setAttribute("data-open", "");
      position();
      btn.setAttribute("aria-expanded", "true");
      search.focus();
      search.select();
    }

    function close() {
      panel.removeAttribute("data-open");
      btn.setAttribute("aria-expanded", "false");
    }

    function moveCursor(delta) {
      var items = Array.prototype.slice.call(list.querySelectorAll(".vd-item"));
      if (!items.length) return;
      var cur = items.indexOf(list.querySelector(".vd-cursor"));
      var next = cur < 0
        ? (delta > 0 ? 0 : items.length - 1)
        : (cur + delta + items.length) % items.length;
      items.forEach(function (i) { i.classList.remove("vd-cursor"); });
      items[next].classList.add("vd-cursor");
      items[next].scrollIntoView({ block: "nearest" });
    }

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (isOpen()) { close(); } else { open(); }
    });
    search.addEventListener("input", function () { render(search.value); });
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        close();
        btn.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveCursor(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        moveCursor(-1);
      } else if (e.key === "Enter") {
        var target = list.querySelector(".vd-cursor") || list.querySelector(".vd-item");
        if (target) {
          e.preventDefault();
          window.location.href = target.href;
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (isOpen() && !panel.contains(e.target) && !btn.contains(e.target)) close();
    });
    window.addEventListener("resize", function () { if (isOpen()) position(); });
    window.addEventListener("scroll", function () { if (isOpen()) position(); }, true);

    return wrap;
  }

  function apply() {
    document.querySelectorAll(".tabBarFrame:not([data-view-dropdown])")
      .forEach(function (frame) {
        var tabBar = frame.querySelector(".tabBar");
        if (!tabBar) return;
        var views = collectViews(tabBar);
        if (views.length < THRESHOLD) return;
        frame.setAttribute("data-view-dropdown", "");
        injectCss();
        var addTab = tabBar.querySelector("a.addTab");
        frame.parentNode.insertBefore(buildDropdown(views, addTab), frame);
        frame.style.display = "none";
      });
  }

  function start() {
    apply();
    // The tab bar can be re-rendered by plugins such as categorized-view.
    new MutationObserver(apply).observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
