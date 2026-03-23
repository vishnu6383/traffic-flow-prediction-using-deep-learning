const controls = {
  vehicles: document.getElementById("vehicles"),
  rain: document.getElementById("rain"),
  incident: document.getElementById("incident"),
  event: document.getElementById("event"),
  vehiclesValue: document.getElementById("vehiclesValue"),
  rainValue: document.getElementById("rainValue"),
  incidentValue: document.getElementById("incidentValue"),
  eventValue: document.getElementById("eventValue"),
  runPrediction: document.getElementById("runPrediction")
};

const linePath = document.getElementById("linePath");
const bandPath = document.getElementById("bandPath");
const dots = document.getElementById("dots");
const grid = document.getElementById("grid");
const peakValue = document.getElementById("peakValue");
const riskValue = document.getElementById("riskValue");
const actionValue = document.getElementById("actionValue");

function updateLabels() {
  controls.vehiclesValue.textContent = controls.vehicles.value;
  controls.rainValue.textContent = `${controls.rain.value}%`;
  controls.incidentValue.textContent = `${controls.incident.value}%`;
  controls.eventValue.textContent = `${controls.event.value}%`;
}

function drawGrid() {
  const xLines = 11;
  const yLines = 5;
  let lines = "";

  for (let i = 0; i <= xLines; i += 1) {
    const x = (i / xLines) * 880;
    lines += `<line x1="${x}" y1="0" x2="${x}" y2="320"></line>`;
  }

  for (let i = 0; i <= yLines; i += 1) {
    const y = (i / yLines) * 320;
    lines += `<line x1="0" y1="${y}" x2="880" y2="${y}"></line>`;
  }

  grid.innerHTML = lines;
}

function evaluateRisk(value) {
  if (value < 38) {
    return { label: "Low", action: "Maintain baseline signal cycle" };
  }

  if (value < 68) {
    return { label: "Moderate", action: "Pre-emptive green wave at key junctions" };
  }

  return { label: "High", action: "Activate diversion plan and dynamic rerouting" };
}

function buildForecast() {
  const base = Number(controls.vehicles.value);
  const rain = Number(controls.rain.value) / 100;
  const incident = Number(controls.incident.value) / 100;
  const eventPressure = Number(controls.event.value) / 100;

  const flow = [];
  const lowBand = [];
  const highBand = [];
  let state = base;

  for (let i = 0; i < 12; i += 1) {
    const temporalWave = Math.sin(i / 1.8) * 20 + Math.cos(i / 3.2) * 11;
    const stress = base * (rain * 0.2 + incident * 0.42 + eventPressure * 0.36);
    const inertia = (base - state) * 0.22;
    const jitter = (Math.random() - 0.5) * 12;

    state = Math.max(70, state + temporalWave - stress * 0.085 + inertia + jitter);
    const uncertainty = 18 + stress * 0.08 + i * 0.7;

    flow.push(Math.round(state));
    lowBand.push(Math.max(40, Math.round(state - uncertainty)));
    highBand.push(Math.round(state + uncertainty));
  }

  const normalizedStress = (rain * 32 + incident * 43 + eventPressure * 25) * 100;
  const riskScore = Math.min(100, Math.round(normalizedStress));
  const risk = evaluateRisk(riskScore);

  return {
    flow,
    lowBand,
    highBand,
    peak: Math.max(...flow),
    riskScore,
    action: risk.action,
    riskLabel: risk.label
  };
}

function buildLine(points) {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

function renderForecast() {
  const forecast = buildForecast();
  const allValues = [...forecast.flow, ...forecast.lowBand, ...forecast.highBand];
  const max = Math.max(...allValues) * 1.08;
  const min = Math.min(...allValues) * 0.9;
  const span = max - min || 1;

  const toPoint = (value, index) => {
    const x = (index / 11) * 840 + 20;
    const y = 290 - ((value - min) / span) * 250;
    return { x, y };
  };

  const linePoints = forecast.flow.map(toPoint);
  const lowPoints = forecast.lowBand.map(toPoint);
  const highPoints = forecast.highBand.map(toPoint);

  const flowPath = buildLine(linePoints);
  linePath.setAttribute("d", flowPath);

  const upper = buildLine(highPoints);
  const lower = buildLine([...lowPoints].reverse());
  bandPath.setAttribute("d", `${upper} ${lower.replace("M", "L")} Z`);

  dots.innerHTML = linePoints
    .map((point, index) => {
      const tip = `${forecast.flow[index]} vehicles`;
      return `<circle cx="${point.x}" cy="${point.y}" r="4"><title>${tip}</title></circle>`;
    })
    .join("");

  peakValue.textContent = `${forecast.peak} veh/5min`;
  riskValue.textContent = `${forecast.riskLabel} (${forecast.riskScore}/100)`;
  actionValue.textContent = forecast.action;

  updateCorridorPulse(forecast.riskScore, forecast.flow[0]);
}

function updateCorridorPulse(riskScore, baseFlow) {
  const cards = document.querySelectorAll(".corridor-card");

  cards.forEach((card, index) => {
    const initial = Number(card.dataset.base);
    const variation = Math.round((baseFlow - 300) * 0.2 + (Math.random() - 0.5) * 24 + index * 9);
    const currentFlow = Math.max(120, initial + variation);
    const loadPct = Math.min(96, Math.max(20, Math.round((currentFlow / 560) * 100)));
    const weightedRisk = Math.min(100, Math.round(riskScore * 0.82 + index * 6));

    let riskText = "Stable";
    if (weightedRisk >= 68) {
      riskText = "High";
    } else if (weightedRisk >= 40) {
      riskText = "Moderate";
    }

    card.querySelector(".corridor-flow").textContent = String(currentFlow);
    card.querySelector(".corridor-risk").textContent = riskText;
    card.querySelector(".meter span").style.width = `${loadPct}%`;
  });
}

function animateSections() {
  const sections = document.querySelectorAll(".reveal");
  sections.forEach((section, index) => {
    section.style.animationDelay = `${index * 90}ms`;
  });
}

updateLabels();
drawGrid();
animateSections();
renderForecast();

[controls.vehicles, controls.rain, controls.incident, controls.event].forEach((slider) => {
  slider.addEventListener("input", () => {
    updateLabels();
    renderForecast();
  });
});

controls.runPrediction.addEventListener("click", renderForecast);
