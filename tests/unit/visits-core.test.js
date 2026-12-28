// Unit tests for js/visits-core.js (counter validation, live/local endpoints, odometer digit wrap math).
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const CORE = require("../../js/visits-core");

describe("js/visits-core.js", () => {
  it("isValidCount accepts non-negative safe integers and rejects bad values", () => {
    for (const ok of [0, 1, 1337, 12345678, Number.MAX_SAFE_INTEGER]) {
      assert.equal(CORE.isValidCount(ok), true, String(ok));
    }
    for (const bad of [-1, -100, 1.5, NaN, Infinity, -Infinity, "1337", null, undefined, {}, []]) {
      assert.equal(CORE.isValidCount(bad), false, String(bad));
    }
  });

  it("endpointFor only calls /hit on exact host wikiepeidia.github.io and /get everywhere else", () => {
    assert.equal(CORE.endpointFor("wikiepeidia.github.io"), `${CORE.API}/hit/${CORE.KEY}`);
    for (const host of ["127.0.0.1", "localhost", "evil.wikiepeidia.github.io", "wikiepeidia.github.io.evil.com", ""]) {
      assert.equal(CORE.endpointFor(host), `${CORE.API}/get/${CORE.KEY}`, host);
    }
    assert.equal(CORE.streamUrl(), `${CORE.API}/stream/${CORE.KEY}`);
  });

  it("padDigits pads small numbers to 6 digits and grows naturally past 999,999", () => {
    assert.deepEqual(CORE.padDigits(0), ["0", "0", "0", "0", "0", "0"]);
    assert.deepEqual(CORE.padDigits(1337), ["0", "0", "1", "3", "3", "7"]);
    assert.deepEqual(CORE.padDigits(999999), ["9", "9", "9", "9", "9", "9"]);
    assert.deepEqual(CORE.padDigits(1000000), ["1", "0", "0", "0", "0", "0", "0"]);
    assert.deepEqual(CORE.padDigits(12345678), ["1", "2", "3", "4", "5", "6", "7", "8"]);
  });

  it("drumTransition rolls forward on wrap-around (e.g. 9 -> 0) and staggers opening spin durations", () => {
    // Opening spin from 0: no reset, staggered durations 1.2s + i * 0.2s
    assert.deepEqual(CORE.drumTransition("7", "", 0, true), { resetTo: null, targetRow: 17, duration: "1.2s" });
    assert.deepEqual(CORE.drumTransition("3", "0", 5, true), { resetTo: null, targetRow: 13, duration: "2.2s" });

    // Live forward increment 3 -> 4 (was=13, d=4): no reset, 0.8s
    assert.deepEqual(CORE.drumTransition("4", "13", 5, false), { resetTo: null, targetRow: 14, duration: "0.8s" });

    // Live wrap 9 -> 0 (was=19, d=0): jumps silently to 9, then rolls forward to 10
    assert.deepEqual(CORE.drumTransition("0", "19", 5, false), { resetTo: 9, targetRow: 10, duration: "0.8s" });

    // Live wrap 8 -> 2 (was=18, d=2): jumps silently to 8, then rolls forward to 12
    assert.deepEqual(CORE.drumTransition("2", "18", 4, false), { resetTo: 8, targetRow: 12, duration: "0.8s" });

    // Unchanged digit (was=15, d=5): no reset
    assert.deepEqual(CORE.drumTransition("5", "15", 2, false), { resetTo: null, targetRow: 15, duration: "0.8s" });
  });
});
