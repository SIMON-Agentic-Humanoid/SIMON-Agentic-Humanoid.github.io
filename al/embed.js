window.SimonEmbeddedPlayer = { mount(api) {
  if (!document.documentElement.classList.contains("simon-embedded")) return;
  const main = document.getElementById("vMain");
  const head = document.getElementById("vHead");
  main.preload = "metadata";
  head.preload = "metadata";
  main.poster = api.poster;
  const details = document.createElement("details");
  details.className = "embedded-details";
  const summary = document.createElement("summary");
  summary.textContent = "Every motion program, session results and measurements";
  details.append(summary);
  for (const id of ["programs", "results", "method"]) details.append(document.getElementById(id));
  document.getElementById("film").after(details);
  const sessionSwitch = document.getElementById("switch");
  if (sessionSwitch.children.length > 1) {
    sessionSwitch.classList.add("embedded-session-switch");
    document.querySelector("#film>.wide").prepend(sessionSwitch);
  }
  let resizeScheduled = false;
  const reportSize = () => {
    resizeScheduled = false;
    window.parent.postMessage({ type: "simon:resize", session: api.session, height: Math.ceil(document.body.getBoundingClientRect().height) }, "*");
  };
  const scheduleResize = () => {
    if (resizeScheduled) return;
    resizeScheduled = true;
    requestAnimationFrame(reportSize);
  };
  new ResizeObserver(scheduleResize).observe(document.body);
  window.addEventListener("resize", scheduleResize);
  details.addEventListener("toggle", scheduleResize);
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || !event.data || typeof event.data !== "object") return;
    const data = event.data;
    if (data.type === "simon:pause") api.pause();
    if (data.type === "simon:trial") {
      const trial = api.getSession().trials.find((item) => item.n === Number(data.trial));
      if (!trial) return;
      api.seek(trial.ran_s ?? trial.ready_s ?? trial.picture_s);
      if (data.play) api.play();
    }
    if (data.type === "simon:section" && ["programs", "results", "method"].includes(data.section)) {
      details.open = true;
      requestAnimationFrame(() => {
        reportSize();
        window.parent.postMessage({ type: "simon:section", session: api.session, top: document.getElementById(data.section).getBoundingClientRect().top + scrollY }, "*");
      });
    }
  });
  const ready = () => {
    reportSize();
    window.parent.postMessage({ type: "simon:ready", session: api.session }, "*");
  };
  if (main.readyState >= 1) ready();
  else main.addEventListener("loadedmetadata", ready, { once: true });
} };
