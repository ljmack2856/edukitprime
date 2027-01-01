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
  const tabOk = (t) => ["schemes", "plans", "notes", "payments", "account"].includes(t) && (t !== "payments" || PAYMENTS_LIVE);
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
    $("tCount").textContent = list ? String(list.filter((x) => x.savedScheme !== false).length) : "-";
    $("tPlans").textContent = list ? String(list.filter((x) => x.savedPlans).length) : "-";
  }
    const paid = {};
  let checked = null;
  async function checkPaid() {
    const ids = [];
    list.forEach((x) => { if (x.savedScheme !== false) ids.push(x.id); if (x.savedPlans) ids.push(x.id + ".lp"); });
    try {
      const tok = await user.getIdToken();
      await Promise.all(ids.map(async (id) => {
        const r = await fetch("https://edullumia-pay.mosotipeter3.workers.dev/entitlement?schemeId=" + encodeURIComponent(id), { headers: { Authorization: "Bearer " + tok } });
        if (r.ok) paid[id] = (await r.json()).paid;
      }));
    } catch (e) {}
    renderSchemes();
  }
  function rows(kind) {
    const plans = kind === "savedPlans";
    const items = list.filter((x) => (plans ? x.savedPlans : x.savedScheme !== false));
    if (!items.length) return `<div class="card empty"><h2>Nothing saved yet</h2><p class="mut">Press Save on a ${plans ? "lesson plan" : "scheme"} preview and it appears here.</p><a class="btn main" href="scheme-builder.html">Open the builder</a></div>`;
    return items.map((x) => {
      const p = paid[x.id + (plans ? ".lp" : "")];
      const tag = p === undefined ? "" : ` <span class="chip${p ? " ok" : ""}">${p ? "Paid" : "Not paid"}</span>`;
      return `<div class="sch"><div class="nm"><b>${esc(x.title || "Untitled scheme")}</b>${tag}<div class="mut">${x.updatedAt ? "Edited " + esc(fmtDate(x.updatedAt)) : ""}</div></div><a class="btn main sm" href="scheme-builder.html?open=${encodeURIComponent(x.id)}${plans ? "&view=plans" : ""}">Open</a>${!plans && !x.savedPlans ? `<a class="btn sm" href="scheme-builder.html?open=${encodeURIComponent(x.id)}&view=plans">Make lesson plans</a>` : ""}<button class="sm" data-del="${esc(x.id)}" data-kind="${kind}">Remove</button></div>`;
    }).join("");
  }
  function renderSchemes() {
    const el = $("schemes"), pl = $("plans");
    if (loadErr) {
      el.innerHTML = pl.innerHTML = `<div class="warn">${esc(loadErr)} <button class="sm" data-act="retry">Try again</button></div>`;
      return;
    }
    if (list === null) {
      el.innerHTML = pl.innerHTML = '<p class="mut">Loading…</p>';
      return;
    }
    el.innerHTML = rows("savedScheme");
    pl.innerHTML = rows("savedPlans");
    if (checked !== list) { checked = list; checkPaid(); }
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
   const keepsOther = (x, kind) => (kind === "savedScheme" ? !!x.savedPlans : x.savedScheme !== false);
  function askDelete(id, kind) {
    const x = (list || []).find((s) => s.id === id);
    if (!x) return;
    const note = keepsOther(x, kind)
      ? `It leaves this list only. Your saved ${kind === "savedScheme" ? "lesson plans" : "scheme"} and edits stay.`
      : "It and your edits are deleted from your account. Any payment stays: build the same class, subject, term and year to download it again.";
    $("modal").hidden = false;
    $("modal").innerHTML = `<div class="card"><h2>Remove this?</h2><p class="mut"><b>${esc(x.title || "Untitled scheme")}</b>. ${note}</p><div class="row"><button class="main" data-confirm="${esc(id)}" data-kind="${kind}">Remove</button><button data-act="cancel">Cancel</button></div><div id="delmsg"></div></div>`;
  }
  async function doDelete(id, btn, kind) {
    btn.disabled = true;
    const x = list.find((s) => s.id === id);
    try {
      if (keepsOther(x, kind)) { await store.unsave(id, kind, x.version); x.version++; x[kind] = false; }
      else { await store.clear(id); list = list.filter((s) => s.id !== id); }
      $("modal").hidden = true;
      renderAll();
    } catch (e) {
      $("delmsg").innerHTML = `<div class="warn">Could not remove this (${esc(errText(e))}).</div>`;
      btn.disabled = false;
    }
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.del) askDelete(t.dataset.del, t.dataset.kind);
    else if (t.dataset.confirm) doDelete(t.dataset.confirm, t, t.dataset.kind);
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
    async function renderNotes() {
    const el = $("notes");
    el.innerHTML = '<p class="mut">Loading…</p>';
    try {
      const tok = await user.getIdToken();
      const r = await fetch("https://edullumia-pay.mosotipeter3.workers.dev/notes/owned", { headers: { Authorization: "Bearer " + tok } });
      if (!r.ok) throw new Error();
           const { mine } = await r.json();
      const { subjects } = await (await fetch("https://edullumia-pay.mosotipeter3.workers.dev/notes/catalog")).json();
          const items = subjects.filter((s) => mine?.[s.id]?.owned?.some(p => Object.hasOwn(s.prices, p)));
      $("tNotes").textContent = items.length;
      el.innerHTML = items.length
        ? items.map((s) => `<div class="sch"><div class="nm"><b>Grade ${s.grade} ${esc(s.name)}</b></div><a class="btn main sm" href="notes.html#${s.id}">Download</a></div>`).join("")
        : `<div class="card empty"><h2>No notes yet</h2><a class="btn main" href="notes.html">See the notes</a></div>`;
    } catch (e) {
      el.innerHTML = '<div class="warn">Could not load your notes. Reload to try again.</div>';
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
    showTab(location.hash.slice(1));renderNotes();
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