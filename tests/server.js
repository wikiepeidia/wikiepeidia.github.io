// Lightweight, silent static file server for Playwright tests (in-memory cache for small files, Range support for video, zero log spam).
const http = require("http");
const fs = require("fs");
const path = require("path");

const DEFAULT_ROOT = path.resolve(__dirname, "..");
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT) || 4173;
const MAX_CACHE_BYTES = 2 * 1024 * 1024; // cache everything except multi-MB videos so OneDrive/AV never stalls requests
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

const createResolver = (rootDir) => {
  const root = path.resolve(rootDir);
  return (urlPath) => {
    let clean;
    try { clean = decodeURIComponent(String(urlPath || "/").split("?")[0]); } catch { return null; }
    const full = path.resolve(root, "." + clean);
    if (full !== root && !full.startsWith(root + path.sep)) return null;
    return full;
  };
};

const createStaticServer = (rootDir = DEFAULT_ROOT, { maxCacheBytes = MAX_CACHE_BYTES } = {}) => {
  const resolvePath = createResolver(rootDir);
  const cache = new Map();

  const loadMeta = (file, cb) => {
    fs.stat(file, (err, stat) => {
      if (err) { cache.delete(file); return cb(err); }
      if (stat.isDirectory()) return loadMeta(path.join(file, "index.html"), cb);
      if (!stat.isFile()) { cache.delete(file); return cb(new Error("not-file")); }
      const hit = cache.get(file);
      if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) return cb(null, hit);
      const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
      if (stat.size <= maxCacheBytes) {
        return fs.readFile(file, (rerr, buf) => {
          if (rerr) { cache.delete(file); return cb(rerr); }
          const entry = { file, size: buf.length, mtimeMs: stat.mtimeMs, type, buf };
          cache.set(file, entry);
          cb(null, entry);
        });
      }
      cache.delete(file);
      cb(null, { file, size: stat.size, mtimeMs: stat.mtimeMs, type, buf: null });
    });
  };

  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405).end();
      return;
    }
    const target = resolvePath(req.url || "/");
    if (!target) { res.writeHead(403).end(); return; }

    loadMeta(target, (err, entry) => {
      if (err) { res.writeHead(404).end(); return; }
      const headers = { "Content-Type": entry.type, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
      const range = req.headers.range;

      let start = 0, end = entry.size - 1, status = 200;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (m && (m[1] || m[2])) {
          start = m[1] ? Number(m[1]) : Math.max(0, entry.size - Number(m[2]));
          end = m[2] && m[1] ? Math.min(Number(m[2]), entry.size - 1) : entry.size - 1;
          if (start > end || start >= entry.size) {
            res.writeHead(416, { "Content-Range": `bytes */${entry.size}` }).end();
            return;
          }
          status = 206;
          headers["Content-Range"] = `bytes ${start}-${end}/${entry.size}`;
        }
      }
      headers["Content-Length"] = entry.size === 0 ? 0 : Math.max(0, end - start + 1);
      res.writeHead(status, headers);
      if (req.method === "HEAD" || entry.size === 0) { res.end(); return; }
      if (entry.buf) { res.end(status === 206 ? entry.buf.subarray(start, end + 1) : entry.buf); return; }

      const stream = fs.createReadStream(entry.file, { start, end });
      stream.on("error", () => res.destroy());
      res.on("close", () => stream.destroy());
      stream.pipe(res);
    });
  });

  server.on("clientError", (_, sock) => sock.destroy());
  return { server, cache, resolvePath };
};

if (require.main === module) {
  const { server } = createStaticServer(DEFAULT_ROOT);
  server.listen(PORT, HOST);
}

module.exports = { MIME, createResolver, createStaticServer };
