import { createSpeedTest } from "./speedtest.js";

const $ = (id) => document.getElementById(id);
const startButton = $("start");
const againButton = $("again");
const shareButton = $("share");
const status = $("status");
let engine = null;
let running = false;
let latestSummary = "";

const mbps = (value) => Number.isFinite(value) && value > 0 ? value / 1e6 : null;
const fmt = (value, digits = 1) => Number.isFinite(value) ? value.toFixed(digits) : "—";

function setMetric(id, value, unit, digits = 1) {
  const element = $(id);
  element.replaceChildren(document.createTextNode(value == null ? "—" : fmt(value, digits)));
  const suffix = document.createElement("small");
  suffix.textContent = unit;
  element.append(suffix);
}

function setPhase(step, label) {
  $("phase").textContent = label.toUpperCase();
  for (let i = 1; i <= 4; i += 1) $("p" + i).classList.toggle("on", i <= step);
}

function setGauge(value, label = "DOWNLOAD", hint = "") {
  $("diallabel").textContent = label;
  $("dialnum").textContent = value == null ? "—" : fmt(value, value >= 100 ? 0 : 1);
  $("dialhint").textContent = hint;
  const degrees = Math.min(270, Math.max(0, (value || 0) / 500 * 270));
  $("dial").style.setProperty("--deg", degrees + "deg");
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
    setGauge(mbps(downloadPoints[downloadPoints.length - 1].bps), "DOWNLOAD", "Measuring download");
  } else if (uploadPoints.length) {
    setGauge(mbps(uploadPoints[uploadPoints.length - 1].bps), "UPLOAD", "Measuring upload");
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
    : Number.isFinite(ping) && Number.isFinite(jitter) && ping <= 80 && jitter <= 20
      ? "Good" : "Could struggle";

  const cards = [
    ["gaming", gaming, "Low ping and steady jitter help keep controls responsive."],
    ["stream", rate(download, 25, 8), "Based mainly on download speed. Video quality and household usage also matter."],
    ["call", rate(Math.min(download, upload), 10, 3), "Based on the slower of upload and download; apps have different requirements."],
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
  setGauge(download ?? upload, "YOUR RESULT", "Test complete");
  setPhase(4, "Test complete");
  status.textContent = "Your results are ready. Ratings below are estimates.";
  const completedAt = new Date();
  $("resultDetails").hidden = false;
  $("resultDate").textContent = completedAt.toLocaleString();
  $("resultProvider").textContent = $("networkProvider").textContent || "Not available";
  $("resultLocation").textContent = $("networkLocation").textContent || "Not available";
  $("resultDownload").textContent = download == null ? "—" : fmt(download);
  $("resultUpload").textContent = upload == null ? "—" : fmt(upload);
  $("resultPing").textContent = Number.isFinite(ping) ? fmt(ping, 0) : "—";
  $("resultJitter").textContent = Number.isFinite(jitter) ? fmt(jitter) : "—";
  startButton.hidden = true;
  startButton.disabled = false;
  againButton.hidden = false;
  shareButton.hidden = false;
  assessConnection(results);

  const ping = results.getUnloadedLatency();
  const jitter = results.getUnloadedJitter();
  try {
    const history = JSON.parse(localStorage.getItem("speedtest.history.v1") || "[]");
    history.unshift({
      date: new Date().toISOString(),
      download,
      upload,
      ping: Number.isFinite(ping) ? ping : null,
      jitter: Number.isFinite(jitter) ? jitter : null
    });
    localStorage.setItem("speedtest.history.v1", JSON.stringify(history.slice(0, 50)));
  } catch (error) {
    console.warn("Could not save local test history:", error);
  }
  latestSummary = [
    "My internet speed test results",
    "Download: " + (download == null ? "—" : fmt(download) + " Mbps"),
    "Upload: " + (upload == null ? "—" : fmt(upload) + " Mbps"),
    "Ping: " + (Number.isFinite(ping) ? fmt(ping, 0) + " ms" : "—"),
    "Jitter: " + (Number.isFinite(jitter) ? fmt(jitter) + " ms" : "—"),
    "Network: Cloudflare Speed Test",
    "Provider: " + ($("networkProvider").textContent || "Not available"),
    "Location: " + ($("networkLocation").textContent || "Not available"),
    window.location.href
  ].join("\n");
}

async function runTest() {
  if (running) return;
  running = true;
  startButton.disabled = true;
  startButton.textContent = "Testing…";
  $("resultDetails").hidden = true;
  againButton.hidden = true;
  shareButton.hidden = true;

  for (const id of ["down", "up", "ping", "jitter"]) {
    setMetric(id, null, id === "down" || id === "up" ? "Mbps" : "ms");
  }
  for (const id of ["idleLatency", "downLatency", "upLatency"]) $(id).textContent = "—";
  for (const key of ["gaming", "stream", "call", "web"]) $(key + "Grade").textContent = "Testing…";

  setGauge(null, "GETTING READY", "Measuring your connection");
  setPhase(1, "Checking connection");
  status.textContent = "Connecting to Cloudflare's edge network…";

  try {
    engine = await createSpeedTest({
      onProgress: (type, results) => {
        if (!running) return;
        if (type === "latency") {
          setPhase(1, "Measuring ping");
          status.textContent = "Checking response time and connection stability…";
        }
        if (type === "download") {
          setPhase(2, "Testing download");
          status.textContent = "Measuring how quickly data reaches your device…";
        }
        if (type === "upload") {
          setPhase(3, "Testing upload");
          status.textContent = "Measuring how quickly your device sends data…";
        }
        renderResults(results);
      },
      onFinish: finishTest,
      onError: (error) => {
        console.warn("A measurement could not be completed:", error);
        if (running) status.textContent = "One measurement failed. The test will continue if possible.";
      }
    });
    if (running) engine.play();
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
  latestSummary = "";
  startButton.hidden = false;
  startButton.disabled = false;
  startButton.textContent = "GO";
  $("resultDetails").hidden = true;
  againButton.hidden = true;
  shareButton.hidden = true;

  for (const id of ["down", "up", "ping", "jitter"]) {
    setMetric(id, null, id === "down" || id === "up" ? "Mbps" : "ms");
  }
  for (const key of ["gaming", "stream", "call", "web"]) $(key + "Grade").textContent = "Run a test";
  for (const id of ["idleLatency", "downLatency", "upLatency"]) $(id).textContent = "—";

  setGauge(null, "DOWNLOAD", "Ready to measure");
  setPhase(0, "Ready when you are");
  status.textContent = "Your test measures download, upload, ping and jitter.";
}

async function shareResults() {
  if (!latestSummary) return;
  try {
    if (navigator.share) {
      await navigator.share({ title: "My speedtest results", text: latestSummary });
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(latestSummary);
      status.textContent = "Results copied to your clipboard.";
    } else {
      status.textContent = "Sharing isn't available in this browser.";
    }
  } catch (error) {
    if (error.name !== "AbortError") status.textContent = "Couldn't share the results from this browser.";
  }
}

async function loadNetworkInformation() {
  const status = $("networkLookupStatus");
  try {
    const response = await fetch("https://ipwho.is/?fields=success,message,ip,city,region,country,country_code,connection", {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Network lookup returned " + response.status);
    const data = await response.json();
    if (!data.success) throw new Error(data.message || "Network lookup unavailable");

    const connectionInfo = data.connection || {};
    const provider = connectionInfo.isp || connectionInfo.org || connectionInfo.asn_org || "Not reported";
    const place = [data.city, data.region].filter(Boolean).join(", ");
    $("networkProvider").textContent = provider;
    $("networkLocation").textContent = place || "Approximate location unavailable";
    $("networkCountry").textContent = data.country || "Not reported";
    $("networkType").textContent = connectionInfo.connection_type || "Not reported";
    status.textContent = "Network details detected from your public IP.";
  } catch (error) {
    console.warn("Could not look up network information:", error);
    $("networkProvider").textContent = "Unavailable";
    $("networkLocation").textContent = "Unavailable";
    $("networkCountry").textContent = "Unavailable";
    $("networkType").textContent = "Unavailable";
    status.textContent = "Network lookup failed. Your speed test can still run normally.";
  }
}

const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
if (connection) {
  $("connectionType").textContent = connection.type || "Browser-reported";
  $("effectiveType").textContent = connection.effectiveType || "—";
  $("saveData").textContent = connection.saveData ? "On" : "Off / unknown";
  $("downlink").textContent = Number.isFinite(connection.downlink) ? connection.downlink + " Mbps" : "—";
}

startButton.addEventListener("click", runTest);
againButton.addEventListener("click", resetTest);
shareButton.addEventListener("click", shareResults);

loadNetworkInformation();
