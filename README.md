# speedtest.

A responsive browser-based internet performance test with a live speed dial, connection quality estimates and shareable results.

## Features

- Download and upload bandwidth in Mbps
- Idle ping and jitter measurements
- Latency while downloading and uploading
- Live test progress and animated speed dial
- Gaming, streaming, video-call and everyday-use estimates
- Share results using the browser's native share menu or clipboard
- Responsive dark interface\n- Browser-side service status page\n- Local test history with CSV export and clear controls\n- Browser connection information when supported
- No account, API key, database, backend or build step required

## How it works

This is a static website. The actual connection measurements run in each visitor's browser using Cloudflare's open-source `@cloudflare/speedtest` engine, loaded from jsDelivr. The site uses the engine's current default measurement sequence and stops a test after 90 seconds. Measurements run from the visitor's browser to Cloudflare's edge network; they do not measure the hosting server's bandwidth.

Use-case labels are estimates based on measured speed, idle ping and jitter, not guarantees. Real performance also depends on the service or game, Wi-Fi quality, device, congestion and network route. Packet loss is not currently measured.

**Privacy:** This app does not create accounts or store test results on a server. Measurement requests go directly from the visitor's browser to Cloudflare. Shared results are only sent when the visitor chooses to share them. See [Cloudflare's speed-test information](https://speed.cloudflare.com/about) for details about its measurement data practices.

## Deploy on Render

Create a **Static Site** connected to this repository:

- Build command: leave empty
- Publish directory: `.`

No Python runtime, web service, environment variables or build command is needed.

## Credits

- [Cloudflare Speedtest engine](https://github.com/cloudflare/speedtest) (Apache-2.0)
- [Cloudflare Speed Test methodology](https://speed.cloudflare.com/about)
