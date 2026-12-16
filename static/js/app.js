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
  const ping = results.getUnloadedLatency();
  const jitter = results.getUnloadedJitter();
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
    "Public IP: " + ($("networkIp").textContent || "Not available"),
    "ASN: " + ($("networkAsn").textContent || "Not available"),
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
  startButton.textContent = "Start Test";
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

function setNetworkValue(id, value, fallback = "Not reported") {
  const element = $(id);
  if (element) element.textContent = value == null || value === "" ? fallback : String(value);
}

function detectBrowser() {
  const ua = navigator.userAgent || "";
  const brands = navigator.userAgentData?.brands || [];
  const brand = brands.find((item) => !/Not.A.Brand/i.test(item.brand));
  if (brand) return brand.brand + (brand.version ? " " + brand.version : "");
  const match = ua.match(/(Edg|Chrome|Firefox|Version|OPR|Safari)\/([\d.]+)/);
  if (!match) return "Browser details unavailable";
  const name = match[1] === "Version" ? "Safari" : match[1] === "OPR" ? "Opera" : match[1];
  return name + " " + match[2];
}

function detectOperatingSystem() {
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const ua = navigator.userAgent || "";
  if (/CrOS/i.test(ua)) return "ChromeOS";
  if (/Windows/i.test(platform + ua)) return "Windows";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Mac/i.test(platform + ua)) return "macOS";
  if (/Linux/i.test(platform + ua)) return "Linux";
  return platform || "Not reported";
}

function updateLocalDeviceDetails() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const deviceType = navigator.userAgentData?.mobile ? "Mobile" : /iPad|Tablet/i.test(navigator.userAgent) ? "Tablet" : "Desktop / unknown";
  setNetworkValue("connectionType", connection?.type || "Browser does not expose this");
  setNetworkValue("effectiveType", connection?.effectiveType || "Not supported");
  setNetworkValue("saveData", connection ? (connection.saveData ? "On" : "Off") : "Not supported");
  setNetworkValue("downlink", Number.isFinite(connection?.downlink) ? connection.downlink + " Mbps" : "Not supported");
  setNetworkValue("deviceType", deviceType);
  setNetworkValue("browserInfo", detectBrowser());
  setNetworkValue("osInfo", detectOperatingSystem());
  setNetworkValue("screenInfo", window.screen ? window.screen.width + " × " + window.screen.height : null);
  setNetworkValue("languageInfo", navigator.language);
  setNetworkValue("timezoneInfo", Intl.DateTimeFormat().resolvedOptions().timeZone);
  setNetworkValue("coresInfo", navigator.hardwareConcurrency ? navigator.hardwareConcurrency + " logical cores" : null);
  setNetworkValue("memoryInfo", Number.isFinite(navigator.deviceMemory) ? navigator.deviceMemory + " GB (approx.)" : "Not supported");
  setNetworkValue("onlineInfo", navigator.onLine ? "Online" : "Offline");
  if (connection) {
    connection.addEventListener?.("change", () => {
      setNetworkValue("effectiveType", connection.effectiveType || "Not supported");
      setNetworkValue("downlink", Number.isFinite(connection.downlink) ? connection.downlink + " Mbps" : "Not supported");
      setNetworkValue("saveData", connection.saveData ? "On" : "Off");
    });
  }
}

// Ghana mobile operator identification by public ASN.
// This identifies the routed internet network, not the SIM installed in a device.
function identifyNetworkProvider(countryCode, asnValue, isp, org) {
  const asn = String(asnValue ?? "").trim().toUpperCase().replace(/^AS/, "");
  const country = String(countryCode || "").toUpperCase();
  const registeredNames = [isp, org].filter(Boolean).join(" ").toLowerCase();

  // Strong country-specific ASN matches where the operator mapping is known.
  if (country === "GH") {
    const ghanaNetworks = {
      "30986": { name: "MTN Ghana", confidence: "Confirmed Ghana ASN match" },
      "29614": { name: "Telecel Ghana", confidence: "Confirmed Ghana ASN match" },
      "37030": { name: "AT Ghana", confidence: "Ghana ASN match" }
    };
    if (ghanaNetworks[asn]) return ghanaNetworks[asn];
  }

  // International brand aliases. These are only used when the ISP/organisation
  // returned by the IP database contains a recognisable operator name.
  const globalProviders = [
    ["Comcast", ["comcast", "xfinity"]],
    ["Charter Spectrum", ["charter communications", "spectrum"]],
    ["AT&T", ["at&t", "att services", "bellsouth"]],
    ["Verizon", ["verizon"]],
    ["T-Mobile", ["t-mobile", "tmobile"]],
    ["Cox", ["cox communications"]],
    ["Optimum", ["altice usa", "optimum"]],
    ["Rogers", ["rogers communications"]],
    ["Bell", ["bell canada", "bell mobility"]],
    ["TELUS", ["telus"]],
    ["BT", ["bt group", "british telecommunications"]],
    ["EE", ["ee limited", "ee mobile"]],
    ["Vodafone", ["vodafone"]],
    ["Virgin Media", ["virgin media"]],
    ["O2", ["telefonica uk", "o2 uk"]],
    ["Three", ["three uk", "hutchison 3g"]],
    ["Sky", ["sky broadband", "sky uk"]],
    ["Deutsche Telekom", ["deutsche telekom", "telekom deutschland"]],
    ["Orange", ["orange s.a", "orange france", "orange polska", "orange españa"]],
    ["SFR", ["sfr"]],
    ["Bouygues Telecom", ["bouygues telecom"]],
    ["Free", ["free sas", "iliad"]],
    ["Telefónica", ["telefonica", "movistar"]],
    ["Claro", ["claro"]],
    ["Vivo", ["telefonica brasil", "vivo brasil"]],
    ["TIM", ["telecom italia", "tim brasil"]],
    ["Airtel", ["bharti airtel", "airtel"]],
    ["Jio", ["reliance jio", "jio"]],
    ["BSNL", ["bharat sanchar nigam"]],
    ["China Mobile", ["china mobile"]],
    ["China Unicom", ["china unicom"]],
    ["China Telecom", ["china telecom"]],
    ["NTT", ["nippon telegraph", "ntt communications"]],
    ["KDDI", ["kddi"]],
    ["SoftBank", ["softbank"]],
    ["Singtel", ["singtel"]],
    ["StarHub", ["starhub"]],
    ["Telstra", ["telstra"]],
    ["Optus", ["singtel optus", "optus"]],
    ["Spark", ["spark new zealand", "spark nz"]],
    ["MTN", ["mtn group", "mtn nigeria", "mtn south africa", "mtn ghana"]],
    ["Vodacom", ["vodacom"]],
    ["Safaricom", ["safaricom"]],
    ["Airtel Africa", ["airtel africa"]],
    ["Maroc Telecom", ["maroc telecom"]],
    ["Etisalat", ["etisalat"]],
    ["du", ["emirates integrated telecommunications"]],
    ["stc", ["saudi telecom", "stc saudi"]],
    ["Zain", ["zain"]],
    ["Ooredoo", ["ooredoo"]],
    ["Telenor", ["telenor"]]
  ];

  for (const [brand, aliases] of globalProviders) {
    if (aliases.some(alias => registeredNames.includes(alias))) {
      return { name: brand, confidence: "Provider brand matched from ISP registry name" };
    }
  }

  const fallback = isp || org;
  return fallback
    ? { name: fallback, confidence: "Registered network name (brand not confirmed)" }
    : { name: "Not identified", confidence: "No provider information returned" };
}
async function loadNetworkInformation() {
  const lookupStatus = $("networkLookupStatus");
  const refreshButton = $("refreshNetwork");
  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.textContent = "Checking…";
  }
  if (lookupStatus) lookupStatus.textContent = "Checking your public IP and network…";

  try {
    const response = await fetch(
      "https://ipwho.is/?fields=success,message,ip,type,continent,continent_code,country,country_code,region,region_code,city,postal,latitude,longitude,timezone,connection,security",
      { headers: { Accept: "application/json" }, cache: "no-store" }
    );
    if (!response.ok) throw new Error("Network lookup returned " + response.status);
    const data = await response.json();
    if (!data.success) throw new Error(data.message || "Network lookup unavailable");

    const network = data.connection || {};
    const zone = data.timezone || {};
    const security = data.security || {};
    const location = [data.city, data.region, data.country].filter(Boolean).join(", ");
    const coordinates = Number.isFinite(data.latitude) && Number.isFinite(data.longitude)
      ? data.latitude.toFixed(3) + ", " + data.longitude.toFixed(3) : null;

    setNetworkValue("networkIp", data.ip);
    const asn = network.asn == null ? "" : String(network.asn);
    const provider = identifyNetworkProvider(data.country_code, asn, network.isp, network.org);
    setNetworkValue("networkProvider", provider.name);
    setNetworkValue("networkOrg", network.org);
    setNetworkValue("networkAsn", asn ? (asn.toUpperCase().startsWith("AS") ? asn : "AS" + asn) : null);
    setNetworkValue("networkDomain", network.domain);
    setNetworkValue("networkLocation", location, "Approximate location unavailable");
    setNetworkValue("networkCountry", data.country);
    setNetworkValue("networkContinent", data.continent);
    setNetworkValue("networkPostal", data.postal);
    setNetworkValue("networkType", network.connection_type);
    setNetworkValue("networkTimezone", zone.id || zone.timezone);
    setNetworkValue("networkCoordinates", coordinates, "Not available");
    setNetworkValue("networkVpn", security.vpn === true ? "Detected" : security.vpn === false ? "Not detected" : "Not reported");
    setNetworkValue("networkProxy", security.proxy === true ? "Detected" : security.proxy === false ? "Not detected" : "Not reported");
    setNetworkValue("networkTor", security.tor === true ? "Detected" : security.tor === false ? "Not detected" : "Not reported");

    if (lookupStatus) lookupStatus.textContent = provider.confidence === "ASN match"
      ? `Provider identified from Ghana network ASN (${asn.toUpperCase().startsWith("AS") ? asn : "AS" + asn}).`
      : provider.confidence;
  } catch (error) {
    console.warn("Could not look up network information:", error);
    for (const id of [
      "networkIp", "networkProvider", "networkOrg", "networkAsn", "networkDomain",
      "networkLocation", "networkCountry", "networkContinent", "networkPostal",
      "networkType", "networkTimezone", "networkCoordinates", "networkVpn",
      "networkProxy", "networkTor"
    ]) setNetworkValue(id, "Unavailable");
    if (lookupStatus) lookupStatus.textContent = "Lookup unavailable. Your speed test can still run.";
  } finally {
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.textContent = "Refresh details";
    }
  }
}
updateLocalDeviceDetails();
window.addEventListener("online", () => setNetworkValue("onlineInfo", "Online"));
window.addEventListener("offline", () => setNetworkValue("onlineInfo", "Offline"));
$("refreshNetwork")?.addEventListener("click", loadNetworkInformation);

startButton.addEventListener("click", runTest);
againButton.addEventListener("click", resetTest);
shareButton.addEventListener("click", shareResults);

loadNetworkInformation();
