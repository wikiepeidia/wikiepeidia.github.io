// Pure visitor counter helpers: endpoint selection, validation, digit padding, odometer drum transitions (browser + Node).
(() => {
  const API = "https://abacus.jasoncameron.dev";
  const KEY = "wikiepeidia-github-io/visits";
  const LIVE_HOST = "wikiepeidia.github.io";
  // each digit is a strip 0-9 twice over, so it can spin a full turn before landing
  const STRIP = '<span class="odo-d"><span class="odo-s">0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9</span></span>';

  const isValidCount = (v) => Number.isSafeInteger(v) && v >= 0;
  // only real visits count: local copies and tests just read the number
  const endpointFor = (hostname) => `${API}/${hostname === LIVE_HOST ? "hit" : "get"}/${KEY}`;
  const streamUrl = () => `${API}/stream/${KEY}`;
  const padDigits = (value, minDigits = 6) => [...String(value).padStart(minDigits, "0")];

  // Always roll forwards like a real car odometer: 9 → 0 advances into the second 0-9 band instead of reversing.
  const drumTransition = (digit, currentRow, index, opening) => {
    const d = Number(digit);
    const was = Number(currentRow) || 0;
    const resetTo = was >= 10 && d < was - 10 ? was - 10 : null;
    const targetRow = 10 + d;
    const duration = opening ? `${(1.2 + index * 0.2).toFixed(1)}s` : "0.8s";
    return { resetTo, targetRow, duration };
  };

  const api = { API, KEY, LIVE_HOST, STRIP, isValidCount, endpointFor, streamUrl, padDigits, drumTransition };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.VISITS_CORE = api;
})();
