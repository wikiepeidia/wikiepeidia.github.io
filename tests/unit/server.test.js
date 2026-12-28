// Unit tests for tests/server.js: HTTP methods, MIME types, Range/416, path traversal, and stat-based cache invalidation.
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { createStaticServer, createResolver } = require("../server");

const request = (port, urlPath, { method = "GET", headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: urlPath, method, headers }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

describe("tests/server.js", () => {
  let tmpDir, server, port, cache;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-srv-test-"));
    fs.writeFileSync(path.join(tmpDir, "index.html"), "<h1>hello</h1>", "utf8");
    fs.writeFileSync(path.join(tmpDir, "app.js"), "console.log(1);", "utf8");
    fs.writeFileSync(path.join(tmpDir, "empty.txt"), "", "utf8");
    fs.writeFileSync(path.join(tmpDir, "range.bin"), "0123456789", "utf8");
    fs.writeFileSync(path.join(tmpDir, "big.bin"), Buffer.alloc(128, 0x41)); // > maxCacheBytes (64)
    fs.writeFileSync(path.join(tmpDir, "mutable.txt"), "v1", "utf8");

    ({ server, cache } = createStaticServer(tmpDir, { maxCacheBytes: 64 }));
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    port = server.address().port;
  });

  after(async () => {
    await new Promise((r) => server.close(r));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("resolvePath blocks directory traversal and malformed URI encodings", () => {
    const resolvePath = createResolver(tmpDir);
    assert.equal(resolvePath("/index.html"), path.join(tmpDir, "index.html"));
    assert.equal(resolvePath("/../outside.txt"), null);
    assert.equal(resolvePath("/%2e%2e/outside.txt"), null);
    assert.equal(resolvePath("/%E0%A4%A"), null);
  });

  it("serves directory index, MIME types, Cache-Control: no-store, HEAD, 404, 405, and 403", async () => {
    const idx = await request(port, "/");
    assert.equal(idx.status, 200);
    assert.equal(idx.body.toString(), "<h1>hello</h1>");
    assert.equal(idx.headers["content-type"], "text/html; charset=utf-8");
    assert.equal(idx.headers["cache-control"], "no-store");
    assert.equal(idx.headers["accept-ranges"], "bytes");

    const js = await request(port, "/app.js?v=1");
    assert.equal(js.status, 200);
    assert.equal(js.headers["content-type"], "application/javascript; charset=utf-8");

    const head = await request(port, "/index.html", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(Number(head.headers["content-length"]), 14);

    const empty = await request(port, "/empty.txt");
    assert.equal(empty.status, 200);
    assert.equal(empty.body.length, 0);
    assert.equal(Number(empty.headers["content-length"]), 0);

    assert.equal((await request(port, "/does-not-exist.js")).status, 404);
    assert.equal((await request(port, "/index.html", { method: "POST" })).status, 405);
    assert.equal((await request(port, "/%2e%2e/secret")).status, 403);
  });

  it("handles HTTP Range requests (prefix, open-ended, suffix, 416) for cached and streamed files", async () => {
    const r1 = await request(port, "/range.bin", { headers: { Range: "bytes=0-3" } });
    assert.equal(r1.status, 206);
    assert.equal(r1.body.toString(), "0123");
    assert.equal(r1.headers["content-range"], "bytes 0-3/10");

    const r2 = await request(port, "/range.bin", { headers: { Range: "bytes=6-" } });
    assert.equal(r2.status, 206);
    assert.equal(r2.body.toString(), "6789");

    const r3 = await request(port, "/range.bin", { headers: { Range: "bytes=-3" } });
    assert.equal(r3.status, 206);
    assert.equal(r3.body.toString(), "789");

    const r416 = await request(port, "/range.bin", { headers: { Range: "bytes=50-60" } });
    assert.equal(r416.status, 416);
    assert.equal(r416.headers["content-range"], "bytes */10");

    // Large file bypasses cache and streams Range slices accurately
    const big = await request(port, "/big.bin", { headers: { Range: "bytes=10-19" } });
    assert.equal(big.status, 206);
    assert.equal(big.body.length, 10);
    assert.equal(cache.has(path.join(tmpDir, "big.bin")), false);
  });

  it("invalidates cached entries on source edit (mtime/size change) and evicts deleted files", async () => {
    const mutPath = path.join(tmpDir, "mutable.txt");
    const first = await request(port, "/mutable.txt");
    assert.equal(first.status, 200);
    assert.equal(first.body.toString(), "v1");
    assert.equal(cache.has(mutPath), true);

    // Edit file content + bump mtime
    fs.writeFileSync(mutPath, "v2-updated", "utf8");
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(mutPath, future, future);

    const second = await request(port, "/mutable.txt");
    assert.equal(second.status, 200);
    assert.equal(second.body.toString(), "v2-updated");

    // Delete file -> evicts from cache and returns 404
    fs.unlinkSync(mutPath);
    const third = await request(port, "/mutable.txt");
    assert.equal(third.status, 404);
    assert.equal(cache.has(mutPath), false);
  });
});
