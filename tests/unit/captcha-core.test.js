// Unit tests for js/captcha-core.js (stage order, lyric matching, runaway dodge bounds, whack hole rotation, progress).
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const CORE = require("../../js/captcha-core");

describe("js/captcha-core.js", () => {
  it("defines the 6 stages in exact order and validates stage names", () => {
    assert.deepEqual(CORE.ORDER, ["robot", "grid", "lyric", "whack", "scratch", "done"]);
    for (const s of CORE.ORDER) assert.equal(CORE.isValidStage(s), true);
    for (const bad of ["", "intro", "toString", "__proto__", null, undefined]) {
      assert.equal(CORE.isValidStage(bad), false);
    }
    assert.equal(CORE.LOOKS.length, 9);
    assert.equal(CORE.NEED, 5);
    assert.equal(CORE.WAIT, 10);
  });

  it("letters strips punctuation, spaces, digits and lowercases ASCII letters", () => {
    assert.equal(CORE.letters("  UP!!! "), "up");
    assert.equal(CORE.letters("Never gonna give you UP! 1987"), "nevergonnagiveyouup");
    assert.equal(CORE.letters("   "), "");
    assert.equal(CORE.letters(null), "");
  });

  it("isLyricMatch accepts exact missing word or full line regardless of case/punctuation, and rejects traps", () => {
    for (const pair of CORE.LYRICS) {
      const [prefix, word] = pair;
      assert.equal(CORE.isLyricMatch(word, pair), true);
      assert.equal(CORE.isLyricMatch(`  ${word.toUpperCase()}!!!  `, pair), true);
      assert.equal(CORE.isLyricMatch(`${prefix} ${word}!`, pair), true);
      assert.equal(CORE.isLyricMatch(`${prefix.toUpperCase()}   ${word.toUpperCase()}`, pair), true);
      assert.equal(CORE.isLyricMatch("", pair), false);
      assert.equal(CORE.isLyricMatch("   !!! ", pair), false);
      assert.equal(CORE.isLyricMatch(`x${word}`, pair), false);
      assert.equal(CORE.isLyricMatch(`${word}x`, pair), false);
    }
    // Famous trap: "cup" contains "up" but must NOT match
    assert.equal(CORE.isLyricMatch("cup", CORE.LYRICS[0]), false);
    assert.equal(CORE.isLyricMatch("down", CORE.LYRICS[0]), false);
    assert.equal(CORE.isLyricMatch("up", null), false);
    assert.equal(CORE.isLyricMatch("up", ["only-one"]), false);
  });

  it("nextDodgePosition stays within arena bounds, escapes currentLeft, and never hangs on tiny arenas", () => {
    let i = 0;
    const seq = [0.05, 0.1, 0.85, 0.4];
    const pos = CORE.nextDodgePosition({
      arenaW: 360, arenaH: 170, boxW: 160, boxH: 50, currentLeft: 10,
      rng: () => seq[i++ % seq.length],
    });
    assert.ok(pos.x >= 0 && pos.x <= 200);
    assert.ok(pos.y >= 0 && pos.y <= 120);
    assert.ok(Math.abs(pos.x - 10) > 200 / 3);

    // Tiny arena smaller than box clamps cleanly to (0, 0)
    const tiny = CORE.nextDodgePosition({ arenaW: 80, arenaH: 30, boxW: 160, boxH: 50, currentLeft: 0 });
    assert.equal(tiny.x, 0);
    assert.equal(tiny.y, 0);
  });

  it("nextWhackHole never repeats the active hole and handles edge counts", () => {
    let up = -1;
    for (let i = 0; i < 100; i++) {
      const next = CORE.nextWhackHole(9, up);
      assert.ok(next >= 0 && next < 9);
      assert.notEqual(next, up);
      up = next;
    }
    assert.equal(CORE.nextWhackHole(1, 0), 0);
  });

  it("progressPercent scales 0..100 cleanly and guards zero totals", () => {
    assert.equal(CORE.progressPercent(0, 4), 25);
    assert.equal(CORE.progressPercent(1, 4), 50);
    assert.equal(CORE.progressPercent(3, 4), 100);
    assert.equal(CORE.progressPercent(5, 4), 100);
    assert.equal(CORE.progressPercent(0, 0), 0);
  });
});
