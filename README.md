# speedtest.

A responsive browser-based internet performance test built with **HTML, CSS and JavaScript**.

## Project structure

```
speedtest/
├── index.html
├── README.md
├── render.yaml
└── static/
    ├── css/
    │   └── style.css
    └── js/
        ├── app.js
        └── speedtest.js
```

## Features

- Download and upload bandwidth in Mbps
- Idle ping and jitter measurements
- Latency while downloading and uploading
- Live test progress and speed dial
- Guidance for gaming, streaming, video calls and everyday browsing
- Responsive dark interface
- No account, API key, database, backend or build step required

## How it works

This is a static website. The actual connection measurements run in the visitor's browser using Cloudflare's open-source `@cloudflare/speedtest` engine, loaded from jsDelivr. Measurements are made from the visitor's browser to Cloudflare's edge network; they do not measure the hosting server's bandwidth.

Use-case labels are estimates based on measured speed, idle ping and jitter, not guarantees. Real performance also depends on the service or game, Wi-Fi quality, device, congestion and network route. Packet loss is not currently measured.

**Privacy:** This app does not create accounts or store test results on a server. Measurement requests go directly from the visitor's browser to Cloudflare. See [Cloudflare's speed-test information](https://speed.cloudflare.com/about) for details about its measurement data practices.

## Deploy on Render

Create a **Static Site** connected to this repository:

- Build command: leave empty
- Publish directory: `.`

No Python runtime, web service, environment variables or build command is needed.

## Credits

- [Cloudflare Speedtest engine](https://github.com/cloudflare/speedtest) (Apache-2.0)
- [Cloudflare Speed Test methodology](https://speed.cloudflare.com/about)
