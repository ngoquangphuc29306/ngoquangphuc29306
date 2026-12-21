import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import * as icons from "simple-icons";
import subset from "subset-font";
import cfg from "./config.json" with { type: "json" };

const local = (p) => new URL(p, import.meta.url);
await mkdir(local("cards/"), { recursive: true });
const font = await readFile(
  local(
    "../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2",
  ),
);
const mask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 640 640"><path d="${cfg.mask}"/></svg>`,
);
const portrait = await sharp(await readFile(local(cfg.photo)))
  .resize(320, 320)
  .composite([{ input: mask, blend: "dest-in" }])
  .png()
  .toBuffer();
const face = await sharp(portrait)
  .resize(40)
  .sharpen()
  .ensureAlpha()
  .raw()
  .toBuffer();
const range = (n) => Array.from({ length: n }, (_, i) => i);
const noise = (i) => Math.abs(Math.sin(i * 73 + 5) * 43758) % 1;
const levels = [
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
];
function example() {
  const days = range(365).map((i) => {
    const n = Math.floor(noise(i) ** 1.65 * 5);
    return {
      date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
      contributionCount: n,
      contributionLevel: levels[n],
    };
  });
  return {
    sample: true,
    days,
    total: days.reduce((s, d) => s + d.contributionCount, 0),
    commits: 320,
    prs: 28,
    issues: 12,
    stars: 48,
    repos: 22,
    languages: {
      Python: 42,
      TypeScript: 27,
      "C++": 13,
      JavaScript: 10,
      C: 5,
      Other: 3,
    },
  };
}
const data = await readFile(local("data/github.json"), "utf8").then(
  JSON.parse,
  (e) => {
    if (e.code !== "ENOENT") throw e;
    return example();
  },
);
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function wrap(s, n) {
  const lines = [""];
  for (const word of s.split(" ")) {
    if (lines.at(-1).length + word.length + 1 > n) lines.push(word);
    else lines[lines.length - 1] = (lines.at(-1) + " " + word).trim();
  }
  return lines;
}
const glyphs = {
  P: [30, 17, 17, 30, 16, 16, 16],
  H: [17, 17, 17, 31, 17, 17, 17],
  U: [17, 17, 17, 17, 17, 17, 14],
  C: [15, 16, 16, 16, 16, 16, 15],
};
const paths = {
  RAG: "M2 4h12v4H2zM2 12h7M2 17h6M19 18l4 4M20 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  LLMs: "M2 3h20v14H10l-6 5v-5H2zM6 8h12M6 12h8",
  pgvector: "M3 2v19h19M7 16L19 4M12 4h7v7M7 10h1M15 16h1",
  Codex: "M8 4L1 12l7 8M16 4l7 8-7 8M14 3l-4 18",
  LinkedIn: "M2 9h4v13H2zM2 2h4v4H2zM10 22V9h4v2Q22 5 22 15v7h-4v-7q0-5-4 0v7z",
  Email: "M2 4h20v16H2zM2 5l10 8L22 5",
};
const rows = [];
for (const theme of ["light", "dark"]) {
  const dark = theme === "dark";
  const [bg, border, ink, muted, ...red] = (
    dark
      ? "140A0B 2E1A1C FBF3EC A98F8B 24100F 5A0D12 9A1218 E1141A FF5A5E"
      : "FBF3EC EAD3CC 1E0B0C 7A5E5A F1E2DD F7C6BF F08A80 E1141A 9A0B10"
  )
    .split(" ")
    .map((c) => "#" + c);
  const accent = red[4];
  let body = "",
    chars = "";
  const add = (s) => (body += s);
  function text(x, y, s, size = 22, color = ink, align = "start") {
    chars += s;
    add(
      `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${align}">${escape(s)}</text>`,
    );
  }
  function group(effect, delay, draw) {
    add(`<g class="${effect}" style="animation-delay:${Math.round(delay)}ms">`);
    draw();
    add("</g>");
  }
  function box(x, y, w, h, c, r = 4, stroke = "none") {
    add(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}"/>`,
    );
  }
  function pixel(x, y, w, c, d, e = "pop") {
    add(
      `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${w < 11 ? 1.5 : 3}" fill="${c}" class="${e}" style="animation-delay:${Math.round(d)}ms"/>`,
    );
  }
  function logo(name, x, y, w) {
    const slug = name.toLowerCase().replace("++", "plusplus").replace("-", "");
    const icon = icons["si" + slug[0].toUpperCase() + slug.slice(1)];
    if (!icon && !paths[name]) throw Error("Missing logo " + name);
    add(
      `<path transform="translate(${x} ${y}) scale(${w / 24})" d="${icon?.path ?? paths[name]}" ${icon ? 'fill="' + ink + '"' : 'fill="none" stroke="' + ink + '" stroke-width="1.8"'}/>`,
    );
  }
  function heading(label, w = 1280, sample = false) {
    for (let i = 0; i < 4; i++)
      pixel(
        32 + (i % 2) * 13,
        29 + Math.floor(i / 2) * 13,
        11,
        red[i + 1],
        i * 75,
      );
    text(72, 52, label, 27);
    if (sample && data.sample)
      text(w - 30, 50, "Sample data", 18, muted, "end");
  }
  async function save(id, w, h, alt, url) {
    const bytes = await subset(font, chars, { targetFormat: "woff2" });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<style>
@font-face{font-family:Jet;src:url(data:font/woff2;base64,${bytes.toString("base64")}) format('woff2')}
text{font-family:Jet,monospace;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
[class]{transform-box:fill-box;transform-origin:center;animation:pop 12s ease both infinite}
.flip{animation-name:flip}.drop{animation-name:drop}.lit{animation-name:lit}.fade{animation-name:fade}
@keyframes pop{0%,83%,100%{transform:scale(0)}2%{transform:scale(1.12)}3%,81%{transform:scale(1)}}
@keyframes flip{0%,83%,100%{transform:scaleX(0)}4%,81%{transform:scaleX(1)}}
@keyframes drop{0%,83%,100%{opacity:0;transform:translateY(-45px)}3%,81%{opacity:1;transform:none}}
@keyframes fade{0%,83%,100%{opacity:0}3%,81%{opacity:1}}
@keyframes lit{0%,83%,100%{opacity:0}2%,81%{opacity:1}5%,10%{fill:${accent}}7%{fill:${dark ? "#ffcbbe" : red[2]}}}
}
</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${bg}" stroke="${border}" stroke-width="2"/>
${body}</svg>`;
    await writeFile(local(`cards/${id}-${theme}.svg`), svg);
    body = chars = "";
    if (dark) return;
    const width = w === 1280 ? 100 : w === 630 ? 49 : 23;
    const src = `profile/cards/${id}`;
    const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img width="${width}%" src="${src}-light.svg" alt="${escape(alt)}"></picture>`;
    rows.push(url ? `<a href="${escape(url)}">${picture}</a>` : picture);
  }

  const shades = (
    dark
      ? "391014 651117 98151A CC242A F34C50 FF8984 FFC4B7"
      : "F9D8D0 F8A69A F47770 E83939 B61219 810B10 48090C"
  ).split(" ");
  for (const i of range(1600)) {
    const x = i % 40,
      y = Math.floor(i / 40),
      value = face[i * 4];
    const shade = Math.min(6, Math.max(0, Math.floor((value - 24) / 30)));
    pixel(
      30 + x * 9,
      30 + y * 9,
      8,
      face[i * 4 + 3] < 128 ? red[0] : "#" + shades[dark ? shade : 6 - shade],
      (x + y) * 15,
    );
  }
  for (const i of range(31 * 7)) {
    const x = i % 31,
      y = Math.floor(i / 31),
      px = 444 + x * 26,
      py = 43 + y * 26;
    pixel(px, py, 23, red[Math.floor(noise(i) ** 4 * 2.4)], x * 11 + y * 15);
    const letter = cfg.name[Math.floor(x / 8)];
    if (x % 8 < 5 && glyphs[letter]?.[y] & (16 >> (x % 8)))
      pixel(px, py, 23, accent, 380 + x * 41 + y * 10, "lit");
  }
  wrap(cfg.role, 55).forEach((s, i) => text(444, 276 + i * 34, s, 24));
  pixel(445, 350, 16, red[3], 950);
  text(476, 366, cfg.location, 22, muted);
  await save(
    "header",
    1280,
    420,
    [cfg.name, cfg.role, cfg.location].join(" · "),
  );

  heading("git log --graph");
  let y = 105;
  cfg.about.forEach(([date, msg], i) => {
    const lines = wrap(msg, 68),
      height = lines.length * 29 + 27;
    if (i < cfg.about.length - 1)
      for (let j = 0; j < height; j += 8)
        pixel(41, y + j, 6, red[2], i * 340 + (j * 340) / height);
    pixel(35, y - 15, 18, i ? red[3] : accent, i * 340);
    group("fade", i * 340, () => {
      text(
        76,
        y,
        createHash("sha1").update(msg).digest("hex").slice(0, 7),
        20,
        accent,
      );
      text(1246, y, date, 19, muted, "end");
      lines.forEach((line, j) => text(190, y + j * 29, line, 21));
      if (!i) text(190, y + 29, "(HEAD -> main)", 18, accent);
    });
    y += height + (i ? 0 : 29);
  });
  await save(
    "about",
    1280,
    y - 12,
    cfg.about.map((a) => a.join(" ")).join(" / "),
  );

  heading("Tech stack");
  cfg.stack.forEach((name, i) => {
    const x = 34 + (i % 8) * 153,
      y = 82 + Math.floor(i / 8) * 152;
    group("flip", i * 85, () => {
      box(x, y, 139, 139, bg, 12, border);
      logo(name, x + 46, y + 27, 47);
      text(x + 69.5, y + 110, name, 18, ink, "middle");
    });
  });
  await save("stack", 1280, 404, cfg.stack.join(", "));

  const sample = data.sample ? "Sample data. " : "";
  heading("GitHub stats", 630, true);
  const counts = [data.commits, data.prs, data.issues, data.stars, data.repos];
  const keys = ["Commits", "PRs", "Issues", "Stars", "Repos"];
  counts.forEach((n, i) => {
    const x = 83 + 116 * i,
      h = Math.ceil((10 * Math.log1p(n)) / Math.log1p(Math.max(1, ...counts)));
    for (const j of range(10))
      for (const k of range(3)) {
        pixel(
          x - 29 + 20 * k,
          316 - j * 20,
          17,
          j < h ? red[1 + Math.floor(j / 3)] : red[0],
          i * 125 + j * 88 + k * 22,
          "drop",
        );
      }
    box(x - 30, 288 - h * 20, 60, 28, bg);
    group("fade", i * 125 + h * 88, () =>
      text(x, 311 - h * 20, n, 23, ink, "middle"),
    );
    text(x, 372, keys[i], 19, muted, "middle");
  });
  await save(
    "stats",
    630,
    408,
    sample + keys.map((key, i) => key + " " + counts[i]).join(", "),
  );

  heading("Languages", 630, true);
  const entries = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const sum = (arr) => arr.reduce((s, [, n]) => s + n, 0);
  const total = sum(entries);
  if (entries.length > 6)
    entries.splice(5, Infinity, ["Other", sum(entries.slice(5))]);
  const colors = [accent, red[3], red[2], red[1], muted, ink];
  let filled = 0,
    cumulative = 0;
  if (!total) text(32, 210, "No public language data");
  else
    entries.forEach(([key, n], j) => {
      cumulative += n;
      const end = Math.round((cumulative * 100) / total);
      pixel(325, 112 + j * 44, 19, colors[j], j * 140);
      text(356, 129 + j * 44, key, Math.min(19, 285 / key.length), ink);
      text(600, 129 + j * 44, end - filled + "%", 19, muted, "end");
      for (; filled < end; filled++)
        pixel(
          32 + (filled % 10) * 26,
          105 + Math.floor(filled / 10) * 26,
          23,
          colors[j],
          filled * 15,
        );
    });
  await save(
    "languages",
    630,
    408,
    sample +
      "Language share by bytes: " +
      entries
        .map(([k, n]) => k + " " + ((100 * n) / total).toFixed(1) + "%")
        .join(", "),
  );

  heading("Contribution streak", 1280, true);
  const days = data.days,
    offset = new Date(days[0].date).getUTCDay();
  let best = [],
    run = [];
  days.forEach((d, i) => {
    if (d.contributionCount) run.push(i);
    else if (i !== days.length - 1) run = [];
    if (run.length > best.length) best = run.slice();
  });
  const span = (a) =>
    a.length ? days[a[0]].date + " - " + days[a.at(-1)].date : "As of " + days.at(-1).date;
  const metrics = [
    ["Contributions", data.total, span([0, days.length - 1])],
    ["Current streak", run.length, span(run)],
    ["Longest streak", best.length, span(best)],
  ];
  metrics.forEach(([label, n, date], i) => {
    text(916, 96 + i * 77, label, 20, ink);
    text(1247, 96 + i * 77, n + (i ? "d" : ""), 25, accent, "end");
    text(916, 122 + i * 77, date, 18, muted);
  });
  days.forEach((day, i) => {
    const col = Math.floor((i + offset) / 7),
      x = 34 + 16 * col,
      y = 120 + ((i + offset) % 7) * 16;
    if (day.date.endsWith("-01") && col < 51)
      text(
        x,
        103,
        new Date(day.date).toLocaleString("en", {
          month: "short",
          timeZone: "UTC",
        }),
        16,
        muted,
      );
    pixel(x, y, 13, red[levels.indexOf(day.contributionLevel)], i * 2.4);
    const j = best.indexOf(i);
    if (j >= 0) pixel(x, y, 13, accent, 950 + (j * 850) / best.length, "lit");
  });
  text(34, 270, "Less", 17, muted);
  red.forEach((c, i) => pixel(88 + i * 20, 256, 15, c, i * 110));
  text(199, 270, "More", 17, muted);
  await save(
    "streak",
    1280,
    308,
    sample + metrics.map((a) => a.join(" ")).join(", "),
  );

  heading("Selected projects");
  for (const i of range(20))
    pixel(866 + i * 19, 32, 15, red[Math.floor(noise(i) * 5)], i * 70);
  await save("projects", 1280, 82, "Selected projects");
  for (const [i, p] of cfg.projects.entries()) {
    const repo = p.link.split("/").at(-1);
    text(30, 54, p.name, 33);
    text(599, 51, p.openWebsite ? new URL(p.website).hostname : repo, 19, muted, "end");
    wrap(p.summary ?? p.description, 42).forEach((line, j) =>
      text(30, 103 + j * 32, line, 22),
    );
    pixel(31, 205, 16, red[3], 180);
    text(59, 221, p.languages, 21, accent);
    let x = 30,
      y = 247;
    (p.highlights ?? p.tags).forEach((tag, j) => {
      const w = tag.length * 12 + 28;
      if (x + w > 607) {
        x = 30;
        y += 40;
      }
      group("flip", j * 115, () => {
        box(x, y, w, 39, red[0], 5);
        text(x + 14, y + 26, tag, 19);
      });
      x += w + 8;
    });
    await save(
      "project-" + (i + 1),
      630,
      316,
      p.name +
        " · " +
        repo +
        " · " +
        p.description +
        " " +
        p.languages +
        " · " +
        p.tags.join(", "),
      p.openWebsite ? p.website : p.link,
    );
  }
  for (const [i, p] of cfg.projects.entries()) {
    if (!p.website || p.openWebsite) continue;
    for (let j = 0; j < 4; j++)
      pixel(30 + j * 20, 31, 16, red[j + 1], j * 130);
    text(131, 47, p.name + " · Live demo", 22);
    for (const j of [0,1,2,4,5,6,8])
      pixel(568+j%3*10,24+Math.floor(j/3)*10,8,accent,j*55);
    await save("demo-" + (i + 1), 630, 78, p.name + " live demo", p.website);
  }
  for (const [label, url] of Object.entries(cfg.links)) {
    group("flip", 140, () => logo(label, 41, 27, 34));
    text(94, 52, label, 24);
    for (let i = 0; i < 3; i++)
      pixel(248 + i * 11, 40, 8, red[i + 1], 300 + i * 140);
    await save(label.toLowerCase(), 296, 88, label, url);
  }
  text(32, 59, "git push origin main", 23);
  for (const i of range(31))
    pixel(356 + 18 * i, 42, 15, red[1 + Math.floor(i / 8)], i * 44);
  group("fade", 1450, () =>
    text(1246, 59, "Everything up-to-date", 23, accent, "end"),
  );
  await save(
    "footer",
    1280,
    102,
    "git push origin main — Everything up-to-date",
  );
}
const groups = [];
for (let i = 0; i < rows.length;) {
  const count = rows[i].includes('width="49%"')
    ? 2
    : rows[i].includes('width="23%"')
      ? 4
      : 1;
  groups.push(
    '<p align="center">\n' + rows.slice(i, i + count).join("\n") + "\n</p>",
  );
  i += count;
}
await writeFile(local("../README.md"), groups.join("\n\n") + "\n");
