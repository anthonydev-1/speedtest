import { createSpeedTest } from "./speedtest.js";

const $ = (id) => document.getElementById(id);
const startButton = $("start");
const againButton = $("again");
const status = $("status");
let engine = null;
let running = false;

const mbps = (value) => Number.isFinite(value) && value > 0 ? value / 1e6 : null;
const fmt = (value, digits = 1) => Number.isFinite(value) ? value.toFixed(digits) : "—";

function setMetric(id, value, unit, digits = 1) {
  $(id).innerHTML = (value == null ? "—" : fmt(value, digits)) + '<span class="unit">' + unit + "</span>";
}

function setPhase(step, label) {
  $("phase").textContent = label.toUpperCase();
  status.textContent = label;
  for (let i = 1; i <= 4; i += 1) $("p" + i).classList.toggle("on", i <= step);
}

function setGauge(value, label = "DOWNLOAD", hint = "") {
  $("diallabel").textContent = label;
  $("dialnum").textContent = value == null ? "—" : fmt(value, value >= 100 ? 0 : 1);
  $("dialhint").textContent = hint;
  $("dial").style.setProperty("--deg", Math.min(270, Math.max(0, (value || 0) / 500 * 270)) + "deg");
}

function renderResults(results) {
  const download = mbps(results.getDownloadBandwidth());
  const upload = mbps(results.getUploadBandwidth());
  const ping = results.getUnloadedLatency();
  const jitter = results.getUnloadedJitter();

  if (download != null) setMetric("down", download, "Mbps");
  if (upload != null) setMetric("up", upload, "Mbps");
  if (Number.isFinite(ping)) setMetric("ping", ping, "ms", 0);
  if (Number.isFinite(jitter)) setMetric("jitter", jitter, "ms");

  const downloadLatency = results.getDownLoadedLatency();
  const uploadLatency = results.getUpLoadedLatency();
  $("idleLatency").textContent = Number.isFinite(ping) ? fmt(ping, 0) + " ms" : "—";
  $("downLatency").textContent = Number.isFinite(downloadLatency) ? fmt(downloadLatency, 0) + " ms" : "—";
  $("upLatency").textContent = Number.isFinite(uploadLatency) ? fmt(uploadLatency, 0) + " ms" : "—";

  const downloadPoints = results.getDownloadBandwidthPoints();
  const uploadPoints = results.getUploadBandwidthPoints();
  if (downloadPoints.length && !uploadPoints.length) {
    setGauge(mbps(downloadPoints[downloadPoints.length - 1].bps), "DOWNLOAD", "Measuring download speed");
  } else if (uploadPoints.length) {
    setGauge(mbps(uploadPoints[uploadPoints.length - 1].bps), "UPLOAD", "Measuring upload speed");
  }
}

function rate(value, great, okay) {
  return value >= great ? "Great" : value >= okay ? "Good" : "Needs improvement";
}

function assessConnection(results) {
  const download = mbps(results.getDownloadBandwidth()) || 0;
  const upload = mbps(results.getUploadBandwidth()) || 0;
  const ping = results.getUnloadedLatency();
  const jitter = results.getUnloadedJitter();

  const gaming = Number.isFinite(ping) && Number.isFinite(jitter) && ping <= 40 && jitter <= 10
    ? "Great"
    : Number.isFinite(ping) && ping <= 80 && jitter <= 20 ? "Good" : "Could struggle";

  const cards = [
    ["gaming", gaming, "Low ping and steady jitter help keep controls responsive."],
    ["stream", rate(download, 25, 8), "Based mainly on download speed; video quality and household usage also matter."],
    ["call", rate(Math.min(download, upload), 10, 3), "Based on the slower of upload and download; call apps have different requirements."],
    ["web", rate(download, 10, 3), "Based mainly on download speed for common everyday tasks."]
  ];

  for (const [key, grade, description] of cards) {
    $(key + "Grade").textContent = grade;
    $(key + "Desc").textContent = description;
  }
}

function finishTest(results) {
  running = false;
  renderResults(results);
  const download = mbps(results.getDownloadBandwidth());
  const upload = mbps(results.getUploadBandwidth());
  setGauge(download ?? upload, "YOUR RESULT", download != null ? "Download speed" : "Test finished");
  setPhase(4, "Test complete");
  status.textContent = "Done. Check the connection ratings below.";
  startButton.hidden = true;
  againButton.hidden = false;
  assessConnection(results);
}

async function runTest() {
  if (running) return;
  running = true;
  startButton.disabled = true;
  startButton.textContent = "Testing…";
  againButton.hidden = true;

  for (const id of ["down", "up", "ping", "jitter"]) {
    setMetric(id, null, id === "down" || id === "up" ? "Mbps" : "ms");
  }
  for (const id of ["idleLatency", "downLatency", "upLatency"]) $(id).textContent = "—";
  for (const key of ["gaming", "stream", "call", "web"]) $(key + "Grade").textContent = "Testing…";

  setGauge(null, "GETTING READY", "Measuring your connection");
  setPhase(1, "Checking connection");

  try {
    engine = await createSpeedTest({
      onProgress: (type, results) => {
        if (type === "latency") setPhase(1, "Measuring ping");
        if (type === "download") setPhase(2, "Testing download");
        if (type === "upload") setPhase(3, "Testing upload");
        renderResults(results);
      },
      onFinish: finishTest,
      onError: (error) => {
        console.warn("A measurement could not be completed:", error);
        status.textContent = "A measurement could not be completed. The test may still continue.";
      }
    });
    engine.play();
  } catch (error) {
    console.error("Could not load the speed test engine:", error);
    running = false;
    startButton.disabled = false;
    startButton.textContent = "Try again";
    setPhase(0, "Could not start");
    status.textContent = "The test engine could not load. Check your connection and try again.";
  }
}

function resetTest() {
  if (engine && running) engine.pause();
  engine = null;
  running = false;
  startButton.hidden = false;
  startButton.disabled = false;
  startButton.textContent = "GO · Start test";
  againButton.hidden = true;

  for (const id of ["down", "up", "ping", "jitter"]) {
    setMetric(id, null, id === "down" || id === "up" ? "Mbps" : "ms");
  }
  for (const key of ["gaming", "stream", "call", "web"]) $(key + "Grade").textContent = "Run a test";
  for (const id of ["idleLatency", "downLatency", "upLatency"]) $(id).textContent = "—";

  setGauge(null, "DOWNLOAD", "Press start to begin");
  setPhase(0, "Ready to test");
  status.textContent = "Your test will measure download, upload, ping and jitter.";
}

startButton.addEventListener("click", runTest);
againButton.addEventListener("click", resetTest);
