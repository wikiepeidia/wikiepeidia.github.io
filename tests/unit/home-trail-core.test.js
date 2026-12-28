// Unit tests for js/home-trail-core.js (scroll-joke spacing math and visibility/opacity grace windows).
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const CORE = require("../../js/home-trail-core");

describe("js/home-trail-core.js", () => {
  it("defines the four scroll-joke notes in order with expected desktop gap tiers", () => {
    assert.equal(CORE.TRAIL_NOTES.length, 4);
    assert.deepEqual(CORE.TRAIL_NOTES.map(([k]) => k), ["home.note1", "home.note2", "home.note3", "home.note4"]);
    assert.deepEqual(CORE.TRAIL_NOTES.map(([, , g]) => g), ["tall", "mid", "tall", ""]);
  });

  it("bandTarget picks desktop tall/mid targets and mobile 1050px target", () => {
    assert.equal(CORE.bandTarget("tall", false), 820);
    assert.equal(CORE.bandTarget("mid", false), 580);
    assert.equal(CORE.bandTarget("tall", true), 1050);
    assert.equal(CORE.bandTarget("mid", true), 1050);
  });

  it("computeBandMargin tops up collapsed bands and clamps to 0 when visible rows already exceed target", () => {
    // 0 visible rows, 0 flexGap (css/ads.css blocked): full target margin
    assert.equal(CORE.computeBandMargin({ target: 820, usedHeight: 0, flexGap: 0, visibleRows: 0 }), 820);
    assert.equal(CORE.computeBandMargin({ target: 580, usedHeight: 0, flexGap: 0, visibleRows: 0 }), 580);
    // 0 visible rows, 24px flexGap (1 gap between consecutive notes)
    assert.equal(CORE.computeBandMargin({ target: 820, usedHeight: 0, flexGap: 24, visibleRows: 0 }), 796);
    // 1 visible row (400px tall) + 24px flexGap (2 gaps: above & below row)
    assert.equal(CORE.computeBandMargin({ target: 820, usedHeight: 400, flexGap: 24, visibleRows: 1 }), 372);
    // visible rows taller than target -> clamp to 0
    assert.equal(CORE.computeBandMargin({ target: 580, usedHeight: 700, flexGap: 24, visibleRows: 2 }), 0);
    // fractional pixel rounding
    assert.equal(CORE.computeBandMargin({ target: 820, usedHeight: 199.6, flexGap: 24, visibleRows: 1 }), 572);
  });

  it("isStyleHidden catches display:none, visibility:hidden/collapse, contentVisibility:hidden, and null", () => {
    assert.equal(CORE.isStyleHidden(null), true);
    assert.equal(CORE.isStyleHidden({ display: "none", visibility: "visible", contentVisibility: "visible" }), true);
    assert.equal(CORE.isStyleHidden({ display: "block", visibility: "hidden", contentVisibility: "visible" }), true);
    assert.equal(CORE.isStyleHidden({ display: "block", visibility: "collapse", contentVisibility: "visible" }), true);
    assert.equal(CORE.isStyleHidden({ display: "block", visibility: "visible", contentVisibility: "hidden" }), true);
    assert.equal(CORE.isStyleHidden({ display: "flex", visibility: "visible", contentVisibility: "visible" }), false);
  });

  it("isOpacityHidden respects the 700ms entrance animation grace window", () => {
    assert.equal(CORE.isOpacityHidden("1", 1000, 5000), false);
    assert.equal(CORE.isOpacityHidden("0.05", 1000, 5000), false);
    assert.equal(CORE.isOpacityHidden("0", 1000, 1200), false); // 200ms old -> still animating
    assert.equal(CORE.isOpacityHidden("0", 1000, 1700), false); // exact boundary 700ms
    assert.equal(CORE.isOpacityHidden("0", 1000, 1701), true);  // past grace window -> hidden
    assert.equal(CORE.isOpacityHidden("0.01", 0, 1200), true);  // no timestamp (e.g. .ad-slot) -> immediately hidden
  });

  it("opacityGraceRemaining computes remaining settle delay accurately", () => {
    assert.equal(CORE.opacityGraceRemaining("1", 1000, 1100), 0);
    assert.equal(CORE.opacityGraceRemaining("0", 0, 1100), 0);
    assert.equal(CORE.opacityGraceRemaining("0", 1000, 1200), 520);
    assert.equal(CORE.opacityGraceRemaining("0", 1000, 1720), 0);
    assert.equal(CORE.opacityGraceRemaining("0", 1000, 2500), 0);
  });
});
