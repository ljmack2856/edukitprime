/* Edullumia lesson plan builder: the scheme engine with its own front door.
   On for scheme-builder.html?product=plans (or &view=plans). Load after js/lesson-plans.js. */
(function () {
  "use strict";
  if (QS.get("product") !== "plans" && QS.get("view") !== "plans") return;

  document.documentElement.classList.add("plans-mode");
  document.head.insertAdjacentHTML("beforeend", "<style>" +
    ".plans-mode .prog,.plans-mode #stick,.plans-mode .steps-nav,.plans-mode #sum,.plans-mode #mine," +
    ".plans-mode #newdraft,.plans-mode #edits,.plans-mode #bar .chip{display:none!important}" +
    "#lpgo{text-align:center}#lpgo .main{width:100%;padding:16px;font-size:17px}</style>");

  document.title = "Lesson plan builder | Edullumia";
  document.querySelector("main h1").textContent = "Build your lesson plans";
  document.querySelector("main .lede").textContent =
    "Choose your class, check your term and timetable, then create your plans. Preview and edit free. You pay only when you print or download.";

  // ----- one setup screen instead of five steps -----
  const card = (id) => $(id).closest("section");
  $("pat").closest("section").insertAdjacentHTML("afterend",
    '<section class="card noprint" id="lpgo">' +
    '<label>School name (optional, printed on each plan)<input type="text" id="lpschool" maxlength="80"></label>' +
    '<p class="mut" id="lpcount" aria-live="polite"></p>' +
    '<button type="button" class="main" id="lpopen">Create lesson plans</button>' +
    '<p><button type="button" class="sm" id="lpmore" aria-expanded="false">Adjust days off or what is covered</button></p></section>');

  let more = false;
  const baseStep = applyStep;
  applyStep = function () {
    baseStep();
    const basic = [card("selGrade"), card("csrc"), card("pat")];
    const extra = [card("blk"), card("from"), card("list")];
    document.querySelectorAll("#adjust section[data-step]").forEach((s) => {
      s.hidden = !(basic.includes(s) || (more && extra.includes(s)));
    });
    if (document.activeElement !== $("lpschool")) $("lpschool").value = st.school || "";
    const n = compute().a.items.filter((i) => i.u).length;
    $("lpcount").textContent = n ? n + " lesson plans will be made for this term." : "Enter your term dates to continue.";
    $("lpopen").disabled = !n;
  };

  document.addEventListener("input", (e) => {
    if (e.target.id === "lpschool") { st.school = e.target.value; save(); }
  });

  // These run before the builder's own click handlers.
  document.addEventListener("click", (e) => {
    const id = e.target.id;
    if (id === "lpmore") {
      more = !more;
      e.target.setAttribute("aria-expanded", more);
      applyStep();
    } else if (id === "lpopen" && !user) {          // the lesson text needs a signed-in teacher
      e.stopImmediatePropagation();
      asked = false;
      askSignIn();
    } else if (id === "lpback") {                   // back to setup, never to a scheme
      e.stopImmediatePropagation();
      $("plans").hidden = true;
      $("scheme").hidden = true;
      $("adjust").hidden = false;
      renderAdjust();
      window.scrollTo(0, 0);
    }
  }, true);

  // ----- remove scheme wording from the lesson plan screens -----
  const say = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  new MutationObserver(() => {
    say($("lpback"), "Change class or dates");
    const p = document.querySelector("#plans p.mut.noprint:not(.sm)");
    if (p) say(p, p.textContent.replace(", one for each lesson of your scheme", " for this term"));
    document.querySelectorAll("#modal p.mut").forEach((m) => {
      if (m.textContent.includes("following your scheme")) say(m, "Only the parts you change are saved.");
    });
  }).observe(document.querySelector("main"), { childList: true, subtree: true });

  renderAdjust();
})();