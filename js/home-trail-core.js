// Pure scroll-trail spacing & element-visibility calculations (browser + Node dual-export).
// Neutral filename ("home-trail-core.js") so ad-blocker URL rules never interfere with #pro-note or #scroll-trail.
(() => {
  const TRAIL_NOTES = [
    ["home.note1", "keep scrolling...", "tall"],
    ["home.note2", "still scrolling...", "mid"],
    ["home.note3", "almost there. probably.", "tall"],
    ["home.note4", "ok it's right below. for real this time.", ""],
  ];

  const bandTarget = (gapType, isMobile) => (isMobile ? 1050 : (gapType === "tall" ? 820 : 580));

  const computeBandMargin = ({ target, usedHeight, flexGap, visibleRows }) => {
    const gapSpace = flexGap * (visibleRows + 1);
    return Math.max(0, Math.round(target - usedHeight - gapSpace));
  };

  const isStyleHidden = (cs) =>
    !cs || cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse" || cs.contentVisibility === "hidden";

  const isOpacityHidden = (opacity, createdAtMs, nowMs, thresholdMs = 700) =>
    parseFloat(opacity) < 0.05 && (!createdAtMs || nowMs - createdAtMs > thresholdMs);

  const opacityGraceRemaining = (opacity, createdAtMs, nowMs, windowMs = 720) => {
    if (parseFloat(opacity) >= 0.05 || !createdAtMs) return 0;
    return Math.max(0, windowMs - (nowMs - createdAtMs));
  };

  const api = {
    TRAIL_NOTES, bandTarget, computeBandMargin, isStyleHidden, isOpacityHidden, opacityGraceRemaining,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.HOME_TRAIL_CORE = api;
})();
