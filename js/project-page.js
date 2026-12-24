(function () {
  const projects = window.PORTFOLIO_PROJECTS || [];
  const content = window.PORTFOLIO_CONTENT || {};
  const pageRoot = document.querySelector("[data-project-page]");
  const ribbons = document.querySelectorAll("[data-project-ribbon]");

  function getCopy(path, fallback) {
    const value = path.split(".").reduce((current, part) => {
      if (current === undefined || current === null) return undefined;
      return current[part];
    }, content);
    return value === undefined || value === null ? fallback : value;
  }

  function rootPath(path, prefix) {
    return `${prefix || ""}${path}`;
  }

  function mediaPath(src, prefix) {
    if (!src || /^(blob:|data:|https?:|\/)/.test(src)) return src || "";
    return rootPath(src, prefix);
  }

  function renderRibbon(ribbon) {
    const prefix = ribbon.dataset.prefix || "";
    const current = ribbon.dataset.current || (pageRoot ? "works" : "");
    const nav = content.global?.nav || {};
    const links = [
      { id: "works", href: "works.html", label: nav.works || "Highlighted Works" },
      { id: "about", href: "about.html", label: nav.about || "About Me" },
      { id: "contact", href: "contact.html", label: nav.contact || "Contact" }
    ];

    ribbon.innerHTML = links
      .map((link) => {
        const aria = link.id === current ? ' aria-current="page"' : "";
        return `<a href="${rootPath(link.href, prefix)}"${aria}>${escapeHtml(link.label)}</a>`;
      })
      .join("");
  }

  function escapeAttribute(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderModel(project) {
    const models = project.modelOptions || (project.modelViewer ? [project.modelViewer] : []);

    if (!models.length) {
      return `
        <div class="project-visual-placeholder" style="--tile-color: ${project.color}">
          <span class="project-kicker">${escapeHtml(project.title)}</span>
          <strong>${getCopy("projectPage.placeholderTitle", "Project image sequence")}</strong>
        </div>
      `;
    }

    const primary = models[0];
    const buttons =
      models.length > 1
        ? `<div class="model-switcher" aria-label="${escapeAttribute(project.title)} model views">
            ${models
              .map(
                (model, index) =>
                  `<button type="button" data-model-src="../${model.src}" data-model-alt="${escapeAttribute(
                    model.alt
                  )}" aria-pressed="${index === 0 ? "true" : "false"}">${escapeHtml(model.label)}</button>`
              )
              .join("")}
          </div>`
        : "";

    return `
      <div class="model-stage">
        <model-viewer
          class="project-model"
          src="../${primary.src}"
          alt="${escapeAttribute(primary.alt || `${project.title} 3D model`)}"
          camera-controls
          touch-action="pan-y"
          shadow-intensity="0" camera-orbit="35deg 64deg 134%" max-camera-orbit="auto auto 160%"
          exposure="0.95"
          environment-image="neutral"
        ></model-viewer>
        ${buttons}
        <a class="model-download" href="../${primary.src}">${getCopy("projectPage.modelDownloadLabel", "Open model file")}</a>
      </div>
    `;
  }

  function renderSwiftXR(project) {
    const embedUrl = project.swiftxr && project.swiftxr.embedUrl;
    if (!embedUrl) {
      return "";
    }

    return `
      <section class="project-section">
        <h2>${getCopy("projectPage.hostedModelTitle", "Hosted Model")}</h2>
        <div class="swiftxr-stage">
          <iframe
            class="swiftxr-frame"
            src="${embedUrl}"
            title="${escapeAttribute(project.title)} SwiftXR interactive model"
            loading="lazy"
            allow="fullscreen; xr-spatial-tracking"
            allowfullscreen
          ></iframe>
        </div>
      </section>
    `;
  }

  function renderProjectPhotos(project) {
    const photos = project.photos || {};
    const title = photos.title || "Project Photos";
    const items = Array.isArray(photos.items) ? photos.items : [];
    const visibleItems = items.filter((item) => item && item.image);

    if (photos.mode !== "photos" || !visibleItems.length) return "";

    return `
      <section class="project-section project-photos-section">
        <h2><span class="section-index">${project.question && project.answer ? "03" : "02"}</span>${escapeHtml(title)}</h2>
        <div class="project-photo-grid">
          ${visibleItems
            .map(
              (item, index) => `
                <figure class="about-photo project-photo project-photo-${index + 1}">
                  <img src="${escapeAttribute(mediaPath(item.image, "../"))}" alt="${escapeAttribute(item.alt || item.label || `${project.title} project photo`)}" loading="lazy" decoding="async" />
                  <button type="button" class="photo-open" aria-label="Enlarge ${escapeAttribute(item.label || 'photo ' + (index + 1))}" aria-haspopup="dialog"><span aria-hidden="true">⤢</span></button>
                  <figcaption>${escapeHtml(item.label || `Photo ${index + 1}`)}</figcaption>
                </figure>
              `
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function renderNavigation(project) {
    const index = projects.indexOf(project);
    const link = (offset, label) => {
      const target = projects[(index + offset + projects.length) % projects.length];
      return `<a href="../${escapeAttribute(target.page)}"><span>${label}</span>${escapeHtml(target.title)}</a>`;
    };
    return `<nav class="project-pager" aria-label="Project navigation">
      ${link(-1, "← Previous project")}
      <a href="#${project.id}" class="project-index"><span>Back to top ↑</span>${String(index + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}</a>
      ${link(1, "Next project →")}
    </nav>`;
  }

  function bindGallery() {
    if (!pageRoot) return;
    const photos = [...pageRoot.querySelectorAll(".project-photo")];
    if (!photos.length) return;
    const dialog = document.createElement("dialog");
    dialog.className = "photo-viewer";
    dialog.setAttribute("aria-label", "Project photo viewer");
    dialog.innerHTML = `
      <div class="viewer-top"><span></span><button type="button" autofocus aria-label="Close photo viewer">Close ×</button></div>
      <img alt="">
      <div class="viewer-controls">
        <button type="button" aria-label="Previous photo">←</button>
        <div aria-live="polite" aria-atomic="true"></div>
        <button type="button" aria-label="Next photo">→</button>
      </div>`;
    document.body.append(dialog);
    const image = dialog.querySelector("img");
    const [close, previous, next] = dialog.querySelectorAll("button");
    dialog.querySelector(".viewer-top span").textContent = pageRoot.querySelector("h1").textContent;
    let current = 0;
    function show(index) {
      current = (index + photos.length) % photos.length;
      const source = photos[current].querySelector("img");
      image.src = source.src;
      image.alt = source.alt;
      dialog.querySelector("[aria-live]").textContent =
        (current + 1) + " / " + photos.length + "   ·   " + photos[current].querySelector("figcaption").textContent;
    }
    photos.forEach((photo, index) => {
      photo.querySelector("button").addEventListener("click", () => {
        show(index);
        dialog.showModal();
      });
    });
    close.onclick = () => dialog.close();
    previous.disabled = next.disabled = photos.length === 1;
    previous.onclick = () => show(current - 1);
    next.onclick = () => show(current + 1);
    dialog.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") previous.click();
      if (event.key === "ArrowRight") next.click();
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    let start;
    image.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    image.addEventListener("touchend", event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - start.clientY))) {
        show(current + (dx < 0 ? 1 : -1));
      }
      start = null;
    });
  }

  // Coordinates in the fixed 450 x 337.5 isometric image, independent of the interactive viewer.
  const closeups = {
    "waters": {label:"Zoom to inset foundation",target:"-14m -8m 15m",orbit:"-38deg 68deg 110%",fov:"10deg"},
    "coach-rd": {label:"Zoom to entry columns",target:"66.5m -93.5m 26m",orbit:"48deg 68deg 110%",fov:"4deg"},
    "bismarck-bluffs": {label:"Zoom to steel bents",target:"-2m 10m -625m",orbit:"30deg 68deg 110%",fov:"5deg"}
  };
  const details = {
    "l-ranch": [159,91,"10 / S-400","Trellis tie rod","The clevis pins the rod to the gusset plate. The turnbuckle sits between the two end fittings."],
    "hhr-ranch": [159,123,"2 / S3.01","Timber truss joint","A steel knife plate fits inside the timber. The bolts sit in recesses that are plugged after assembly."],
    "hastings-mesa": [226,162,"3 / S1.13","Canopy roof edge","The steel roof plate meets the supporting tee. The gap beside the plate lets water drain.","Barn door framing at the picker connection"],
    "midland-residence": [151,107,"5 / S300","Upper brace connection","A slot in the end of the diagonal steel tube lets it fit over the gusset plate at the beam and column."],
    "coach-rd": [223,154,"2 & 3 / S-4.1","Slanted entry columns","Each W8×24 column has a narrower plate at the top and a wider plate at the bottom. Both plates use four bolts, with the bolt rows spaced farther apart at the lower connection."],
    "mountain-laurel": [197,201,"2 / S-403","Buttress at the mat slab","The vertical bars turn into the slab at the foot of the buttress. The drawing shows how the two layers of reinforcement fit together."],
    "bismarck-bluffs": [158,133,"S2.8","Steel bents in plan","Each line labeled BENT represents a frame seen from above. Before fabrication, the shop and erection teams need to agree on which connections arrive assembled and which are made in the field. That decision affects the size of each lift and the space crews need to complete the ridge connections."],
    "waters": [261,190,"1 / S-402","Inset foundation at grid 1","Permanent shoring marks the outside of the excavation on the left. Structural fill supports the upper footing beside the deeper wall. The cost tradeoff is between placing and compacting that fill and extending the deeper excavation, shoring and dewatering to the perimeter.","Steel framing at the front door"],
    "high-mountain": [300,217,"6 / S4.1","Steel at the garage opening","The garage door, stone support and projecting steel canopy all meet at the head of the opening."]
  };

  function detailFigure(id) {
    if (!details[id]) return "";
    const [x,y,ref,title,caption,sketch] = details[id];
    const path = "../assets/details/" + id;
    const paired = {
      "coach-rd": [["03 · Upper connection","Slanted column welded to a plate bolted below the upper beam"],["02 · Lower connection","Slanted column seated on a plate bolted above the lower beam"]],
    }[id];
    return `<figure id="detail" class="drawing">
      <figcaption><strong>${title}</strong><span>${ref}</span></figcaption>
      <div class="drawing-pair">
        <div class="drawing-iso">
          <img loading="lazy" src="${path}-iso.webp" alt="Isometric model showing the approximate area of the ${title.toLowerCase()}">
          <svg aria-hidden="true" viewBox="0 0 450 337.5">
            <circle cx="${x}" cy="${y}" r="28" stroke-dasharray="5 4"/>
            <path class="across" d="M${x+28} ${y} H${x+54} L410 169 H450"/>
            <path class="down" d="M${x} ${y+28} v20 L225 312 V337.5"/>
          </svg>
        </div>
        ${paired ? `<div class="entry-ends">
          ${paired.map(([label,alt],index)=>`<a href="${path}${index?"-base":""}.webp" target="_blank" rel="noopener"><span>${label} ↗</span><img loading="lazy" src="${path}${index?"-base":""}.webp" alt="${alt}"></a>`).join("")}
        </div>` : `<a href="${path}.webp" target="_blank" rel="noopener" aria-label="Enlarge ${title} in a new tab">
          <img loading="lazy" src="${path}.webp" alt="${title}, detail ${ref}">
          <span>Enlarge drawing ↗</span>
        </a>`}
      </div>
      <div class="drawing-caption">${caption}</div>
      <small>Approximate model location · Drawing excerpt for illustration only</small>
      ${sketch ? `<details><summary>From the sketchbook · ${sketch}</summary><img loading="lazy" src="${path}-study.webp" alt="${sketch}"></details>` : ""}
    </figure>`;
  }

  function designNote(project) {
    if (!project.question || !project.answer) return "";
    const model=project.modelOptions?.[project.model];
    const image=project.photos?.items?.[project.photo];
    return `<section class="project-section design-note">
      <h2><span class="section-index">02</span>Design Notes</h2>
      <div>
        <h3 data-note="question">${escapeHtml(project.question)}</h3>
        <p data-note="answer">${escapeHtml(project.answer)}</p>
        <p data-note="guide">${escapeHtml(project.guide)}</p>
        <div class="study-links">
          ${model ? `<button type="button" data-view="${project.model}">${closeups[project.id]?.label || "View "+escapeHtml(model.label)} ↗</button>` : ""}
          ${image?.image && project.photos.mode==="photos" ? `<button type="button" data-shot="${project.photos.items.slice(0,project.photo).filter(x=>x.image).length}">Open site photo ↗</button>` : ""}
        </div>
      </div>
      ${detailFigure(project.id)}
    </section>`;
  }

  function bindNotes() {
    if(!pageRoot)return;
    const view=pageRoot.querySelector("[data-view]");
    const shot=pageRoot.querySelector("[data-shot]");
    view?.addEventListener("click",()=>{
      const button=pageRoot.querySelectorAll("[data-model-src]")[Number(view.dataset.view)];
      if(button){

        button.parentElement.dispatchEvent(new CustomEvent("study-select",{detail:button}));
        if(closeups[pageRoot.dataset.projectPage]){
          const m=pageRoot.querySelector("model-viewer");
          const {target,orbit,fov}=closeups[pageRoot.dataset.projectPage];
          m.setAttribute("camera-target",target);
          m.setAttribute("camera-orbit",orbit);
          m.setAttribute("min-field-of-view","3deg");
          m.setAttribute("field-of-view",fov);
          pageRoot.querySelector("[data-reset]").hidden=false;
        }
        button.focus({preventScroll:true});
        button.closest(".model-stage").scrollIntoView({block:"center"});
      }
    });
    shot?.addEventListener("click",()=>pageRoot.querySelectorAll(".photo-open")[Number(shot.dataset.shot)]?.click());
  }

  function renderProjectPage() {
    if (!pageRoot) {
      return;
    }

    const project = projects.find((item) => item.id === pageRoot.dataset.projectPage);
    if (!project) {
      pageRoot.innerHTML = `
        <section class="project-hero">
          <div class="project-title">
            <p class="project-kicker">${getCopy("projectPage.missingKicker", "Missing Project")}</p>
            <h1>${getCopy("projectPage.missingTitle", "Project not found")}</h1>
          </div>
        </section>
      `;
      return;
    }

    document.title = `${project.title} | Noah Koury`;

    pageRoot.innerHTML = `
      <section class="project-hero">
        <div class="project-title">
          <p class="project-kicker">${escapeHtml(project.type)}</p>
          <h1>${escapeHtml(project.title)}</h1>
          <p>${escapeHtml(project.summary)}</p>
        </div>
        ${renderModel(project)}
      </section>

      <div class="project-body">
        <section class="project-section">
          <h2><span class="section-index">01</span>${escapeHtml(project.projectTypeTitle || getCopy("projectPage.projectTypeTitle", "Project Type"))}</h2>
          <div>
            <p>${escapeHtml(project.scope)}</p>
            <ul class="detail-list">
              ${project.role ? `<li><strong>${escapeHtml(project.roleLabel || "My Role")}</strong><span>${escapeHtml(project.role)}</span></li>` : ""}
              <li><strong>${escapeHtml(project.systemLabel || getCopy("projectPage.systemLabel", "System"))}</strong><span>${escapeHtml(project.system)}</span></li>
              <li><strong>${escapeHtml(project.primaryMediaLabel || getCopy("projectPage.primaryMediaLabel", "Primary Media"))}</strong><span>${escapeHtml(project.primaryMedia || getCopy(
                "projectPage.primaryMediaValue",
                "Interactive 3D model views and project scope."
              ))}</span></li>
              <li><strong>${escapeHtml(project.statusLabel || getCopy("projectPage.statusLabel", "Status"))}</strong><span>${escapeHtml(project.status || getCopy(
                "projectPage.statusValue",
                "Public-facing model paths are active."
              ))}</span></li>
            </ul>
          </div>
        </section>

        ${designNote(project)}
        ${renderSwiftXR(project)}
        ${renderProjectPhotos(project)}
        ${renderNavigation(project)}
      </div>
    `;
  }

  function bindModelSwitcher() {
    document.querySelectorAll(".model-switcher").forEach((switcher) => {
      const modelViewer = switcher.closest(".model-stage")?.querySelector(".project-model");
      const download = switcher.closest(".model-stage")?.querySelector(".model-download");

      switcher.addEventListener("click", event => select(event.target.closest("button")));
      switcher.addEventListener("study-select", event => select(event.detail));
      let reset;
      if(closeups[pageRoot.dataset.projectPage]){
        reset=document.createElement("button");
        reset.dataset.reset="";
        reset.hidden=true;
        reset.textContent="Full model";
        reset.onclick=()=>{
          modelViewer.removeAttribute("camera-target");
          modelViewer.removeAttribute("field-of-view");
          modelViewer.removeAttribute("min-field-of-view");
          modelViewer.setAttribute("camera-orbit","35deg 64deg 134%");
          reset.hidden=true;
        };
        switcher.after(reset);
      }
      function select(button) {
        if(reset && !reset.hidden)reset.click();
        if (!button || !modelViewer) return;

        switcher.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", "false"));
        button.setAttribute("aria-pressed", "true");
        modelViewer.setAttribute("src", button.dataset.modelSrc);
        modelViewer.setAttribute("alt", button.dataset.modelAlt || "");
        if (download) download.setAttribute("href", button.dataset.modelSrc);
      }
    });
  }

  ribbons.forEach(renderRibbon);
  renderProjectPage();
  bindModelSwitcher();
  bindGallery();
  bindNotes();
})();









