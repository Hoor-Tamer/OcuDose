const parameters = [
  ["a", "Axial semi-axis", "mm"],
  ["D", "Diffusion coefficient", "mm²/day"],
  ["P_ant", "Anterior permeability", "mm/day"],
  ["P_post", "Posterior permeability", "mm/day"],
  ["rho", "Radial bolus position (ρ)", "fraction"],
  ["q", "Axial bolus position (q)", "fraction"],
];

const digits = (value, precision = 3) => new Intl.NumberFormat("en", {
  maximumFractionDigits: precision,
}).format(value);
const duration = (ms) => ms >= 1000 ? `${digits(ms / 1000)} s` : `${digits(ms)} ms`;
const stylesheet = new URL("./solver-panel.css", import.meta.url);

async function requestSolver(endpoint, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.method ? 90000 : 45000);
  try {
    const response = await fetch(endpoint, { ...options, signal: controller.signal });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Solver unavailable. Please try again.");
    }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "The solver request failed.");
    return payload;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The solver timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

class OcuDoseMLSolver extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    this.loadPanel(root);
  }

  async loadPanel(root) {
    root.innerHTML = `
      <link rel="stylesheet" href="${stylesheet}">
      <section aria-labelledby="ml-title">
        <div class="intro">
          <div><h2 id="ml-title">ML solver</h2>
          <p>Predict exposure duration with the trained Gaussian process, or compare it with a fresh PDE run.</p></div>
          <span class="model-tag">Gaussian process regression</span>
        </div>
        <p class="condition" data-condition></p>
        <form>
          <fieldset disabled>
            <legend>Model inputs</legend>
            <div class="fields"></div>
            <div class="actions">
              <button type="submit" name="predict">Predict exposure</button>
              <button type="submit" name="compare" class="secondary">Compare with PDE</button>
              <button type="reset" class="text-button">Reset baseline</button>
            </div>
          </fieldset>
        </form>
        <p class="status" role="status">Loading solver settings…</p>
        <div class="result" hidden></div>
        <details hidden><summary>Model evaluation</summary><p class="evaluation"></p></details>
      </section>`;
    const form = root.querySelector("form");
    const controls = root.querySelector("fieldset");
    const status = root.querySelector(".status");
    const result = root.querySelector(".result");
    const endpoint = this.getAttribute("endpoint") || "/api/ml-solver";
    const clear = () => {
      result.hidden = true;
      status.textContent = "";
      status.removeAttribute("data-error");
    };
    try {
      const protocol = await requestSolver(endpoint);
      for (const [key, title, unit] of parameters) {
        const { lo, hi } = protocol.ranges[key];
        const label = document.createElement("label");
        label.innerHTML = `<span>${title} <small>${unit}</small></span>`;
        const input = document.createElement("input");
        Object.assign(input, { type: "number", name: key, required: true, min: String(lo),
          max: String(hi), step: "any", defaultValue: String(protocol.baseline[key]) });
        const hint = document.createElement("small");
        hint.id = `range-${key}`;
        hint.textContent = `${lo} to ${hi}`;
        input.setAttribute("aria-describedby", hint.id);
        label.append(input, hint);
        root.querySelector(".fields").append(label);
      }
      root.querySelector("[data-condition]").textContent =
        `Single ${protocol.dose_ug} µg injection · Exposure is time at or above ${protocol.reference_ug_ml} µg/mL near the macular proxy.`;
      const {test, test_cases: count} = protocol.evaluation;
      root.querySelector(".evaluation").textContent =
        `On ${count} held-out PDE cases, mean absolute error was ${digits(test.mae_days, 4)} days and 95th-percentile absolute error was ${digits(test.p95_absolute_error_days, 4)} days. These scores measure agreement with the simulator.`;
      root.querySelector("details").hidden = false;
      form.addEventListener("input", clear);
      form.addEventListener("reset", clear);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const mode = event.submitter?.name || "predict";
        const inputs = Object.fromEntries(parameters.map(([key]) => [key, form.elements.namedItem(key).valueAsNumber]));
        clear();
        controls.disabled = true;
        status.textContent = mode === "compare" ? "Running both solvers. The PDE calculation can take several seconds." : "Calculating ML exposure…";
        try {
          const data = await requestSolver(endpoint, {
            method: "POST", headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ mode, inputs }),
          });
          result.innerHTML = this.renderResult(data, protocol);
          result.hidden = false;
          status.textContent = data.comparison_message || "Result ready.";
          if (data.comparison_message) status.dataset.error = "";
        } catch (error) {
          status.textContent = error.message || "The solver service could not be reached.";
          status.dataset.error = "";
        } finally {
          controls.disabled = false;
        }
      });
      controls.disabled = false;
      clear();
    } catch (error) {
      status.textContent = error.message;
      status.dataset.error = "";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "Retry loading settings";
      retry.addEventListener("click", () => this.loadPanel(root), { once: true });
      status.after(retry);
    }
  }

  renderResult(data, protocol) {
    if (!data.pde) {
      return `<h3>Predicted exposure</h3><p class="exposure">${digits(data.ml.exposure_days)} <small>days</small></p>
        <p>Model runtime ${duration(data.ml.runtime_ms)}</p>`;
    }
    const diff = digits(data.absolute_difference_days, 6);
    const relative = data.relative_difference_pct === null ? "Unavailable" : `${digits(data.relative_difference_pct, 4)}%`;
    return `<h3>Same-input comparison</h3>
      <table><thead><tr><th scope="col">Metric</th><th scope="col">PDE solver</th><th scope="col">ML solver</th></tr></thead>
      <tbody><tr><th scope="row">Exposure duration</th><td>${digits(data.pde.exposure_days)} days</td><td>${digits(data.ml.exposure_days)} days</td></tr>
      <tr><th scope="row">Server computation</th><td>${duration(data.pde.runtime_ms)}</td><td>${duration(data.ml.runtime_ms)}</td></tr></tbody></table>
      <dl><div><dt>Absolute difference</dt><dd>${diff} days</dd></div>
      <div><dt>Relative to PDE</dt><dd>${relative}</dd></div>
      <div><dt>PDE / ML runtime</dt><dd>${digits(data.runtime_ratio, 1)}×</dd></div></dl>
      <p class="measurement">PDE mesh ${protocol.mesh_mm} mm, time step ${protocol.time_step_days} days. Timings reflect this request and exclude network time and model loading.</p>`;
  }
}

customElements.define("ocudose-ml-solver", OcuDoseMLSolver);
