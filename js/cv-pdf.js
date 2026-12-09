/* Fives Dev CV Builder: direct PDF writer for phones.
   Phone browsers add their own headers/footers and shrink the page when printing, so on phones we build the PDF file ourselves from the
   same measured layout used for desktop printing: real text, embedded fonts (Inter, Poppins, Tinos: all open-licence), clickable links.
   No libraries, no network calls apart from loading the small font files from this site. */
(() => {
'use strict';
const PW = 595.28, PH = 841.89, PX = 0.75;                      // A4 in points; 1 CSS px = 0.75pt
const f2 = n => (Math.round(n * 100) / 100).toString();
const WIN = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
const REV = {}; WIN.forEach((u, i) => { if (u) REV[u] = 0x80 + i; });
const code = ch => { const c = ch.charCodeAt(0); if (c === 0x2009 || c === 0x202F || c === 0xA0) return 32; if (c < 128 || (c >= 0xA0 && c <= 0xFF)) return c; return REV[c] || 63; };
const bytesOf = s => Array.from(s, code);
const pdfStr = s => '(' + bytesOf(s).map(c => c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : (c < 32 || c > 126 ? '\\' + c.toString(8).padStart(3, '0') : String.fromCharCode(c))).join('') + ')';
const col = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0] / 255, g: p[1] / 255, b: p[2] / 255, a: p.length > 3 ? p[3] : 1 }; };
const rgb = c => `${f2(c.r)} ${f2(c.g)} ${f2(c.b)}`;
const gold = { r: 0xF2 / 255, g: 0xB7 / 255, b: 0x05 / 255, a: 1 };
let META = null; const FILES = {};
async function fontMeta(base) { if (!META) { const r = await fetch(base + 'fonts.json'); if (!r.ok) throw new Error('fonts.json'); META = await r.json(); } return META; }

/* ---- which PDF font matches the style the browser used ---- */
function pickFont(cs) {
  const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase(), w = parseInt(cs.fontWeight, 10) || 400, it = /italic|oblique/.test(cs.fontStyle);
  if (/poppins/.test(fam)) return { key: 'poppins-' + (w <= 600 ? 600 : w < 750 ? 700 : 800), shear: it };
  if (/georgia|times|serif|cambria|garamond/.test(fam) && !/sans/.test(fam)) { if (w >= 600) return { key: 'tinos-700', shear: it }; return { key: it ? 'tinos-400i' : 'tinos-400', shear: false }; }
  if (/mono|consolas|courier|menlo/.test(fam)) return { key: w >= 600 ? 'Courier-Bold' : 'Courier', shear: it, std: true };
  return { key: 'inter-' + (w <= 400 ? 400 : w <= 500 ? 500 : w <= 600 ? 600 : 700), shear: it };
}
function tw(M, key, text, size) {   // natural width in px
  if (key.startsWith('Courier')) return text.length * 0.6 * size;
  const w = M[key].w; let s = 0; for (const ch of text) { const c = code(ch); s += w[c - 32] || 0; } return s * size / 1000;
}

/* ---- collect everything to draw (coordinates in px, relative to the top-left of the CV) ---- */
function collect(cv, tpl, M) {
  const R0 = cv.getBoundingClientRect(), X0 = R0.left, Y0 = R0.top, ops = { fill: [], line: [], dot: [], text: [] };
  const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left - X0, y: r.top - Y0, w: r.width, h: r.height }; };
  const all = [cv, ...cv.querySelectorAll('*')];
  const rad = (v, w, h) => { if (!v) return 0; const s = v.split(' ')[0]; let r = s.endsWith('%') ? parseFloat(s) / 100 * Math.min(w, h) : parseFloat(s); return Math.min(isFinite(r) ? r : 0, Math.min(w, h) / 2); };
  all.forEach(el => {
    const cs = getComputedStyle(el); if (cs.display === 'none') return; const r = rect(el); if (r.w < 0.5 || r.h < 0.5) return;
    const bg = col(cs.backgroundColor);
    if (bg && bg.a > 0) ops.fill.push({ ...r, c: bg, rad: [rad(cs.borderTopLeftRadius, r.w, r.h), rad(cs.borderTopRightRadius, r.w, r.h), rad(cs.borderBottomRightRadius, r.w, r.h), rad(cs.borderBottomLeftRadius, r.w, r.h)] });
    [['Top', 0], ['Right', 1], ['Bottom', 2], ['Left', 3]].forEach(([s, i]) => {
      const bw = parseFloat(cs['border' + s + 'Width']), st = cs['border' + s + 'Style'], c = col(cs['border' + s + 'Color']); if (!(bw > 0) || st === 'none' || st === 'hidden' || !c || c.a === 0) return;
      const x = r.x, y = r.y, w = r.w, h = r.h;
      if (st === 'dashed' || st === 'dotted') { const pts = [[x, y + bw / 2, x + w, y + bw / 2], [x + w - bw / 2, y, x + w - bw / 2, y + h], [x, y + h - bw / 2, x + w, y + h - bw / 2], [x + bw / 2, y, x + bw / 2, y + h]][i]; ops.line.push({ p: pts, w: bw, c, dash: true }); return; }
      const t = st === 'double' ? bw / 3 : bw, boxes = [[x, y, w, t], [x + w - t, y, t, h], [x, y + h - t, w, t], [x, y, t, h]][i], two = st === 'double' ? [[x, y + bw - t, w, t], [x + w - bw, y, t, h], [x, y + h - bw, w, t], [x + bw - t, y, t, h]][i] : null;
      [boxes, two].filter(Boolean).forEach(b => ops.fill.push({ x: b[0], y: b[1], w: b[2], h: b[3], c, rad: [0, 0, 0, 0] }));
    });
  });
  /* text */
  const walker = document.createTreeWalker(cv, NodeFilter.SHOW_TEXT), nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  const textRect = n => { const raw = n.nodeValue, s = raw.search(/\S/); if (s < 0) return null; const e = raw.length - raw.match(/\s*$/)[0].length, rg = document.createRange(); rg.setStart(n, s); rg.setEnd(n, e); const b = rg.getBoundingClientRect(); if (b.width < 0.1) return null; return { x: b.left - X0, y: b.top - Y0, w: b.width, h: b.height, text: raw.slice(s, e).replace(/\s+/g, ' ') }; };
  const addText = (r, cs, text, over) => {
    const f = pickFont(cs), size = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, color = over && over.color || col(cs.color) || { r: 0, g: 0, b: 0 };
    let t = text; if (cs.textTransform === 'uppercase') t = t.toUpperCase(); else if (cs.textTransform === 'lowercase') t = t.toLowerCase();
    const nat = tw(M, f.key, t, size) + ls * t.length; let tz = nat > 0 ? r.w / nat * 100 : 100; tz = Math.max(78, Math.min(128, tz)); if (Math.abs(tz - 100) < 1.5) tz = 100;
    const meta = M[f.key] || { asc: 905, desc: -212 }, asc = (f.std ? 850 : meta.asc) / 1000 * size, content = ((f.std ? 850 : meta.asc) + Math.abs(f.std ? 200 : meta.desc)) / 1000 * size;
    return { x: r.x, base: r.y + (r.h - content) / 2 + asc, size, key: f.key, shear: f.shear, color, text: t, ls, tz, w: r.w, h: r.h, nat };
  };
  const lineText = {};
  nodes.forEach(n => {
    const p = n.parentElement; if (!p || p.closest('script,style')) return; const cs = getComputedStyle(p); if (cs.display === 'none') return;
    const r = textRect(n); if (!r) return; const op = addText(r, cs, r.text); op.el = p;
    if (p.closest('.contact')) { const t = r.text; if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) op.link = 'mailto:' + t; else if (/^\+?[\d\s()-]{7,}$/.test(t)) op.link = 'tel:' + t.replace(/[^\d+]/g, ''); else if (/^(https?:\/\/|www\.|[\w-]+\.(com|co\.za|org|net|io|me|dev|app)\b)/i.test(t)) op.link = /^https?:/i.test(t) ? t : 'https://' + t.replace(/^www\./i, 'www.'); }
    ops.text.push(op); (lineText[p.tagName + (p.className || '')] = lineText[p.tagName + (p.className || '')] || []).push(op);
  });
  /* bullets (list markers are not part of the DOM) */
  cv.querySelectorAll('ul.bul > li').forEach(li => { const n = (() => { const w = document.createTreeWalker(li, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (w.currentNode.nodeValue.trim()) return w.currentNode; } return null; })(); if (!n) return; const tr = textRect(n), cs = getComputedStyle(li), size = parseFloat(cs.fontSize), c = col(cs.color) || { r: 0, g: 0, b: 0 }, lr = rect(li);
    ops.dot.push({ cx: lr.x - 0.72 * size, cy: tr.y + tr.h / 2 + 0.5, r: Math.max(1.7, size * 0.155), c }); });
  /* decorations drawn by CSS ::before / ::after in the templates */
  const firstText = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const r = textRect(w.currentNode); if (r) return r; } return null; };
  const H = (tag, n) => [...cv.querySelectorAll(tag)];
    const pseudoText = (el, tr, content, pc) => { const cs = getComputedStyle(el), f = pickFont(cs), size = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, w = tw(M, f.key, content, size) + ls * content.length;
    const o = addText({ x: tr.x - w, y: tr.y, w, h: tr.h }, cs, content, { color: pc }); ops.text.push(o); };
  if (tpl === 'modern') H('h2').forEach(h => { const r = rect(h); ops.fill.push({ x: r.x, y: r.y + r.h / 2 - 1.5, w: 18, h: 3, c: gold, rad: [0, 0, 0, 0] }); });
  if (tpl === 'elegant') H('h2').forEach(h => { const r = rect(h), t = firstText(h); if (!t) return; const c = col('rgb(199, 212, 206)'), y = r.y + r.h / 2 - 0.5; ops.fill.push({ x: r.x, y, w: Math.max(0, t.x - 12 - r.x), h: 1, c, rad: [0, 0, 0, 0] }, { x: t.x + t.w + 12, y, w: Math.max(0, r.x + r.w - (t.x + t.w + 12)), h: 1, c, rad: [0, 0, 0, 0] }); });
  if (tpl === 'corp') cv.querySelectorAll('.cv-main .sec').forEach(s => { const r = rect(s), cs = getComputedStyle(s); if (cs.display === 'none') return; ops.dot.push({ cx: r.x + 2 - 6 + 5, cy: r.y + 3 + 5, r: 5, c: col('rgb(18, 74, 61)') }); });
  if (tpl === 'tech') { H('h1').forEach(h => { const t = firstText(h); if (t) pseudoText(h, t, '> ', col('rgb(127, 209, 180)')); }); H('h2').forEach(h => { const t = firstText(h); if (t) pseudoText(h, t, '// ', col('rgb(185, 134, 0)')); }); }
  if (tpl === 'pmin') { H('h2').forEach((h, i) => { const t = firstText(h); if (t) pseudoText(h, t, String(i + 1).padStart(2, '0') + '  ', col('rgb(185, 134, 0)')); }); H('h1').forEach(h => { const t = firstText(h), op = ops.text.find(o => o.el === h); if (t && op) ops.fill.push({ x: t.x + t.w + 10, y: op.base - 11, w: 11, h: 11, c: gold, rad: [0, 0, 0, 0] }); }); }
  if (tpl === 'classic' || tpl === 'minimal') cv.querySelectorAll('.chips').forEach(ul => { const lis = [...ul.children]; lis.forEach((li, i) => { if (i === lis.length - 1) return; const t = firstText(li); if (!t) return; const cs = getComputedStyle(li), f = pickFont(cs), size = parseFloat(cs.fontSize), txt = tpl === 'classic' ? ', ' : ' ·', c = tpl === 'classic' ? col(cs.color) : col('rgb(170, 170, 170)'), w = tw(M, f.key, txt, size);
    ops.text.push(addText({ x: t.x + t.w, y: t.y, w, h: t.h }, cs, txt, { color: c })); }); });
  return ops;
}

/* ---- PDF assembly ---- */
class PDF {
  constructor() { this.parts = []; this.len = 0; this.offs = []; }
  raw(s) { const b = typeof s === 'string' ? Uint8Array.from(s, c => c.charCodeAt(0) & 255) : s; this.parts.push(b); this.len += b.length; }
  obj(n, body) { this.offs[n] = this.len; this.raw(n + ' 0 obj\n'); this.raw(body); this.raw('\nendobj\n'); }
  stream(n, dict, data) { this.offs[n] = this.len; this.raw(n + ' 0 obj\n<< ' + dict + ' /Length ' + data.length + ' >>\nstream\n'); this.raw(data); this.raw('\nendstream\nendobj\n'); }
}
async function build({ cv, pages, tpl, title, topc, base }) {
  const M = await fontMeta(base), ops = collect(cv, tpl, M);
  const brandFonts = ['poppins-600', 'poppins-700', 'inter-700'];
  const used = new Set([...ops.text.map(o => o.key), ...brandFonts]);
  for (const k of used) if (!k.startsWith('Courier') && !FILES[k]) { const r = await fetch(base + k + '.ttf'); if (!r.ok) throw new Error('font ' + k); FILES[k] = new Uint8Array(await r.arrayBuffer()); }
  const keys = [...used], pdf = new PDF(), fid = {}, gs = {}, enc = new TextEncoder();
  let next = 1; const catalog = next++, pagesObj = next++, info = next++;
  const fontObj = {}; keys.forEach((k, i) => { fid[k] = 'F' + (i + 1); fontObj[k] = next++; if (!k.startsWith('Courier')) { fontObj[k + ':d'] = next++; fontObj[k + ':f'] = next++; } });
  const pageObjs = pages.map(() => ({ page: next++, content: next++ }));
  const annotIds = []; const pageAnnots = pages.map(() => []);
  /* build content per page */
  const W = PW, tk = (name, key) => name;
  const contents = pages.map(([a, b], pi) => {
    const top = pi ? topc : 0, hpx = b - a, out = [];
    const X = x => f2(x * PX), Y = y => f2(PH - (top + (y - a)) * PX);
    const alpha = c => { if (c.a >= 0.999) return ''; const k = Math.round(c.a * 100); gs[k] = gs[k] || ('G' + k); return `/${gs[k]} gs `; };
    const rr = (x, y, w, h, r) => {
      const [tl, tr, br, bl] = r, k = 0.5523, P = (px, py) => X(px) + ' ' + Y(py);
      if (!tl && !tr && !br && !bl) return `${X(x)} ${Y(y + h)} ${f2(w * PX)} ${f2(h * PX)} re`;
      return `${P(x + tl, y)} m ${P(x + w - tr, y)} l ${P(x + w - tr + tr * k, y)} ${P(x + w, y + tr - tr * k)} ${P(x + w, y + tr)} c ${P(x + w, y + h - br)} l ${P(x + w, y + h - br + br * k)} ${P(x + w - br + br * k, y + h)} ${P(x + w - br, y + h)} c ${P(x + bl, y + h)} l ${P(x + bl - bl * k, y + h)} ${P(x, y + h - bl + bl * k)} ${P(x, y + h - bl)} c ${P(x, y + tl)} l ${P(x, y + tl - tl * k)} ${P(x + tl - tl * k, y)} ${P(x + tl, y)} c h`;
    };
    const dotPath = (cx, cy, r) => { const k = 0.5523 * r, P = (px, py) => X(px) + ' ' + Y(py); return `${P(cx + r, cy)} m ${P(cx + r, cy + k)} ${P(cx + k, cy + r)} ${P(cx, cy + r)} c ${P(cx - k, cy + r)} ${P(cx - r, cy + k)} ${P(cx - r, cy)} c ${P(cx - r, cy - k)} ${P(cx - k, cy - r)} ${P(cx, cy - r)} c ${P(cx + k, cy - r)} ${P(cx + r, cy - k)} ${P(cx + r, cy)} c h`; };
    /* full-height side panels of the two sidebar templates */
    const pageTop = top, full = (x, w, c) => out.push(`q ${rgb(c)} rg ${f2(x * PX)} 0 ${f2(w * PX)} ${f2(PH)} re f Q`);
    if (tpl === 'sidebar') full(0, 250, col('rgb(18, 74, 61)')); if (tpl === 'corp') full(564, 230, col('rgb(238, 243, 240)'));
    /* clip to this page's slice of the CV */
    out.push(`q ${X(0)} ${Y(b)} ${f2(794 * PX)} ${f2(hpx * PX)} re W n`);
    ops.fill.forEach(f => { if (f.y + f.h < a || f.y > b) return; out.push(`q ${alpha(f.c)}${rgb(f.c)} rg ${rr(f.x, f.y, f.w, f.h, f.rad)} f Q`); });
    ops.line.forEach(l => { const [x1, y1, x2, y2] = l.p; if (Math.max(y1, y2) < a || Math.min(y1, y2) > b) return; out.push(`q ${rgb(l.c)} RG ${f2(l.w * PX)} w [${f2(3 * PX)} ${f2(2.2 * PX)}] 0 d ${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S Q`); });
    ops.dot.forEach(d => { if (d.cy < a || d.cy >= b) return; out.push(`q ${rgb(d.c)} rg ${dotPath(d.cx, d.cy, d.r)} f Q`); });
    ops.text.forEach(t => { const cy = t.base - t.size * 0.3; if (cy < a || cy >= b) return;
      const x = X(t.x), y = Y(t.base), shear = t.shear ? 0.2 : 0;
      out.push(`BT /${fid[t.key]} ${f2(t.size * PX)} Tf ${rgb(t.color)} rg ${f2(t.ls * PX)} Tc ${f2(t.tz)} Tz 1 0 ${shear} 1 ${x} ${y} Tm ${pdfStr(t.text)} Tj ET`);
      if (t.link) pageAnnots[pi].push({ r: [t.x * PX, PH - (top + (t.base - a + t.size * 0.25)) * PX, (t.x + t.w) * PX, PH - (top + (t.base - a - t.size * 0.85)) * PX], uri: t.link }); });
    out.push('Q');
    /* "Powered by Fives Dev" mark, bottom-right of every page, clickable */
    const sz = 7 * 1, w1 = tw(M, 'poppins-600', 'Powered by ', sz), w2 = tw(M, 'poppins-700', 'Fives Dev', sz), logo = 10.5, gap = 3.75, total = logo + gap + w1 + w2, xr = PW - 25.51, x0 = xr - total, yb = 14.17, mid = yb + logo / 2;
    out.push(`q ${rgb({ r: 18 / 255, g: 74 / 255, b: 61 / 255 })} rg ${rr0(x0, yb, logo, logo, 2.25)} f Q`);
    const lw = tw(M, 'inter-700', '<5>', 4.5) - 0.3 * 3;
    out.push(`BT /${fid['inter-700']} 4.5 Tf ${rgb(gold)} rg -0.3 Tc 100 Tz 1 0 0 1 ${f2(x0 + (logo - lw) / 2)} ${f2(mid - 1.5)} Tm ${pdfStr('<5>')} Tj ET`);
    out.push(`BT /${fid['poppins-600']} ${sz} Tf 0.42 0.47 0.45 rg 0 Tc 100 Tz 1 0 0 1 ${f2(x0 + logo + gap)} ${f2(mid - 2.4)} Tm ${pdfStr('Powered by ')} Tj ET`);
    out.push(`BT /${fid['poppins-700']} ${sz} Tf 0.07 0.29 0.24 rg 0 Tc 100 Tz 1 0 0 1 ${f2(x0 + logo + gap + w1)} ${f2(mid - 2.4)} Tm ${pdfStr('Fives Dev')} Tj ET`);
    pageAnnots[pi].push({ r: [x0 - 2, yb - 2, xr + 2, yb + logo + 2], uri: 'https://fivesdev.co.za/' });
    return out.join('\n');
  });
  function rr0(x, y, w, h, r) { const k = 0.5523 * r, g = (a, b) => f2(a) + ' ' + f2(b); return `${g(x + r, y)} m ${g(x + w - r, y)} l ${g(x + w - r + k, y)} ${g(x + w, y + r - k)} ${g(x + w, y + r)} c ${g(x + w, y + h - r)} l ${g(x + w, y + h - r + k)} ${g(x + w - r + k, y + h)} ${g(x + w - r, y + h)} c ${g(x + r, y + h)} l ${g(x + r - k, y + h)} ${g(x, y + h - r + k)} ${g(x, y + h - r)} c ${g(x, y + r)} l ${g(x, y + r - k)} ${g(x + r - k, y)} ${g(x + r, y)} c h`; }
  /* write objects */
  pdf.raw('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const gsIds = {}; Object.keys(gs).forEach(k => gsIds[k] = next++);
  const annotObjs = pageAnnots.map(l => l.map(() => next++));
  const fontRes = keys.map(k => `/${fid[k]} ${fontObj[k]} 0 R`).join(' '), gsRes = Object.keys(gs).map(k => `/${gs[k]} ${gsIds[k]} 0 R`).join(' ');
  pdf.obj(catalog, `<< /Type /Catalog /Pages ${pagesObj} 0 R /ViewerPreferences << /DisplayDocTitle true >> /Lang (en-ZA) >>`);
  pdf.obj(pagesObj, `<< /Type /Pages /Kids [${pageObjs.map(p => p.page + ' 0 R').join(' ')}] /Count ${pages.length} >>`);
  pdf.obj(info, `<< /Title ${pdfStr(title)} /Producer (Fives Dev CV Builder) /Creator (https://fivesdev.co.za/) >>`);
  keys.forEach(k => {
    if (k.startsWith('Courier')) { pdf.obj(fontObj[k], `<< /Type /Font /Subtype /Type1 /BaseFont /${k} /Encoding /WinAnsiEncoding >>`); return; }
    const m = M[k], name = 'FVDEVA+' + m.name, file = FILES[k];
    pdf.obj(fontObj[k], `<< /Type /Font /Subtype /TrueType /BaseFont /${name} /FirstChar 32 /LastChar 255 /Widths [${m.w.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${fontObj[k + ':d']} 0 R >>`);
    pdf.obj(fontObj[k + ':d'], `<< /Type /FontDescriptor /FontName /${name} /Flags ${m.italic ? 96 : 32} /FontBBox [${m.bbox.join(' ')}] /ItalicAngle ${m.italic} /Ascent ${m.asc} /Descent ${m.desc} /CapHeight ${m.cap} /StemV 90 /FontFile2 ${fontObj[k + ':f']} 0 R >>`);
    pdf.stream(fontObj[k + ':f'], `/Length1 ${file.length}`, file);
  });
  Object.keys(gs).forEach(k => pdf.obj(gsIds[k], `<< /Type /ExtGState /ca ${(k / 100).toFixed(2)} /CA ${(k / 100).toFixed(2)} >>`));
  pages.forEach((_, i) => {
    const { page, content } = pageObjs[i];
    pageAnnots[i].forEach((a, j) => pdf.obj(annotObjs[i][j], `<< /Type /Annot /Subtype /Link /Rect [${a.r.map(f2).join(' ')}] /Border [0 0 0] /A << /S /URI /URI ${pdfStr(a.uri)} >> >>`));
    pdf.obj(page, `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << ${fontRes} >> ${gsRes ? `/ExtGState << ${gsRes} >>` : ''} >> /Contents ${content} 0 R /Annots [${annotObjs[i].map(n => n + ' 0 R').join(' ')}] >>`);
    pdf.stream(content, '', Uint8Array.from(contents[i], c => c.charCodeAt(0) & 255));
  });
  const xref = pdf.len, count = next;
  let x = `xref\n0 ${count}\n0000000000 65535 f \n`; for (let n = 1; n < count; n++) x += String(pdf.offs[n] || 0).padStart(10, '0') + ' 00000 n \n';
  pdf.raw(x + `trailer\n<< /Size ${count} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(pdf.len); let o = 0; pdf.parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
}
window.CVPdf = { build };
})();
