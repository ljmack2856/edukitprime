/* Edullumia dashboard. Loaded by html/dashboard.html.
   Uses the same Firebase files and scheme storage as the scheme builder. */
(function () {
  "use strict";

  const PAYMENTS_LIVE = false; // set to true when purchases exist: it shows the "Payments and downloads" tab
  const SDK = "https://www.gstatic.com/firebasejs/13.1.0/";
  const PATHS = {
    firebase: "../js/firebase.js",
    store: "../js/scheme-store.js",
    profile: "../js/user-profile.js",
  };
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmtDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  const byNewest = (a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
  const errText = (e) => (e && (e.code || e.message)) || "unknown error";

  let FB, A, FS, SM, store = null, user = null, list = null, loadErr = "";

  // ---- Light, system and dark theme switch (same storage key as the homepage) ----
  (function () {
    const R = document.documentElement,
      K = "ed-theme";
    const cur = () => {
      try {
        return localStorage.getItem(K) || "system";
      } catch (e) {
        return "system";
      }
    };
    function setT(t) {
      try {
        if (t === "system") {
          R.removeAttribute("data-theme");
          localStorage.removeItem(K);
        } else {
          R.dataset.theme = t;
          localStorage.setItem(K, t);
        }
      } catch (e) {}
      document.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === t));
    }
    document.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => setT(b.dataset.t)));
    setT(cur());
  })();

  // ---- Tabs (the hash names are plain words so links like dashboard.html#schemes work) ----
  const tabOk = (t) => ["schemes", "payments", "account"].includes(t) && (t !== "payments" || PAYMENTS_LIVE);
  function showTab(t) {
    if (!tabOk(t)) t = "schemes";
    document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t));
  }
  $("tab-payments").hidden = !PAYMENTS_LIVE;
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.onclick = () => {
      showTab(b.dataset.tab);
      try {
        history.replaceState(null, "", "#" + b.dataset.tab);
      } catch (e) {}
    };
  });
  addEventListener("hashchange", () => showTab(location.hash.slice(1)));

  // ---- Drawing the page ----
  function renderTiles() {
    $("tCount").textContent = list ? String(list.length) : "-";
    const last = list && list.length ? fmtDate(list[0].updatedAt) : "";
    $("tLast").textContent = last || "-";
  }
  function renderSchemes() {
    const el = $("schemes");
    if (loadErr) {
      el.innerHTML = `<div class="warn">${esc(loadErr)} <button class="sm" data-act="retry">Try again</button></div>`;
      return;
    }
    if (list === null) {
      el.innerHTML = '<p class="mut">Loading your schemes…</p>';
      return;
    }
    if (!list.length) {
      el.innerHTML = `<div class="card empty"><h2>No saved schemes yet</h2><p class="mut">A scheme is saved to your account as soon as you change something in the builder.</p><a class="btn main" href="scheme-builder.html">Build your first scheme</a></div>`;
      return;
    }
    el.innerHTML = list
      .map(
        (x) =>
          `<div class="sch"><div class="nm"><b>${esc(x.title || "Untitled scheme")}</b><div class="mut">${x.status === "finalized" ? "Finalized" : "Draft"} · version ${x.version || 0}${x.updatedAt ? " · edited " + esc(fmtDate(x.updatedAt)) : ""}</div></div><a class="btn main sm" href="scheme-builder.html?open=${encodeURIComponent(x.id)}">Open</a><button class="sm" data-del="${esc(x.id)}">Delete</button></div>`,
      )
      .join("");
  }
  function renderAccount() {
    const u = user;
    if (!u) return;
    const name = u.displayName || "Your account",
      first = (u.displayName || "").split(" ")[0];
    $("hello").textContent = first ? "Hello, " + first : "Your dashboard";
    $("aName").textContent = name;
    $("aEmail").textContent = u.email || "";
    const p = (u.providerData && u.providerData[0] && u.providerData[0].providerId) || "";
    $("aVia").textContent = p === "google.com" ? "Signed in with Google" : p ? "Signed in with " + p : "";
    $("ava").innerHTML = u.photoURL
      ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`
      : esc((name.trim()[0] || "?").toUpperCase());
  }
  const renderAll = () => {
    renderTiles();
    renderSchemes();
  };

  // ---- Loading and deleting schemes ----
  async function loadList() {
    list = null;
    loadErr = "";
    renderAll();
    try {
      list = await store.listSchemes();
      list.sort(byNewest);
    } catch (e) {
      list = [];
      loadErr = "Could not load your schemes (" + errText(e) + ").";
    }
    renderAll();
  }
  function askDelete(id) {
    const x = (list || []).find((s) => s.id === id);
    if (!x) return;
    $("modal").hidden = false;
    $("modal").innerHTML = `<div class="card"><h2>Delete this scheme?</h2><p class="mut"><b>${esc(x.title || "Untitled scheme")}</b> and all your lesson edits will be removed from your account. This cannot be undone.</p><div class="row"><button class="main" data-confirm="${esc(id)}">Delete</button><button data-act="cancel">Cancel</button></div><div id="delmsg"></div></div>`;
  }
  async function doDelete(id, btn) {
    btn.disabled = true;
    try {
      await store.clear(id);
      list = list.filter((s) => s.id !== id);
      $("modal").hidden = true;
      renderAll();
    } catch (e) {
      $("delmsg").innerHTML = `<div class="warn">Could not delete this scheme (${esc(errText(e))}). Finalized schemes may not be deletable.</div>`;
      btn.disabled = false;
    }
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.del) askDelete(t.dataset.del);
    else if (t.dataset.confirm) doDelete(t.dataset.confirm, t);
    else if (t.dataset.act === "cancel") $("modal").hidden = true;
    else if (t.dataset.act === "retry") loadList();
    else if (t.id === "signin") signIn();
    else if (t.id === "signout") A.signOut(FB.auth);
  });
  $("modal").addEventListener("click", (e) => {
    if (e.target === $("modal")) $("modal").hidden = true;
  });

  // ---- Signing in and out ----
  async function signIn() {
    $("gatemsg").innerHTML = "";
    try {
      await A.signInWithPopup(FB.auth, new A.GoogleAuthProvider());
    } catch (e) {
      $("gatemsg").innerHTML = `<div class="warn">Sign-in did not finish (${esc(errText(e))}). Please try again.</div>`;
    }
  }
  async function onUser(u, M) {
    user = u;
    if (!u) {
      store = null;
      list = null;
      $("app").hidden = true;
      $("gate").hidden = false;
      return;
    }
    $("gate").hidden = true;
    $("app").hidden = false;
    renderAccount();
    try {
      const up = M ? { ensureUserProfile: async () => {} } : await import(new URL(PATHS.profile, location.href).href);
      await up.ensureUserProfile(u);
    } catch (e) {}
    store = SM.createCloudStore({ db: FB.db, uid: u.uid, fs: FS });
    showTab(location.hash.slice(1));
    await loadList();
  }

  async function init() {
    const M = window.__EKP_MOCK; // test hook: a fake Firebase, used only by the automated tests
    try {
      if (M) {
        FB = M.FB;
        A = M.A;
        FS = M.FS;
        SM = M.SM;
      } else {
        FB = await import(new URL(PATHS.firebase, location.href).href);
        A = await import(SDK + "firebase-auth.js");
        FS = await import(SDK + "firebase-firestore.js");
        SM = await import(new URL(PATHS.store, location.href).href);
      }
    } catch (e) {
      $("gate").hidden = false;
      $("gatemsg").innerHTML = `<div class="warn">Sign-in is not available here (${esc(errText(e))}). Open the site through your local server or the live address, and check that the Firebase files are in the js folder.</div>`;
      $("signin").hidden = true;
      return;
    }
    A.onAuthStateChanged(FB.auth, (u) => onUser(u, M));
  }

  const lf = $("loadfail");
  if (lf) lf.remove();
  showTab(location.hash.slice(1));
  init();
})();