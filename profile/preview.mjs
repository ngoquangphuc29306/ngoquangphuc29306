import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
createServer(async (req, res) => {
  try {
    if (/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(req.url)) {
      const svg = await read(req.url.slice(9));
      res.setHeader("Content-Type", "image/svg+xml");
      return res.end(svg);
    }
    if (req.url !== "/") throw Error();
    const html = (await read("../README.md")).replace(/<source[^>]+>/g, "");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(`<!doctype html><title>PHUC · Profile preview</title>
<style>
body{margin:0;font:16px system-ui;background:#eee}
section{padding:24px;background:white}main{max-width:896px;margin:auto}
#dark{background:#0d1117;color:white}a{color:#bd2028}#dark a{color:#ff8585}
img{vertical-align:top}p{margin:12px 0}
</style>
<section id="light"><main>Light · <a href="#dark">View dark ↓</a>${html}</main></section>
<section id="dark"><main>Dark · <a href="#light">View light ↑</a>${html.replaceAll("-light.svg", "-dark.svg")}</main></section>`);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173/"));
