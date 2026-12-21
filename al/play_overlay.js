(function() {
  if (window.SimonPlayOverlay) return;
  window.SimonPlayOverlay = true;
  const css = "#simonPlayBig{position:absolute;left:50%;top:50%;width:184px;height:184px;margin:-92px 0 0 -92px;padding:0;border:0;border-radius:50%;z-index:30;cursor:pointer;display:flex;align-items:center;justify-content:center;background:rgba(20,19,16,.55);box-shadow:0 12px 36px rgba(0,0,0,.38),inset 0 0 0 3px rgba(241,235,221,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:transform .18s ease,background .18s ease}#simonPlayBig:hover{transform:scale(1.06);background:rgba(20,19,16,.7)}#simonPlayBig:focus-visible{outline:5px solid rgba(241,235,221,.95);outline-offset:8px}#simonPlayBig[hidden]{display:none}#simonPlayBig.low{top:calc(50% + 178px)}#simonPlayBig svg{width:76px;height:76px;margin-left:12px;display:block}@media (prefers-reduced-motion:reduce){#simonPlayBig{transition:none}}";
  const st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).append(st);
  function init() {
    const stage = document.getElementById("stage"), btn = document.getElementById("btnPlay");
    if (!stage || !btn || document.getElementById("simonPlayBig")) return;
    const b = document.createElement("button");
    b.id = "simonPlayBig";
    b.type = "button";
    b.setAttribute("aria-label", "Play the session film");
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.2v15.6L19.6 12z" fill="#f1ebdd"/></svg>';
    stage.append(b);
    const veil = document.getElementById("veil");
    const sync = () => {
      b.hidden = btn.getAttribute("aria-label") === "Pause";
      b.classList.toggle("low", !!(veil && veil.classList.contains("on") && getComputedStyle(veil).display !== "none" && veil.textContent.trim()));
    };
    new MutationObserver(sync).observe(btn, { attributes: true, attributeFilter: ["aria-label"], childList: true, characterData: true, subtree: true });
    if (veil) new MutationObserver(sync).observe(veil, { attributes: true, attributeFilter: ["class", "style"], childList: true, subtree: true, characterData: true });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.click();
      sync();
    });
    sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
