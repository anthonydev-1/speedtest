const $ = (id) => document.getElementById(id);

async function check(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const started = performance.now();

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal
    });
    return {
      verified: true,
      ok: response.ok,
      status: response.status,
      ms: Math.round(performance.now() - started)
    };
  } catch (error) {
    return { verified: false, ok: false, status: null, ms: null };
  } finally {
    clearTimeout(timeout);
  }
}

function show(id, result) {
  const element = $(id);
  if (!result.verified) {
    element.textContent = "Could not verify";
    element.className = "service-state";
  } else if (result.ok) {
    element.textContent = "Operational";
    element.className = "service-state good";
  } else {
    element.textContent = "Issue detected";
    element.className = "service-state bad";
  }
}

async function run() {
  const button = $("refreshStatus");
  const title = $("overallTitle");
  const dot = $("overallDot");
  const checkedAt = $("checkedAt");

  if (button.disabled) return;
  button.disabled = true;
  button.textContent = "Checking services…";
  title.textContent = "Checking services…";
  dot.className = "status-indicator checking";
  checkedAt.textContent = "Running fresh reachability checks…";

  const [site, cloudflare, cdn] = await Promise.all([
    check("/"),
    check("https://speed.cloudflare.com/__down?bytes=0"),
    check("https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.17.0/package.json")
  ]);

  show("siteState", site);
  show("cloudflareState", cloudflare);
  show("cdnState", cdn);

  const results = [site, cloudflare, cdn];
  const hasIssue = results.some((result) => result.verified && !result.ok);
  const hasUnknown = results.some((result) => !result.verified);

  if (hasIssue) {
    title.textContent = "An issue was detected";
    dot.className = "status-indicator bad";
  } else if (hasUnknown) {
    title.textContent = "Some checks could not be verified";
    dot.className = "status-indicator checking";
  } else {
    title.textContent = "All checked services are operational";
    dot.className = "status-indicator good";
  }

  const timing = [
    "Website " + (site.ms == null ? "—" : site.ms + " ms"),
    "Cloudflare " + (cloudflare.ms == null ? "—" : cloudflare.ms + " ms"),
    "CDN " + (cdn.ms == null ? "—" : cdn.ms + " ms")
  ].join(" · ");

  checkedAt.textContent = "Last checked: " + new Date().toLocaleString() + " · " + timing;
  button.disabled = false;
  button.textContent = "↻ Test Again";
}

$("refreshStatus").addEventListener("click", run);
run();
