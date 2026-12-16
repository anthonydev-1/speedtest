const ENGINE_URL = "https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.13.1/+esm";

export async function createSpeedTest({ onProgress, onFinish, onError }) {
  const { default: SpeedTest } = await import(ENGINE_URL);

  const test = new SpeedTest({
    autoStart: false,
    measureDownloadLoadedLatency: true,
    measureUploadLoadedLatency: true,
    measurements: [
      { type: "latency", numPackets: 1 },
      { type: "download", bytes: 100000, count: 1, bypassMinDuration: true },
      { type: "latency", numPackets: 20 },
      { type: "download", bytes: 100000, count: 9 },
      { type: "download", bytes: 1000000, count: 8 },
      { type: "upload", bytes: 100000, count: 8 },
      { type: "upload", bytes: 1000000, count: 6 },
      { type: "download", bytes: 10000000, count: 6 },
      { type: "upload", bytes: 10000000, count: 4 },
      { type: "download", bytes: 25000000, count: 3 },
      { type: "upload", bytes: 25000000, count: 2 }
    ]
  });

  test.onResultsChange = ({ type }) => onProgress(type, test.results);
  test.onFinish = () => onFinish(test.results);
  test.onError = (error) => onError(error);
  return test;
}
