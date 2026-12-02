// @ts-check
/*
 * The behaviour of a layout: sidebar toggles, drawers, resizing, remembered state.
 *
 * Load it in the head, without defer. Each layout mounts itself from a script
 * right after its markup, so its sidebars and toggles are settled before the
 * first paint. Layouts added later (htmx, a modal's content) mount the same
 * way, and a MutationObserver catches any that arrive without running scripts.
 *
 * Whether a sidebar is beside the page or a drawer over it is decided by the
 * stylesheet, from the layout's own width (container queries). The script
 * reads that decision from the sidebar's --mvpl-mode and never makes it.
 */

/**
 * @typedef {"left" | "right"} Side
 *   The reading-start and reading-end side. Under dir="rtl" "left" is drawn at
 *   the right.
 *
 * @typedef {object} PresentSidebar
 * @property {true} present
 * @property {string} mode "docked" or "overlay" (a drawer), as the stylesheet decides.
 * @property {string | null} state "open" or "closed", the docked state.
 * @property {string | null} collapse What closing leaves: "none", "icons" or "hide".
 * @property {boolean} rail Whether the sidebar is closed to its icon rail.
 * @property {boolean} visible Whether the sidebar is showing, docked or as a drawer.
 *
 * @typedef {{ present: false }} AbsentSidebar
 * @typedef {PresentSidebar | AbsentSidebar} SidebarState
 * @typedef {{ left: SidebarState, right: SidebarState }} LayoutState
 * @typedef {CustomEvent<LayoutState>} LayoutChangeEvent The "mvpl:change" event.
 * @typedef {HTMLElement | string} LayoutRef A layout's element or its id.
 */
(function () {
  "use strict";
  var host = /** @type {Window & { MvpLayout?: typeof MvpLayout }} */ (window);
  if (host.MvpLayout) return;

  var ROOT = "[data-mvpl]";
  var FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
  /** @type {WeakMap<HTMLElement, ResizeObserver>} */
  var observers = new WeakMap();
  /** @type {WeakMap<HTMLElement, HTMLElement | null>} */
  var openers = new WeakMap();
  /** @type {HTMLElement[]} */
  var stack = [];
  /** @type {WeakMap<HTMLElement, string>} */
  var announced = new WeakMap();

  /**
   * @param {HTMLElement} root
   * @returns {HTMLElement | null}
   */
  function grid(root) {
    return root.querySelector(":scope > .mvpl-grid");
  }
  // A sidebar with an empty panel isn't there: it takes no space and has no toggles.
  var PRESENT = ".mvpl-sidebar:not(:has(> .mvpl-panel:empty))";
  /**
   * @param {HTMLElement} root
   * @returns {HTMLElement[]}
   */
  function sidebars(root) {
    var g = grid(root);
    return g ? Array.prototype.slice.call(g.querySelectorAll(":scope > " + PRESENT)) : [];
  }
  /**
   * @param {HTMLElement} root
   * @param {string | null} side
   * @returns {HTMLElement | null}
   */
  function sidebar(root, side) {
    var g = grid(root);
    return g ? g.querySelector(":scope > " + PRESENT + '[data-mvpl-side="' + side + '"]') : null;
  }
  /**
   * @param {HTMLElement} sb
   * @returns {HTMLElement}
   */
  function panel(sb) {
    return /** @type {HTMLElement} */ (sb.querySelector(":scope > .mvpl-panel"));
  }
  /**
   * @param {Element} el
   * @returns {HTMLElement | null}
   */
  function ownRoot(el) {
    var id = el.getAttribute("data-mvpl-layout");
    return id ? document.getElementById(id) : el.closest(ROOT);
  }
  /** @param {HTMLElement} sb */
  function mode(sb) {
    return getComputedStyle(sb).getPropertyValue("--mvpl-mode").trim() || "docked";
  }
  /** @param {HTMLElement | null} sb */
  function isVisible(sb) {
    if (!sb) return false;
    if (mode(sb) === "overlay") return sb.getAttribute("data-mvpl-overlay") === "open";
    return sb.getAttribute("data-mvpl-state") === "open" || sb.getAttribute("data-mvpl-collapse") === "none";
  }
  /** @param {HTMLElement | null} sb */
  function canToggle(sb) {
    return !!sb && !(mode(sb) === "docked" && sb.getAttribute("data-mvpl-collapse") === "none");
  }

  /**
   * @param {HTMLElement} root
   * @returns {LayoutState}
   */
  function state(root) {
    var out = /** @type {LayoutState} */ ({});
    /** @type {Side[]} */ (["left", "right"]).forEach(function (side) {
      var sb = sidebar(root, side);
      out[side] = sb
        ? {
            present: true,
            mode: mode(sb),
            state: sb.getAttribute("data-mvpl-state"),
            collapse: sb.getAttribute("data-mvpl-collapse"),
            rail: sb.hasAttribute("data-mvpl-rail"),
            visible: isVisible(sb),
          }
        : { present: false };
    });
    return out;
  }

  // Everything a toggle, or an element shown only in one state, needs to know
  // about its own layout, and nothing about a layout nested inside it.
  /** @param {HTMLElement} root */
  function controls(root) {
    return Array.prototype.slice
      .call(document.querySelectorAll("[data-mvpl-toggle], [data-mvpl-when]"))
      .filter(function (el) {
        return ownRoot(el) === root;
      });
  }

  /** @param {HTMLElement} root */
  function measure(root) {
    var g = grid(root);
    if (!g) return;
    /** @type {HTMLElement | null} */
    var header = g.querySelector(":scope > .mvpl-header");
    /** @type {HTMLElement | null} */
    var footer = g.querySelector(":scope > .mvpl-footer");
    root.style.setProperty("--mvpl-header-h", (header ? header.offsetHeight : 0) + "px");
    root.style.setProperty("--mvpl-footer-h", (footer ? footer.offsetHeight : 0) + "px");
    // A contained layout can take its height from its content, so no CSS unit
    // gives the box its grid scrolls in. Its fixed sidebars are sized from this.
    if (root.hasAttribute("data-mvpl-container")) {
      root.style.setProperty("--mvpl-vh", g.clientHeight + "px");
    }
  }

  // Whether this script, and not the host, set the page's overflow.
  var pageLocked = false;
  function lockPage() {
    var locked = !!document.querySelector(
      '.mvpl:not([data-mvpl-container]) > .mvpl-grid > .mvpl-sidebar[data-mvpl-overlay="open"]'
    );
    document.documentElement.classList.toggle("mvpl-locked", locked);
    if (locked === pageLocked) return;
    pageLocked = locked;
    document.documentElement.style.overflow = locked ? "hidden" : "";
  }

  /** @param {HTMLElement | null} root */
  function sync(root) {
    if (!root || !root.isConnected) return;
    sidebars(root).forEach(function (sb) {
      var now = mode(sb);
      var before = sb.getAttribute("data-mvpl-mode");
      if (before && before !== now && sb.getAttribute("data-mvpl-overlay") === "open") {
        closeOverlay(sb, false);
      }
      sb.setAttribute("data-mvpl-mode", now);
      sb.toggleAttribute(
        "data-mvpl-rail",
        now === "docked" && sb.getAttribute("data-mvpl-state") === "closed" && sb.getAttribute("data-mvpl-collapse") === "icons"
      );
    });
    controls(root).forEach(function (el) {
      if (el.hasAttribute("data-mvpl-toggle")) {
        var sb = sidebar(root, el.getAttribute("data-mvpl-toggle"));
        var when = el.getAttribute("data-mvpl-when");
        var show = canToggle(sb);
        if (show && when === "closed") show = !isVisible(sb);
        if (show && when === "open") show = isVisible(sb);
        el.hidden = !show;
        if (sb) {
          el.setAttribute("aria-controls", sb.id);
          el.setAttribute("aria-expanded", String(isVisible(sb)));
        }
      } else {
        var parts = (el.getAttribute("data-mvpl-when") || "").split("-");
        var target = sidebar(root, parts[0]);
        var visible = isVisible(target);
        el.hidden = !(target && (parts[1] === "closed" ? !visible : visible));
      }
    });
    sidebars(root).forEach(function (sb) {
      var handle = resizer(sb);
      if (handle) handle.hidden = !(mode(sb) === "docked" && (isVisible(sb) || sb.hasAttribute("data-mvpl-rail")));
    });
    measure(root);
    lockPage();
    // A resize or a repeated sync that changes nothing is not a change.
    var detail = state(root);
    var key = JSON.stringify(detail);
    if (announced.get(root) === key) return;
    announced.set(root, key);
    root.dispatchEvent(new CustomEvent("mvpl:change", { bubbles: true, detail: detail }));
  }

  /**
   * @param {HTMLElement} sb
   * @param {HTMLElement | null} opener
   */
  function openOverlay(sb, opener) {
    var root = /** @type {HTMLElement} */ (ownRoot(sb));
    var p = panel(sb);
    sb.setAttribute("data-mvpl-overlay", "open");
    openers.set(sb, opener || /** @type {HTMLElement | null} */ (document.activeElement));
    // What the backdrop covers can't be reached while the drawer is open.
    Array.prototype.forEach.call(/** @type {HTMLElement} */ (grid(root)).children, function (child) {
      if (child !== sb && !child.inert) {
        child.inert = true;
        child.setAttribute("data-mvpl-inerted", "");
      }
    });
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-modal", "true");
    var label = sb.getAttribute("aria-label");
    if (label) p.setAttribute("aria-label", label);
    if (!p.hasAttribute("tabindex")) p.setAttribute("tabindex", "-1");
    stack.push(sb);
    (reachable(p)[0] || p).focus({ preventScroll: true });
  }

  /**
   * @param {HTMLElement} sb
   * @param {boolean} returnFocus
   */
  function closeOverlay(sb, returnFocus) {
    if (sb.getAttribute("data-mvpl-overlay") !== "open") return;
    var root = ownRoot(sb);
    var p = panel(sb);
    sb.removeAttribute("data-mvpl-overlay");
    if (root) {
      Array.prototype.forEach.call(/** @type {HTMLElement} */ (grid(root)).querySelectorAll(":scope > [data-mvpl-inerted]"), function (child) {
        child.inert = false;
        child.removeAttribute("data-mvpl-inerted");
      });
    }
    p.removeAttribute("role");
    p.removeAttribute("aria-modal");
    stack = stack.filter(function (other) {
      return other !== sb;
    });
    var opener = openers.get(sb);
    openers.delete(sb);
    if (returnFocus && opener && opener.isConnected) {
      // A toggle that shows only while its sidebar is out of sight is still
      // hidden here, and a hidden element takes no focus: show it first.
      if (root) sync(root);
      opener.focus({ preventScroll: true });
    }
  }

  /** @param {HTMLElement} sb */
  function remember(sb) {
    var name = sb.getAttribute("data-mvpl-persist");
    if (!name) return;
    document.cookie =
      "mvpl-" + name + "=" + sb.getAttribute("data-mvpl-state") + "; path=/; max-age=31536000; samesite=lax";
  }

  /** @type {WeakMap<HTMLElement, () => void>} */
  var motions = new WeakMap();

  /** @param {HTMLElement} sb */
  function settleMotion(sb) {
    var done = motions.get(sb);
    if (done) done();
  }

  /**
   * Slide a docked sidebar so the page beside it moves with the panel's edge,
   * at the cost of one layout of the page. Closing, the column gives up its
   * width at once and the areas that moved are slid back from where they were.
   * Opening, the column keeps no width until the panel is in, the areas after it
   * slide along with it, and the column takes its width at the end.
   *
   * @param {HTMLElement} root
   * @param {HTMLElement} sb
   * @param {boolean} opening
   */
  function slide(root, sb, opening) {
    settleMotion(sb);
    var p = panel(sb);
    // The panel's slide is its first transition, and its time is the motion's.
    var first = getComputedStyle(p).transitionDuration.split(",")[0].trim();
    var time = parseFloat(first) / (first.endsWith("ms") ? 1000 : 1) || 0;
    if (!time) return;
    var g = grid(root);
    /** @type {HTMLElement[]} */
    var areas = [];
    if (sb.getAttribute("data-mvpl-side") === "left" && g) {
      // The page always starts after the left sidebar; the header and footer
      // only where the code puts the sidebar in their row.
      var rows = (root.getAttribute("data-mvpl-view") || "").toLowerCase().split(" ");
      Array.prototype.forEach.call(g.children, function (/** @type {HTMLElement} */ el) {
        var row = el.classList.contains("mvpl-header") ? rows[0] : el.classList.contains("mvpl-footer") ? rows[2] : "";
        if (el.classList.contains("mvpl-page") || (row && row.charAt(0) === "l")) areas.push(el);
      });
    }
    // The areas are moved by the Web Animations API rather than by a class or a
    // custom property, which would restyle every element inside the page.
    var shift = p.getBoundingClientRect().width * (getComputedStyle(root).direction === "rtl" ? -1 : 1) + "px";
    var frames = opening ? [{ translate: "0 0" }, { translate: shift + " 0" }] : [{ translate: shift + " 0" }, { translate: "0 0" }];
    sb.setAttribute("data-mvpl-moving", opening ? "opening" : "closing");
    var moves = areas.map(function (el) {
      return el.animate(frames, { duration: time * 1000, easing: "ease", fill: "forwards" });
    });
    var timer = setTimeout(finish, time * 1000);
    function finish() {
      clearTimeout(timer);
      motions.delete(sb);
      moves.forEach(function (move) {
        move.cancel();
      });
      sb.removeAttribute("data-mvpl-moving");
    }
    motions.set(sb, finish);
  }

  // A width dragged in one tab is drawn in every other tab of the browser.
  var widths = typeof BroadcastChannel === "function" ? new BroadcastChannel("mvpl-width") : null;
  if (widths) {
    widths.onmessage = function (event) {
      var data = event.data;
      if (!data || typeof data.persist !== "string" || typeof data.width !== "number") return;
      /** @type {NodeListOf<HTMLElement>} */ (
        document.querySelectorAll('.mvpl-sidebar[data-mvpl-resizable][data-mvpl-persist="' + CSS.escape(data.persist) + '"]')
      ).forEach(function (sb) {
        sb.style.setProperty("--mvpl-dragged-w", data.width + "px");
      });
    };
  }

  /**
   * @param {HTMLElement} sb
   * @returns {HTMLElement | null}
   */
  function resizer(sb) {
    return sb.querySelector(":scope > .mvpl-resizer");
  }

  /**
   * Whether the sidebar grows towards the left of the screen, as a right
   * sidebar does, and a left one in right-to-left.
   * @param {HTMLElement} sb
   */
  function growsLeft(sb) {
    return (sb.getAttribute("data-mvpl-side") === "right") !== (getComputedStyle(sb).direction === "rtl");
  }

  /**
   * The width the sidebar takes when dragged to this many pixels, which the
   * stylesheet keeps between its limits.
   * @param {HTMLElement} sb
   * @param {number} px
   */
  function dragTo(sb, px) {
    sb.style.setProperty("--mvpl-dragged-w", Math.round(px) + "px");
    return sb.offsetWidth;
  }

  /**
   * A length the sidebar's custom properties give, in pixels.
   * @param {HTMLElement} sb
   * @param {string} length
   */
  function pixels(sb, length) {
    var probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:" + length;
    sb.appendChild(probe);
    var px = probe.offsetWidth;
    probe.remove();
    return px;
  }

  /** @param {HTMLElement} sb */
  function describeWidth(sb) {
    var handle = resizer(sb);
    if (!handle) return;
    var now = sb.offsetWidth;
    handle.setAttribute("aria-valuemin", String(dragTo(sb, 0)));
    handle.setAttribute("aria-valuemax", String(dragTo(sb, 1e5)));
    handle.setAttribute("aria-valuenow", String(dragTo(sb, now)));
  }

  /**
   * Hold the sidebar at the width it has, and remember it under its persist name.
   * @param {HTMLElement} sb
   */
  function keepWidth(sb) {
    var width = dragTo(sb, sb.offsetWidth);
    var handle = resizer(sb);
    if (handle) handle.setAttribute("aria-valuenow", String(width));
    var name = sb.getAttribute("data-mvpl-persist");
    if (!name) return;
    document.cookie = "mvpl-" + name + ".width=" + width + "; path=/; max-age=31536000; samesite=lax";
    if (widths) widths.postMessage({ persist: name, width: width });
  }

  /**
   * Give a resizable sidebar its handle: dragged with the pointer, or moved by
   * the arrow keys once focused.
   * @param {HTMLElement} sb
   */
  function addResizer(sb) {
    if (!sb.hasAttribute("data-mvpl-resizable") || resizer(sb)) return;
    var handle = document.createElement("div");
    handle.className = "mvpl-resizer";
    handle.tabIndex = 0;
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("aria-controls", sb.id);
    var label = sb.getAttribute("data-mvpl-resize-label");
    if (label) handle.setAttribute("aria-label", label);
    handle.addEventListener("focus", function () {
      describeWidth(sb);
    });
    handle.addEventListener("keydown", function (event) {
      if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") || sb.hasAttribute("data-mvpl-rail")) return;
      event.preventDefault();
      var wider = (event.key === "ArrowLeft") === growsLeft(sb);
      dragTo(sb, sb.offsetWidth + (wider ? 16 : -16));
      keepWidth(sb);
    });
    handle.addEventListener("pointerdown", function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      // The edge away from the handle stays where it is.
      var rect = sb.getBoundingClientRect();
      var left = growsLeft(sb);
      var anchor = left ? rect.right : rect.left;
      var root = /** @type {HTMLElement} */ (ownRoot(sb));
      // A sidebar with an icon rail closes to it when dragged in past halfway
      // from its narrowest to the rail, and opens again when dragged out past it.
      var railing = sb.getAttribute("data-mvpl-collapse") === "icons";
      var snap = railing ? (pixels(sb, "var(--mvpl-rail-w)") + pixels(sb, "var(--mvpl-min-w, 12rem)")) / 2 : 0;
      var before = sb.style.getPropertyValue("--mvpl-dragged-w");
      sb.setAttribute("data-mvpl-resizing", "");
      document.documentElement.classList.add("mvpl-resizing");
      /** @param {PointerEvent} move */
      function follow(move) {
        var width = left ? anchor - move.clientX : move.clientX - anchor;
        if (railing) {
          var rail = width < snap;
          if (rail !== sb.hasAttribute("data-mvpl-rail")) {
            sb.setAttribute("data-mvpl-state", rail ? "closed" : "open");
            remember(sb);
            sync(root);
          }
          if (rail) return;
        }
        dragTo(sb, width);
      }
      function stop() {
        handle.removeEventListener("pointermove", follow);
        handle.removeEventListener("pointerup", stop);
        handle.removeEventListener("pointercancel", stop);
        sb.removeAttribute("data-mvpl-resizing");
        document.documentElement.classList.remove("mvpl-resizing");
        // Closed to its rail, it keeps the width it opens to.
        if (sb.hasAttribute("data-mvpl-rail")) {
          if (before) sb.style.setProperty("--mvpl-dragged-w", before);
          else sb.style.removeProperty("--mvpl-dragged-w");
        } else keepWidth(sb);
      }
      handle.addEventListener("pointermove", follow);
      handle.addEventListener("pointerup", stop);
      handle.addEventListener("pointercancel", stop);
    });
    sb.appendChild(handle);
  }

  /**
   * @param {HTMLElement} root
   * @param {string | null} side
   * @param {HTMLElement | null} opener
   */
  function toggle(root, side, opener) {
    var sb = sidebar(root, side);
    if (!sb || !canToggle(sb)) return;
    if (mode(sb) === "overlay") {
      if (sb.getAttribute("data-mvpl-overlay") === "open") closeOverlay(sb, true);
      else openOverlay(sb, opener);
    } else {
      var opening = sb.getAttribute("data-mvpl-state") !== "open";
      if (sb.getAttribute("data-mvpl-collapse") === "offcanvas") slide(root, sb, opening);
      sb.setAttribute("data-mvpl-state", opening ? "open" : "closed");
      remember(sb);
    }
    sync(root);
  }

  /**
   * @param {LayoutRef} rootOrId
   * @returns {HTMLElement}
   */
  function resolve(rootOrId) {
    var root = typeof rootOrId === "string" ? document.getElementById(rootOrId) : rootOrId;
    if (!root || !root.matches(ROOT)) {
      throw new Error(
        typeof rootOrId === "string"
          ? "MvpLayout: no layout has the id " + JSON.stringify(rootOrId)
          : "MvpLayout: the element is not a layout"
      );
    }
    return root;
  }

  /**
   * @param {ParentNode} scope
   * @returns {NodeListOf<HTMLElement>}
   */
  function layouts(scope) {
    return scope.querySelectorAll(ROOT);
  }

  var uid = 0;
  /** @param {HTMLElement | null} root */
  function mount(root) {
    if (!root) return;
    // A toggle names the sidebar it controls, which needs an id.
    sidebars(root).forEach(function (sb) {
      if (!sb.id) sb.id = "mvpl-sidebar-" + ++uid;
      addResizer(sb);
    });
    if (!observers.has(root)) {
      var observer = new ResizeObserver(function () {
        sync(root);
      });
      observer.observe(root);
      var g = grid(root);
      if (g) {
        Array.prototype.forEach.call(g.querySelectorAll(":scope > .mvpl-header, :scope > .mvpl-footer"), function (el) {
          observer.observe(el);
        });
      }
      observers.set(root, observer);
    }
    sync(root);
  }

  document.addEventListener("click", function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    /** @type {HTMLElement | null} */
    var button = target.closest("[data-mvpl-toggle]");
    if (button) {
      var root = ownRoot(button);
      if (root) toggle(root, button.getAttribute("data-mvpl-toggle"), button);
      return;
    }
    var closer = target.closest("[data-mvpl-close]");
    if (closer) {
      /** @type {HTMLElement | null} */
      var sb = closer.closest(".mvpl-sidebar");
      if (sb) {
        closeOverlay(sb, true);
        sync(ownRoot(sb));
      }
      return;
    }
    // Following a link from a drawer closes it, as leaving the page would.
    var link = target.closest("a[href]");
    /** @type {HTMLElement | null} */
    var drawer = link && link.closest('.mvpl-sidebar[data-mvpl-overlay="open"]');
    if (drawer && !event.defaultPrevented) {
      closeOverlay(drawer, false);
      sync(ownRoot(drawer));
    }
  });

  /** @param {HTMLElement} p */
  function reachable(p) {
    return Array.prototype.filter.call(p.querySelectorAll(FOCUSABLE), function (el) {
      return el.checkVisibility ? el.checkVisibility() : true;
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!stack.length) return;
    var sb = stack[stack.length - 1];
    if (event.key === "Tab") {
      // Only a whole-page drawer is modal to the browser's own tab order; a
      // contained one is trapped here, so focus stays in whichever is topmost.
      var p = panel(sb);
      var items = reachable(p);
      var first = items[0] || p;
      var last = items[items.length - 1] || p;
      var active = document.activeElement;
      if (!p.contains(active) || (event.shiftKey && (active === first || active === p))) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
      return;
    }
    if (event.key !== "Escape") return;
    closeOverlay(sb, true);
    sync(ownRoot(sb));
    // Escape closes the drawer and nothing else, such as a dialog around it.
    event.preventDefault();
    event.stopPropagation();
  });

  // The header of a layout that has been scrolled gets a line under it.
  document.addEventListener(
    "scroll",
    function (event) {
      var target = event.target;
      if (target === document) {
        document.querySelectorAll(".mvpl:not([data-mvpl-container])").forEach(function (root) {
          root.toggleAttribute("data-mvpl-scrolled", window.scrollY > 0);
        });
      } else if (target instanceof Element && target.matches(".mvpl[data-mvpl-container] > .mvpl-grid")) {
        /** @type {HTMLElement} */ (target.parentElement).toggleAttribute("data-mvpl-scrolled", target.scrollTop > 0);
      }
    },
    { capture: true, passive: true }
  );

  new MutationObserver(function (records) {
    records.forEach(function (record) {
      record.addedNodes.forEach(function (node) {
        if (!(node instanceof Element)) return;
        if (node.matches(ROOT)) mount(/** @type {HTMLElement} */ (node));
        layouts(node).forEach(mount);
        // A control outside its layout, such as a dock after the shell.
        /** @type {Element[]} */
        var outside = node.matches("[data-mvpl-layout]") ? [node] : [];
        node.querySelectorAll("[data-mvpl-layout]").forEach(function (el) {
          outside.push(el);
        });
        outside.forEach(function (el) {
          var root = ownRoot(el);
          if (root && observers.has(root)) sync(root);
        });
      });
    });
    stack = stack.filter(function (sb) {
      return sb.isConnected;
    });
    lockPage();
  }).observe(document.documentElement, { childList: true, subtree: true });

  // Layouts written without the mount script after them, as plain templates may be.
  function mountAll() {
    layouts(document).forEach(mount);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountAll);
  else mountAll();

  // MvpLayout("app") mounts the layout with that id, or the element given, and
  // returns it. The rest of the API hangs off the same function. Every call
  // takes a layout's id or its element.
  /** @returns {HTMLElement | null} */
  function active() {
    return /** @type {HTMLElement | null} */ (document.activeElement);
  }

  /**
   * Mount a layout and return its element.
   * @param {LayoutRef} rootOrId
   * @returns {HTMLElement}
   * @throws {Error} When no layout has that id.
   */
  function MvpLayout(rootOrId) {
    var root = resolve(rootOrId);
    mount(root);
    return root;
  }
  /** @param {LayoutRef} rootOrId */
  MvpLayout.sync = function (rootOrId) {
    sync(resolve(rootOrId));
  };
  /**
   * @param {LayoutRef} rootOrId
   * @returns {LayoutState}
   */
  MvpLayout.state = function (rootOrId) {
    return state(resolve(rootOrId));
  };
  /**
   * @param {LayoutRef} rootOrId
   * @param {Side} side
   */
  MvpLayout.toggle = function (rootOrId, side) {
    toggle(resolve(rootOrId), side, active());
  };
  // Show a sidebar, whatever its mode: opens the drawer, or the docked sidebar.
  /**
   * @param {LayoutRef} rootOrId
   * @param {Side} side
   */
  MvpLayout.open = function (rootOrId, side) {
    var root = resolve(rootOrId);
    if (!isVisible(sidebar(root, side))) toggle(root, side, active());
  };
  /**
   * @param {LayoutRef} rootOrId
   * @param {Side} side
   */
  MvpLayout.close = function (rootOrId, side) {
    var root = resolve(rootOrId);
    var sb = sidebar(root, side);
    if (isVisible(sb) && canToggle(sb)) toggle(root, side, active());
  };
  host.MvpLayout = MvpLayout;
})();
