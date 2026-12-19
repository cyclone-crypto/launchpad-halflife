import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp4": "video/mp4" };
const PUBLIC = fileURLToPath(new URL("./public", import.meta.url));
createServer(async (req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { res.writeHead(400); res.end("bad request"); return; }
  if (path === "/") path = "/index.html";
  const file = resolve(PUBLIC, "." + path);
  if (file !== PUBLIC && !file.startsWith(PUBLIC + sep)) { res.writeHead(403); res.end("forbidden"); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(4175, () => console.log("HalfLife at http://localhost:4175"));
