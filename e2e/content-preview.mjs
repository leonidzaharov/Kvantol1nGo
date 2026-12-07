import { build } from "esbuild";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createServer } from "node:http";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const directory = await mkdtemp(path.join(tmpdir(), "kvanto-content-"));
await build({ entryPoints: ["e2e/fixtures/content-preview.tsx"], bundle: true, outfile: path.join(directory, "app.js"), platform: "browser", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' } });
const css = await postcss([tailwind()]).process(await readFile("src/app/globals.css", "utf8"), { from: path.resolve("src/app/globals.css") });
const server = createServer(async (request, response) => {
  if (request.url === "/globals.css") { response.setHeader("Content-Type", "text/css"); response.end(css.css); return; }
  if (request.url === "/app.js" || request.url === "/app.css") {
    response.setHeader("Content-Type", request.url.endsWith(".css") ? "text/css" : "text/javascript");
    response.end(await readFile(path.join(directory, request.url.slice(1)))); return;
  }
  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.end('<!doctype html><html lang="ru"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/globals.css"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');
});
server.listen(4187, "127.0.0.1");
async function close() { server.close(); await rm(directory, { recursive: true, force: true }); process.exit(); }
process.on("SIGINT", close);
process.on("SIGTERM", close);
