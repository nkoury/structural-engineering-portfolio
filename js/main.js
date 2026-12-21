(function () {
  const projects = window.PORTFOLIO_PROJECTS || [];
  const modelCollage = document.querySelector("[data-model-collage]");
  const year = document.querySelector("[data-current-year]");
  const highlightedOrder = ["midland-residence", "l-ranch", "hhr-ranch", "mountain-laurel"];

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  function escapeAttribute(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderProjectModel(model, project) {
    if (!model) {
      return `
        <div class="work-model-placeholder" style="--tile-color: ${project.color}">
          <span>Model Pending</span>
          <strong>${escapeAttribute(project.title)}</strong>
        </div>
      `;
    }

    if (!model.preview) {
      import("https://ajax.googleapis.com/ajax/libs/model-viewer/4.3.0/model-viewer.min.js");
      return renderViewer(model, project);
    }
    return `
      <button type="button" class="work-model" aria-label="Load 3D view: ${escapeAttribute(project.title)} — ${escapeAttribute(model.label)}">
        <img src="${escapeAttribute(model.preview)}" alt="" loading="lazy" decoding="async" />
        <span>View 3D</span>
      </button>
      <template>${renderViewer(model, project)}</template>
    `;
  }

  function renderViewer(model, project) {
    return `
      <model-viewer
        class="work-model"
        src="${escapeAttribute(model.src)}"
        alt="${escapeAttribute(model.alt || `${project.title} ${model.label} model`)}"
        camera-controls
        touch-action="pan-y"
        shadow-intensity="0.25"
        exposure="0.95"
        environment-image="neutral"
        loading="lazy"
        reveal="auto"
      >
        <div class="model-poster" slot="poster" style="--tile-color: ${project.color}">
          <span>3D Model</span>
          <strong>${escapeAttribute(model.label)}</strong>
        </div>
      </model-viewer>
    `;
  }

  function renderProjectCard(project) {
    const models = project.modelOptions && project.modelOptions.length ? project.modelOptions : [null];
    const modelTiles = models.map((model) => `<div class="work-model-tile">${renderProjectModel(model, project)}</div>`);

    return `
      <article class="work-project-card" style="--tile-color: ${project.color}">
        <div class="work-model-grid ${models.length > 1 ? "multi" : "single"}">
          ${modelTiles.join("")}
        </div>
        <a class="work-project-tab" href="${escapeAttribute(project.page)}" aria-label="Open ${project.title} project page">
          <span>${escapeAttribute(project.type)}</span>
          <strong>${escapeAttribute(project.title)}</strong>
        </a>
      </article>
    `;
  }

  function orderedProjects() {
    const priority = highlightedOrder
      .map((id) => projects.find((project) => project.id === id))
      .filter(Boolean);
    const remaining = projects.filter((project) => !highlightedOrder.includes(project.id));
    return [...priority, ...remaining];
  }

  if (modelCollage) {
    const active = new Map();
    modelCollage.addEventListener("click", async (event) => {
      const button = event.target.closest("button.work-model");
      if (!button || button.disabled) return;
      const label = button.querySelector("span");
      button.disabled = true;
      label.textContent = "Loading…";
      try {
        await import("https://ajax.googleapis.com/ajax/libs/model-viewer/4.3.0/model-viewer.min.js");
        const viewer = button.nextElementSibling.content.firstElementChild.cloneNode(true);
        const restore = () => {
          viewer.replaceWith(button);
          active.delete(viewer);
        };
        viewer.addEventListener("error", () => {
          restore();
          label.textContent = "Retry 3D";
        }, { once: true });
        if (active.size >= 3) active.values().next().value();
        active.set(viewer, restore);
        button.replaceWith(viewer);
        viewer.focus({ preventScroll: true });
        label.textContent = "View 3D";
      } catch {
        label.textContent = "Retry 3D";
      } finally {
        button.disabled = false;
      }
    });
    modelCollage.innerHTML = orderedProjects().map(renderProjectCard).join("");
  }

})();
