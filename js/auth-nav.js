/* Edullumia: shows the right links for a signed-in or signed-out visitor.
   Load it on every page with:  <script src="../js/auth-nav.js" defer></script>
   - data-auth="in"   shows only when signed in (for example Dashboard, Sign out)
   - data-auth="out"  shows only when signed out (for example Log in, Sign up)
   - data-signout     a button or link that signs the visitor out
   The last known state is remembered in this browser (key "ed-auth", just 1 or 0) so the
   links do not flicker while Firebase confirms who is signed in. */
(function () {
  "use strict";
  const SDK = "https://www.gstatic.com/firebasejs/13.1.0/";
  const FLAG = "ed-auth";
  const base = document.currentScript && document.currentScript.src;

  function apply(signedIn) {
    document.documentElement.classList.toggle("signed-in", signedIn);
    document.querySelectorAll('[data-auth="in"]').forEach((e) => (e.hidden = !signedIn));
    document.querySelectorAll('[data-auth="out"]').forEach((e) => (e.hidden = signedIn));
  }

  // "Log in" and "Sign up" links remember which page the visitor was on, so signing in
  // brings them back to it. The home page and the sign-in pages themselves are left alone.
  const here = (location.pathname.split("/").pop() || "index.html") + location.search;
  if (!/^(index|signin|signup)\.html/i.test(here)) {
    document.querySelectorAll('a[href="signin.html"], a[href="signup.html"]').forEach((a) => {
      a.href = a.getAttribute("href") + "?next=" + encodeURIComponent(here);
    });
  }

  let remembered = false;
  try {
    remembered = localStorage.getItem(FLAG) === "1";
  } catch (e) {}
  apply(remembered);

  let ready = null; // resolves to { FB, A } once Firebase has loaded
  async function load() {
    const M = window.__EKP_MOCK; // test hook: a fake Firebase, used only by the automated tests
    if (M) return { FB: M.FB, A: M.A };
    const FB = await import(new URL("firebase.js", base).href);
    const A = await import(SDK + "firebase-auth.js");
    return { FB, A };
  }

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-signout]");
    if (!b) return;
    e.preventDefault();
    try {
      const { FB, A } = await ready;
      await A.signOut(FB.auth);
    } catch (err) {}
  });

  ready = load();
  ready
    .then(({ FB, A }) => {
      A.onAuthStateChanged(FB.auth, (u) => {
        try {
          localStorage.setItem(FLAG, u ? "1" : "0");
        } catch (e) {}
        apply(!!u);
      });
    })
    .catch(() => {}); // opened as a plain file or offline: keep whatever was remembered
})();