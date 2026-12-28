// Draws the list of games on the games page (games.html) from our games website, so the two show the same games in the same
// order: a card for each game, with its picture, its name and its line, that starts the game there.
// Run from the repo root after a game, a name or a picture changes there: node tools/games-list.js
//   node tools/games-list.js http://localhost:4200    from a games website that isn't the live one
// It writes the cards between the <!-- games:... --> markers and the number of games over them, and makes the pictures in
// assets/img/proper-eleven-games/cards/ (needs cwebp). Look at the page afterwards: which cards are bigger goes by how many
// games there are (the page's CSS, "The last rows have no gaps").
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const LIVE = "https://games.propereleven.com";
const from = (process.argv[2] || LIVE).replace(/\/$/, "");
const DIR = "assets/img/proper-eleven-games/cards";

const words = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">" };
const plain = (s) => s.replace(/&(?:amp|quot|#39|lt|gt);/g, (m) => words[m]);
const safe = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

async function get(address) {
  const r = await fetch(address);
  if (!r.ok) throw new Error(`${address} answers ${r.status}`);
  return r;
}

(async () => {
  const home = await (await get(`${from}/`)).text();
  // Every game with its name and line, from the search over them, and the order they're shown in, from their tiles.
  const about = new Map(JSON.parse(plain(home.match(/data-games="([^"]*)"/)[1])).map((g) => [g.path, g]));
  // The page has a tile for each game twice: in the list of them all, and in Continue playing, which hides those not played.
  const wall = home.match(/<ul class="[^"]*wall__grid[^"]*"[\s\S]*?<\/ul>/);
  if (!wall) throw new Error("no list of games on the home page");
  const tiles = [...wall[0].matchAll(/<li[^>]*class="(tile[^"]*)"[^>]*>([\s\S]*?)<\/li>/g)].map(([, kind, html]) => {
    const at = html.match(/href="(\/[a-z0-9-]+\/)#play"/)[1];
    return { ...about.get(at), at, slug: at.slice(1, -1), tall: /tile--tall/.test(kind), genre: (html.match(/tile__kind"[^>]*>([^<]*)</) || [])[1] };
  });
  if (tiles.length !== about.size || tiles.some((t) => !t.name)) throw new Error(`${tiles.length} tiles for ${about.size} games`);
  const talls = tiles.filter((t) => t.tall).length;

  // The cards that are two wide on some screen get the larger picture: see the page's CSS.
  const small = tiles.length - talls;
  const wide = new Set();
  const last = (n) => wide.add(tiles.length - n);
  if (small % 4 === 1) last(5);
  if (small % 4 === 2) [5, 6].forEach(last);
  if (small % 4 === 3) last(1);
  if (small % 3 === 1) [1, 4].forEach(last);
  if (small % 3 === 2) last(1);
  if (small % 2) last(1);

  fs.mkdirSync(DIR, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "games-list-"));
  const cards = await Promise.all(
    tiles.map(async (t, i) => {
      const [w, h] = t.tall ? [720, 1200] : wide.has(i) ? [960, 720] : [640, 480];
      const got = path.join(tmp, `${t.slug}.webp`);
      fs.writeFileSync(got, Buffer.from(await (await get(`${from}/img/${t.slug}/${t.tall ? "tall" : "card"}.webp`)).arrayBuffer()));
      execFileSync("cwebp", ["-quiet", "-q", "80", "-sharp_yuv", "-resize", String(w), String(h), got, "-o", `${DIR}/${t.slug}.webp`]);
      const img = `<img class="game__art" src="/${DIR}/${t.slug}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async" />`;
      const link = `<a class="game__link" href="${LIVE}${t.at}#play" aria-label="Play ${safe(t.name)}">`;
      const mark = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.6v10.8c0 .8.9 1.3 1.6.9l8.6-5.4c.6-.4.6-1.3 0-1.7L2.6.7C1.9.3 1 .8 1 1.6Z" fill="currentColor" /></svg>';
      const wait = (i % 4) * 0.07;
      const li = `<li class="game${t.tall ? " game--tall" : ""}" data-reveal${wait ? ` data-delay="${+wait.toFixed(2)}"` : ""}>`;
      const copy = t.tall
        ? `<span class="game__copy"><span class="game__kind">${safe(t.genre)}</span><span class="game__name">${safe(t.name)}</span><span class="game__line">${safe(t.line)}.</span><span class="game__play">${mark}Play</span></span>`
        : `<span class="game__copy"><span class="game__name">${safe(t.name)}</span><span class="game__more"><span class="game__line">${safe(t.line)}.</span></span></span><span class="game__go">${mark}</span>`;
      return `          ${li}\n            ${link}\n              ${img}\n              ${copy}\n            </a>\n          </li>`;
    }),
  );
  fs.rmSync(tmp, { recursive: true });
  for (const f of fs.readdirSync(DIR)) if (!tiles.some((t) => `${t.slug}.webp` === f)) fs.rmSync(path.join(DIR, f));

  const page = fs.readFileSync("games.html", "utf8");
  const [start, end] = ["<!-- games:start -->", "<!-- games:end -->"];
  if (!page.includes(start) || !page.includes(end)) throw new Error("no markers in games.html");
  const next =
    page.slice(0, page.indexOf(start) + start.length) + "\n" + cards.join("\n") + "\n          " + page.slice(page.indexOf(end));
  fs.writeFileSync("games.html", next.replace(/(<span data-count>)\d*(<\/span>)/g, `$1${tiles.length}$2`));
  const kb = tiles.reduce((n, t) => n + fs.statSync(`${DIR}/${t.slug}.webp`).size, 0) / 1024;
  console.log(`${tiles.length} games from ${from}, ${talls} of them tall, their pictures ${Math.round(kb)} KB in all`);
})().catch((e) => {
  console.error(`FAILED: ${e.message}`);
  process.exit(1);
});
