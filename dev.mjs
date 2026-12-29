import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

await import("./build.mjs");
const root = resolve(import.meta.dirname, "dist");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".txt": "text/plain" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const file = resolve(root, `.${decodeURIComponent(path.endsWith("/") ? `${path}index.html` : path)}`);
  if (!file.startsWith(root + sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const content = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" }).end(content);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") response.writeHead(404).end("Not found");
    else {
      console.error(error);
      response.writeHead(500).end("Unable to serve the requested file");
    }
  }
});
server.listen(Number(process.env.PORT || 4317), "127.0.0.1", () => console.log(`Branding preview: http://127.0.0.1:${server.address().port}`));
