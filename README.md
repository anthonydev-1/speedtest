# Speedtest

A responsive browser-based internet speed test built as a static site.

## Features

- Download and upload throughput in Mbps
- Idle latency (ping) and jitter from repeated measurements
- Live progress and animated speed gauge
- Responsive layout for desktop and mobile
- No account, API key, database, or custom backend required

## How it works

The test uses Cloudflare's open-source `@cloudflare/speedtest` JavaScript engine. It sends latency, download, and upload measurements to Cloudflare's speed-test edge endpoints. The engine uses progressively larger transfers, reads browser Resource Timing data, and calculates bandwidth from measured transfer duration. The displayed ping and jitter are based on repeated latency samples.

This is a browser measurement against Cloudflare's network, not a guarantee of the speed to every website or server. Wi-Fi quality, device performance, browser extensions, network congestion, and server routing can affect results.

**Privacy:** This project does not run its own analytics, account system, or results database. Measurement requests go directly from the visitor's browser to Cloudflare. Review [Cloudflare's speed-test information](https://speed.cloudflare.com/about) for details about its measurement data practices.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static file server. The speed-test engine is imported from jsDelivr, so an internet connection is required.

## Deploy on Render

This repository includes a `render.yaml` Blueprint for a static site.

1. In Render, choose **New → Blueprint**.
2. Connect `anthonydev-1/speedtest`.
3. Render reads `render.yaml` and publishes the repository root.
4. No build command or environment variables are needed.

You can also create a **Static Site** manually with:
- Build command: leave empty
- Publish directory: `.`

## Credits

- [Cloudflare Speedtest engine](https://github.com/cloudflare/speedtest) (Apache-2.0)
- [Cloudflare Speed Test methodology](https://speed.cloudflare.com/about)
- [Ookla Speedtest methodology](https://ooklaserver.org/help/guides/how-does-speedtest-measure-my-network-speeds)
- [Measurement Lab NDT7](https://github.com/m-lab/knowledgebase/blob/main/src/content/articles/test-ndt.md)
