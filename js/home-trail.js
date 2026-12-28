// Privacy-friendly notice & long-scroll preservation when parody ads are blocked, neutered, or cosmetically hidden.
// Neutral filename ("home-trail.js") so ad-blocker URL rules never break #pro-note or #scroll-trail.
// Makes zero third-party probe requests and never bypasses blockers.
(() => {
  const core = globalThis.HOME_TRAIL_CORE || {
    TRAIL_NOTES: [
      ["home.note1", "keep scrolling...", "tall"],
      ["home.note2", "still scrolling...", "mid"],
      ["home.note3", "almost there. probably.", "tall"],
      ["home.note4", "ok it's right below. for real this time.", ""],
    ],
    bandTarget: (gap, mobile) => (mobile ? 1050 : (gap === "tall" ? 820 : 580)),
    computeBandMargin: ({ target, usedHeight, flexGap, visibleRows }) =>
      Math.max(0, Math.round(target - usedHeight - flexGap * (visibleRows + 1))),
    isStyleHidden: (cs) => !cs || cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse" || cs.contentVisibility === "hidden",
    isOpacityHidden: (op, created, now) => parseFloat(op) < 0.05 && (!created || now - created > 700),
    opacityGraceRemaining: (op, created, now) => (parseFloat(op) >= 0.05 || !created ? 0 : Math.max(0, 720 - (now - created))),
  };
  const { TRAIL_NOTES, bandTarget, computeBandMargin, isStyleHidden, isOpacityHidden, opacityGraceRemaining } = core;

  const t = (key, en, vars) => (window.I18N?.t ? window.I18N.t(key, en, vars) : en);
  const proNote = document.getElementById("pro-note");
  const far = document.querySelector(".far");
  const adsWall = document.getElementById("ads");
  const scrollTrail = document.getElementById("scroll-trail");
  const ADS_ASSET_IDS = new Set(["ads-css", "ads-core-js", "ads-js"]);
  let dcl = document.readyState !== "loading";
  let loaded = document.readyState === "complete";
  let watched = false;
  const observers = [];

  const isHidden = (el) => {
    if (!el || !el.isConnected) return true;
    const cs = getComputedStyle(el);
    if (isStyleHidden(cs)) return true;
    if (isOpacityHidden(cs.opacity, el._t, Date.now())) return true;
    const r = el.getBoundingClientRect();
    return r.width < 2 || r.height < 2;
  };

  let trailSettleTimer = 0, watchTrail = null;
  const opacityPending = (el) => {
    if (!el || !el.isConnected) return 0;
    return opacityGraceRemaining(getComputedStyle(el).opacity, el._t, Date.now());
  };

  // Keep unaffected ad rows visible under partial filters while preserving full ad-wall scroll spacing between
  // the four scroll-joke notes (falling back to neutral #scroll-trail when EasyList hides or removes #ads/.ads).
  // Mark individual hidden slots inert so opacity-hidden cards in mixed rows never trap or steal keyboard focus.
  const syncScrollTrail = () => {
    if (!scrollTrail || !far?.classList.contains("far-long")) return;
    const adsGone = !adsWall || !adsWall.isConnected || isHidden(adsWall);
    if (adsGone) {
      clearTimeout(trailSettleTimer);
      if (adsWall?.isConnected && !adsWall.hidden) adsWall.hidden = true;
      if (!scrollTrail.childElementCount) {
        for (const [key, fallbackText, gap] of TRAIL_NOTES) {
          const p = document.createElement("p");
          p.className = "trail-note";
          if (gap) p.dataset.gap = gap;
          p.textContent = t(key, fallbackText);
          scrollTrail.append(p);
        }
      }
      if (scrollTrail.hidden) scrollTrail.hidden = false;
      watchTrail?.takeRecords();
      return;
    }
    if (!scrollTrail.hidden) scrollTrail.hidden = true;
    const mobile = matchMedia("(max-width: 1000px)").matches;
    const flexGap = parseFloat(getComputedStyle(adsWall).rowGap) || 0;
    const children = [...adsWall.children];
    let pendingMs = 0;
    for (let i = 0; i < children.length; i++) {
      const note = children[i];
      if (!note.classList.contains("note") || !note.dataset.gap) continue;
      const target = bandTarget(note.dataset.gap, mobile);
      let usedHeight = 0, visibleRows = 0;
      for (let j = i + 1; j < children.length && !children[j].classList.contains("note"); j++) {
        const row = children[j];
        if (!row.classList.contains("ad-row")) continue;
        // unhide briefly if previously collapsed so we accurately check whether any ad inside is still visible
        if (row.classList.contains("row-gone")) row.classList.remove("row-gone");
        const rowHidden = isHidden(row);
        let hasVisibleCard = false;
        for (const slot of row.querySelectorAll(".ad-slot:not([data-leaving])")) {
          const card = slot.querySelector(".ad, .ad-gone");
          pendingMs = Math.max(pendingMs, opacityPending(slot), opacityPending(card));
          const gone = rowHidden || !card || isHidden(slot) || isHidden(card);
          if (slot.inert !== gone) slot.inert = gone;
          if (!gone) hasVisibleCard = true;
        }
        if (!hasVisibleCard) {
          row.classList.add("row-gone");
        } else {
          usedHeight += row.getBoundingClientRect().height;
          visibleRows++;
        }
      }
      const pad = computeBandMargin({ target, usedHeight, flexGap, visibleRows });
      const want = pad > 0 ? `${pad}px` : "";
      if (note.style.marginBottom !== want) note.style.marginBottom = want;
    }
    if (pendingMs > 0) {
      clearTimeout(trailSettleTimer);
      trailSettleTimer = setTimeout(syncScrollTrail, pendingMs + 30);
    }
    watchTrail?.takeRecords(); // discard mutations made by syncScrollTrail itself so watchTrail never loops
  };

  let trailResizeQueued = false;
  addEventListener("resize", () => {
    if (!far?.classList.contains("far-long") || trailResizeQueued) return;
    trailResizeQueued = true;
    requestAnimationFrame(() => { trailResizeQueued = false; syncScrollTrail(); });
  });

  const revealProNote = () => {
    if (!proNote || !proNote.hidden) return;
    proNote.hidden = false;
    far?.classList.add("far-long");
    // if js/ads.js never ran, clear empty placeholder slots so they don't leave empty flex gaps
    if (!window.ADS && adsWall) adsWall.querySelectorAll(".ad-slot:empty").forEach((s) => s.remove());
    syncScrollTrail();
    // re-check shortly in case a late document_idle cosmetic rule hides #ads after a network block
    setTimeout(syncScrollTrail, 500);
    while (observers.length) observers.pop().disconnect();
    if (typeof MutationObserver === "function" && scrollTrail?.hidden) {
      let trailMutQueued = false;
      watchTrail = new MutationObserver(() => {
        if (trailMutQueued) return;
        trailMutQueued = true;
        requestAnimationFrame(() => {
          trailMutQueued = false;
          syncScrollTrail();
          if (!scrollTrail.hidden) watchTrail.disconnect();
        });
      });
      if (far) watchTrail.observe(far, { childList: true });
      if (adsWall?.isConnected) {
        watchTrail.observe(adsWall, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
      }
      watchTrail.observe(document.head, { childList: true, subtree: true, characterData: true });
      watchTrail.observe(document.documentElement, { childList: true });
    }
  };

  const isAdWallBlocked = () => {
    for (const id of ADS_ASSET_IDS) {
      if (document.getElementById(id)?.dataset.err === "1") return true;
    }
    if (dcl && !window.ADS) return true; // js/ads.js blocked or swapped for a noop script
    if ((dcl || loaded) && getComputedStyle(document.documentElement).getPropertyValue("--ads-css").trim() !== "1") return true;
    if (!adsWall || !adsWall.isConnected || isHidden(adsWall)) return true; // #ads removed or hidden (###ads / ##.ads)
    if (adsWall.dataset.blocked === "1") return true; // assets/ads*.json or css/ads.css blocked/neutered
    if (adsWall.hasAttribute("data-ready")) {
      const expected = Number(adsWall.dataset.slots) || 1;
      const baseSlots = adsWall.querySelectorAll(".ad-slot:not([data-extra]):not([data-leaving])");
      if (baseSlots.length < expected) return true; // base slots stripped by a :remove() filter (at parse time or later)
      for (const row of adsWall.querySelectorAll(".ad-row")) if (isHidden(row)) return true;
      for (const slot of adsWall.querySelectorAll(".ad-slot:not([data-leaving])")) {
        if (isHidden(slot)) return true;
        const card = slot.querySelector(".ad, .ad-gone");
        if (!card || isHidden(card)) return true;
      }
    }
    return false;
  };

  const checkAds = () => {
    if (!proNote || !proNote.hidden) return;
    if (isAdWallBlocked()) { revealProNote(); return; }
    if (!watched && adsWall?.hasAttribute("data-ready") && typeof ResizeObserver === "function") {
      watched = true;
      const ro = new ResizeObserver(() => checkAds());
      ro.observe(adsWall);
      adsWall.querySelectorAll(".ad-slot:not([data-extra])").forEach((s) => ro.observe(s));
      observers.push(ro);
      // re-check after entrance animations settle (catches opacity: 0 filters and late document_idle rules)
      setTimeout(checkAds, 800);
      setTimeout(checkAds, 1600);
    }
  };
  window.__checkAds = checkAds;

  // Capture-phase resource error listener catches failed ads-css/ads-core-js/ads-js tags even when
  // home-trail.js executes before the defer script tags are parsed (and while other defer scripts are still pending).
  addEventListener("error", (e) => {
    const el = e.target;
    if (el && el.nodeType === 1 && ADS_ASSET_IDS.has(el.id)) {
      el.dataset.err = "1";
      checkAds();
    }
  }, true);
  // Render-blocking <link id="ads-css"> in <head> already loaded or failed before classic scripts execute.
  if (document.getElementById("ads-css") && getComputedStyle(document.documentElement).getPropertyValue("--ads-css").trim() !== "1") {
    document.getElementById("ads-css").dataset.err = "1";
    checkAds();
  }
  document.addEventListener("DOMContentLoaded", () => { dcl = true; checkAds(); });
  addEventListener("load", () => { loaded = true; checkAds(); });

  // catch dynamic cosmetic filters: DOM removal/hiding in .far or late <style> injection into <head>
  if (typeof MutationObserver === "function") {
    let pending = false;
    const soon = () => {
      if (pending || !proNote?.hidden) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; checkAds(); });
    };
    if (far) {
      const moFar = new MutationObserver(soon);
      moFar.observe(far, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
      observers.push(moFar);
    }
    const moHead = new MutationObserver(soon);
    moHead.observe(document.head, { childList: true, subtree: true, characterData: true });
    observers.push(moHead);
  }
})();
