// Draws the Services hero's stack (services.html): four slabs of a system in a 2:1 isometric projection, with what
// sits on each, and writes the markup between the <!-- stack:... --> markers in services.html.
// Run from the repo root: node tools/services-stack.js
// Layer 1 is portals and apps, 2 workflows and approvals, 3 integrations and APIs, 4 data and hosting. The page's CSS
// places the layers and their names; it expects this viewBox and the node at (0, 0), 55.6% down each picture.
const S = 90; // half extent of a slab's top face, in slab units
const T = 12; // slab thickness
const VB = "-200 -150 400 270";

const P = (x, y, z = 0) => [x - y, (x + y) / 2 - z];
const f = (n) => +n.toFixed(1);
const pts = (arr) => arr.map(([a, b]) => `${f(a)},${f(b)}`).join(" ");
const poly = (arr, attrs) => `<polygon points="${pts(arr)}" ${attrs}/>`;
const pl = (arr, attrs) => `<polyline points="${pts(arr)}" ${attrs}/>`;
const ln = (a, b, attrs) => `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" ${attrs}/>`;
const down = ([a, b], t = T) => [a, b + t];

const EDGE = 'stroke="rgba(255,176,128,.5)" stroke-width="1" stroke-linejoin="round"';
const INK = 'stroke="rgba(243,238,230,.42)" stroke-width="2.2" stroke-linecap="round"';
const FLOW = 'stroke="rgba(255,138,61,.75)" stroke-width="1.3" stroke-linecap="round"';

// ---------- The slab every layer shares ----------
function slab() {
  const L = P(-S, S), F = P(S, S), R = P(S, -S), B = P(-S, -S);
  const out = [];
  out.push(poly([L, F, down(F), down(L)], 'fill="#0b0d15" fill-opacity=".94"'));
  out.push(poly([F, R, down(R), down(F)], 'fill="#131623" fill-opacity=".94"'));
  out.push(pl([down(L), down(F), down(R)], 'fill="none" stroke="rgba(255,90,31,.35)" stroke-width="1"'));
  // The top face is glass: clearer at the centre, so the beam shows through it, darker towards the edges.
  out.push(poly([B, R, F, L], 'fill="url(#v-top)"'));
  out.push(poly([B, R, F, L], 'fill="url(#v-shade)"'));
  const grid = [];
  for (let k = 1; k < 8; k++) {
    const v = -S + (k * 2 * S) / 8;
    grid.push(`M${f(P(v, -S)[0])} ${f(P(v, -S)[1])}L${f(P(v, S)[0])} ${f(P(v, S)[1])}`);
    grid.push(`M${f(P(-S, v)[0])} ${f(P(-S, v)[1])}L${f(P(S, v)[0])} ${f(P(S, v)[1])}`);
  }
  out.push(`<path d="${grid.join("")}" stroke="rgba(255,138,61,.09)" stroke-width=".8"/>`);
  out.push(pl([L, B, R], 'fill="none" stroke="rgba(255,196,160,.3)" stroke-width="1.1" stroke-linejoin="round"'));
  out.push(pl([L, F, R], 'fill="none" stroke="url(#v-edge)" stroke-width="6" stroke-opacity=".16" stroke-linejoin="round"'));
  out.push(pl([L, F, R], 'fill="none" stroke="url(#v-edge)" stroke-width="1.4" stroke-linejoin="round"'));
  out.push(ln(F, down(F), 'stroke="url(#v-edge)" stroke-width="1.2" stroke-opacity=".7"'));
  out.push(ln(L, down(L), 'stroke="rgba(255,196,160,.3)" stroke-width="1"'));
  out.push(ln(R, down(R), 'stroke="rgba(255,90,31,.4)" stroke-width="1"'));
  // The node where the beam passes through the layer.
  out.push('<ellipse rx="34" ry="17" fill="url(#v-glow)"/>');
  out.push('<ellipse rx="15" ry="7.5" fill="none" stroke="#ff8a3d" stroke-width="1.2"/>');
  out.push('<ellipse rx="4.6" ry="2.3" fill="#ffc581"/>');
  return out.join("");
}

// ---------- Pieces that sit on a slab ----------
function box(x0, x1, y0, y1, z0, h, lit = false) {
  const z1 = z0 + h;
  const top = [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
  const left = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
  const right = [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)];
  return [
    poly(left, `fill="#0d1018" ${EDGE}`),
    poly(right, `fill="#151926" ${EDGE}`),
    poly(top, lit ? 'fill="url(#v-lit)" stroke="#ffc581" stroke-width="1" stroke-linejoin="round"' : `fill="#1b2030" ${EDGE}`),
  ].join("");
}

// A standing screen in the plane y = const, facing front left. u runs along x, v up.
function panelY(y, x0, x1, z0, h, draw) {
  const corners = [P(x0, y, z0), P(x1, y, z0), P(x1, y, z0 + h), P(x0, y, z0 + h)];
  const at = (u, v) => P(x0 + u, y, z0 + v);
  return poly(corners, 'fill="#0c0f18" fill-opacity=".94" stroke="rgba(255,176,128,.6)" stroke-width="1.1" stroke-linejoin="round"') + draw(at, x1 - x0, h);
}

// A standing screen in the plane x = const, facing front right. u runs from its left edge (y1) towards y0.
function panelX(x, y0, y1, z0, h, draw) {
  const corners = [P(x, y1, z0), P(x, y0, z0), P(x, y0, z0 + h), P(x, y1, z0 + h)];
  const at = (u, v) => P(x, y1 - u, z0 + v);
  return poly(corners, 'fill="#0c0f18" fill-opacity=".96" stroke="rgba(255,176,128,.7)" stroke-width="1.1" stroke-linejoin="round"') + draw(at, y1 - y0, h);
}

function quad(at, u0, u1, v0, v1, attrs) {
  return poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], attrs);
}

function cylinder(cx, cy, r, h, lit = false) {
  const [x, y] = P(cx, cy);
  const rx = r * Math.SQRT2, ry = (r * Math.SQRT2) / 2;
  const body = `<path d="M${f(x - rx)} ${f(y)}V${f(y - h)}A${f(rx)} ${f(ry)} 0 0 1 ${f(x + rx)} ${f(y - h)}V${f(y)}A${f(rx)} ${f(ry)} 0 0 1 ${f(x - rx)} ${f(y)}Z" fill="#10131d" ${EDGE}/>`;
  const bands = [h / 3, (2 * h) / 3]
    .map((k) => `<path d="M${f(x - rx)} ${f(y - k)}A${f(rx)} ${f(ry)} 0 0 0 ${f(x + rx)} ${f(y - k)}" fill="none" stroke="rgba(255,176,128,.35)" stroke-width="1"/>`)
    .join("");
  const top = `<ellipse cx="${f(x)}" cy="${f(y - h)}" rx="${f(rx)}" ry="${f(ry)}" ${lit ? 'fill="url(#v-lit)" stroke="#ffc581"' : 'fill="#1d2232" stroke="rgba(255,176,128,.55)"'} stroke-width="1"/>`;
  return body + bands + top;
}

function arrowAlongX(xa, xb, y, z) {
  const a = P(xa, y, z), b = P(xb, y, z);
  const head = [P(xb - 7, y - 4, z), P(xb, y, z), P(xb - 7, y + 4, z)];
  return ln(a, b, FLOW) + pl(head, `fill="none" ${FLOW} stroke-linejoin="round"`);
}

// ---------- Layer 1: portals and apps ----------
function layer1() {
  const out = [];
  // A browser window standing at the back.
  out.push(
    panelY(-62, -78, 44, 0, 66, (at, w, h) => {
      const o = [];
      o.push(ln(at(0, h - 11), at(w, h - 11), 'stroke="rgba(255,176,128,.45)" stroke-width="1"'));
      for (let i = 0; i < 3; i++) {
        const [cx, cy] = at(7 + i * 6, h - 5.5);
        o.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="1.5" fill="rgba(243,238,230,.45)"/>`);
      }
      o.push(ln(at(10, h - 23), at(62, h - 23), INK));
      o.push(ln(at(10, h - 31), at(78, h - 31), 'stroke="rgba(243,238,230,.26)" stroke-width="2.2" stroke-linecap="round"'));
      o.push(ln(at(10, h - 39), at(52, h - 39), 'stroke="rgba(243,238,230,.26)" stroke-width="2.2" stroke-linecap="round"'));
      o.push(quad(at, 10, 40, 8, 16, 'fill="url(#v-lit)"'));
      o.push(quad(at, 84, w - 9, 9, h - 20, 'fill="rgba(255,138,61,.08)" stroke="rgba(255,176,128,.4)" stroke-width="1"'));
      return o.join("");
    })
  );
  // A phone standing in front of it, to the right of the node.
  out.push(
    panelX(56, -14, 12, 0, 54, (at, w, h) => {
      const o = [];
      o.push(ln(at(9, h - 5), at(17, h - 5), 'stroke="rgba(243,238,230,.5)" stroke-width="1.6" stroke-linecap="round"'));
      o.push(ln(at(5, h - 15), at(20, h - 15), INK));
      o.push(ln(at(5, h - 22), at(17, h - 22), 'stroke="rgba(243,238,230,.26)" stroke-width="2" stroke-linecap="round"'));
      o.push(ln(at(5, h - 29), at(19, h - 29), 'stroke="rgba(243,238,230,.26)" stroke-width="2" stroke-linecap="round"'));
      o.push(quad(at, 5, w - 5, 6, 12, 'fill="url(#v-lit)"'));
      return o.join("");
    })
  );
  return out.join("");
}

// ---------- Layer 2: workflows and approvals ----------
function layer2() {
  const out = [];
  // A record of who did what: rows lying on the right of the slab.
  [-66, -52, -38, -24].forEach((y, i) => {
    const a = P(22, y, 0.5), b = P(i === 1 ? 58 : 70, y, 0.5);
    out.push(`<circle cx="${f(P(14, y)[0])}" cy="${f(P(14, y)[1])}" r="2" fill="${i === 0 ? "#ff8a3d" : "rgba(243,238,230,.4)"}"/>`);
    out.push(ln(a, b, 'stroke="rgba(243,238,230,.3)" stroke-width="2" stroke-linecap="round"'));
  });
  // A case moving from desk to desk, approved at the end.
  const y = 58, z = 7;
  out.push(box(-82, -58, y - 12, y + 12, 0, z));
  out.push(arrowAlongX(-55, -42, y, z / 2));
  out.push(box(-40, -16, y - 12, y + 12, 0, z));
  out.push(arrowAlongX(-13, 0, y, z / 2));
  out.push(box(2, 26, y - 12, y + 12, 0, z, true));
  out.push(pl([P(9, y + 1, z), P(13, y + 5, z), P(20, y - 5, z)], 'fill="none" stroke="#160904" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'));
  return out.join("");
}

// ---------- Layer 3: integrations and APIs ----------
function layer3() {
  const out = [];
  const ports = [
    [0, -64, false],
    [64, 0, true],
    [-64, 0, false],
    [0, 64, true],
  ];
  ports.forEach(([x, y]) => {
    const end = P(x * 0.8, y * 0.8, 0.5);
    out.push(ln(P(x * 0.2, y * 0.2, 0.5), end, `${FLOW} stroke-dasharray="3 5"`));
  });
  ports.forEach(([x, y, lit]) => out.push(box(x - 10, x + 10, y - 10, y + 10, 0, 9, lit)));
  return out.join("");
}

// ---------- Layer 4: data and hosting ----------
function layer4() {
  const out = [];
  // Two servers stacked on the right.
  out.push(box(30, 72, -64, -40, 0, 14));
  out.push(box(30, 72, -64, -40, 16, 14));
  [7, 23].forEach((z) => out.push(ln(P(40, -40, z), P(64, -40, z), 'stroke="rgba(243,238,230,.35)" stroke-width="1.6" stroke-linecap="round"')));
  [7, 23].forEach((z, i) => {
    const [cx, cy] = P(72, -47, z);
    out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="1.8" fill="${i ? "#ffc581" : "#ff8a3d"}"/>`);
  });
  // Databases on the left, back to front.
  out.push(cylinder(-66, 46, 11, 24));
  out.push(cylinder(-38, 58, 11, 24, true));
  out.push(cylinder(-8, 68, 11, 24));
  return out.join("");
}

const defs = `<svg class="v-defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="v-top">
      <stop offset="0" stop-color="#1c2131" stop-opacity=".3"/>
      <stop offset=".32" stop-color="#1c2131" stop-opacity=".5"/>
      <stop offset="1" stop-color="#0e111a" stop-opacity=".88"/>
    </radialGradient>
    <linearGradient id="v-shade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3a3f55" stop-opacity=".22"/>
      <stop offset="1" stop-color="#000" stop-opacity=".18"/>
    </linearGradient>
    <linearGradient id="v-edge" gradientUnits="userSpaceOnUse" x1="-180" y1="0" x2="180" y2="0">
      <stop offset="0" stop-color="#ffc581"/>
      <stop offset=".5" stop-color="#ff8a3d"/>
      <stop offset="1" stop-color="#ff5a1f"/>
    </linearGradient>
    <linearGradient id="v-lit" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffc581"/>
      <stop offset="1" stop-color="#ff5a1f"/>
    </linearGradient>
    <radialGradient id="v-glow">
      <stop offset="0" stop-color="#ff8a3d" stop-opacity=".55"/>
      <stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/>
    </radialGradient>
    <g id="v-slab">${slab()}</g>
  </defs>
</svg>`;

const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "..", "services.html");
let html = fs.readFileSync(file, "utf8");
const parts = { defs, 1: layer1(), 2: layer2(), 3: layer3(), 4: layer4() };
for (const [key, body] of Object.entries(parts)) {
  const open = `<!-- stack:${key} -->`, close = `<!-- /stack:${key} -->`;
  const a = html.indexOf(open), b = html.indexOf(close);
  if (a < 0 || b < a) throw new Error(`services.html has no ${open} ... ${close}`);
  const svg = key === "defs" ? body : `<svg viewBox="${VB}" aria-hidden="true" focusable="false"><use href="#v-slab"/>${body}</svg>`;
  html = html.slice(0, a + open.length) + svg + html.slice(b);
}
fs.writeFileSync(file, html);
console.log("services.html: stack redrawn");
