const ENGINE_URL = "https://cdn.jsdelivr.net/npm/@cloudflare/speedtest@1.17.0/+esm";

export async function createSpeedTest({ onProgress, onFinish, onError }) {
  const { default: SpeedTest } = await import(ENGINE_URL);

  const test = new SpeedTest({
    autoStart: false,
    measureDownloadLoadedLatency: true,
    measureUploadLoadedLatency: true,
    abortTestDuration: 90000
  });

  test.onResultsChange = ({ type }) => onProgress(type, test.results);
  test.onFinish = (results) => onFinish(results);
  test.onError = (error, status) => onError(error, status);
  return test;
}
