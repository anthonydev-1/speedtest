# speedtest.

A responsive browser-based internet performance test built with **Python, Flask, HTML, CSS and JavaScript**.

## Project structure

```
speedtest/
├── app.py
├── requirements.txt
├── render.yaml
├── README.md
├── templates/
│   └── index.html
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
- No account, API key, or database required

## How it works

Flask serves the page and its static assets. The actual connection measurements run in the visitor's browser using Cloudflare's open-source `@cloudflare/speedtest` engine, loaded from jsDelivr. Measurements are made from the visitor's browser to Cloudflare's edge network; they do not measure the bandwidth of the Flask server itself.

Use-case labels are estimates based on measured speed, idle ping and jitter, not guarantees. Real performance also depends on the service or game, Wi-Fi quality, device, congestion and network route. Packet loss is not currently measured.

**Privacy:** This app does not create accounts or store test results on its server. Measurement requests go directly from the visitor's browser to Cloudflare. See [Cloudflare's speed-test information](https://speed.cloudflare.com/about) for details about its measurement data practices.

## Run locally

1. Install Python 3.10 or newer.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   python -m pip install -r requirements.txt
   ```

4. Start Flask:

   ```bash
   python app.py
   ```

5. Open `http://127.0.0.1:5000`.

An internet connection is needed to load the Cloudflare measurement engine.

## Deploy on Render

This repository is configured as a **Python web service**:

- Runtime: Python
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- No environment variables required

Render provides the port and Gunicorn listens on it automatically.

## Credits

- [Cloudflare Speedtest engine](https://github.com/cloudflare/speedtest) (Apache-2.0)
- [Cloudflare Speed Test methodology](https://speed.cloudflare.com/about)
