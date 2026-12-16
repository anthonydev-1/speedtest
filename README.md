# speedtest.

A responsive browser-based internet performance test with a clean, Speedtest-inspired interface.

## Features

- Live download and upload bandwidth in Mbps
- Idle ping and jitter measurements
- Loaded latency while downloading and uploading
- Live test progress and speed dial
- Connection guidance for gaming, streaming, video calls and everyday browsing
- Mobile-friendly layout
- No account, API key, database, or custom backend required

## How it works

The site uses Cloudflare's open-source `@cloudflare/speedtest` browser engine. Measurements run from the visitor's browser to Cloudflare's edge network. The engine measures latency, download and upload throughput, plus latency while the connection is busy.

The use-case labels are simple guidance based on measured speed, idle ping and jitter. They are not guarantees: actual performance also depends on the game or streaming service, Wi-Fi quality, device, network congestion and the route to the service. Packet loss is not currently measured by this project because Cloudflare's engine requires a separately configured TURN service for that measurement.

**Privacy:** This project has no account system, analytics, or results database. Measurement requests go from the visitor's browser to Cloudflare. Review [Cloudflare's speed-test information](https://speed.cloudflare.com/about) for details about its measurement data practices.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static file server. An internet connection is required to load the measurement engine from jsDelivr and run tests.

## Deploy on Render

The repository includes a `render.yaml` Blueprint for a static site.

- Build command: leave empty
- Publish directory: `.`
- No environment variables required

## Credits

- [Cloudflare Speedtest engine](https://github.com/cloudflare/speedtest) (Apache-2.0)
- [Cloudflare Speed Test methodology](https://speed.cloudflare.com/about)
- [Ookla Speedtest methodology](https://www.speedtest.net/about)
