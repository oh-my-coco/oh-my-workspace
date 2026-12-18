#!/usr/bin/env node
// ultra-design slop scanner. Zero dependencies, Node 18+.
// Usage: node slop-scan.mjs [path ...] [--json] [--quiet] [--allow rule,rule]
// Prints file:line findings, project-level checks and a stats block. Exits 1 on any FAIL.
// A clean scan is the floor, not the result: it cannot see hierarchy, proportion or ideas.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative, resolve } from 'node:path';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const allowIdx = argv.indexOf('--allow');
const allow = new Set(allowIdx >= 0 ? (argv[allowIdx + 1] || '').split(',').map((s) => s.trim()) : []);
const targets = argv.filter((a, i) => !a.startsWith('--') && i !== allowIdx + 1 || (allowIdx < 0 && !a.startsWith('--')));
if (has('--help') || has('-h')) {
  console.log('node slop-scan.mjs [path ...] [--json] [--quiet] [--allow rule,rule]');
  process.exit(0);
}

const MARKUP = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.mdx', '.php', '.erb', '.liquid', '.njk', '.hbs', '.twig']);
const STYLE = new Set(['.css', '.scss', '.sass', '.less', '.styl', '.pcss']);
const CODE = new Set(['.js', '.mjs', '.cjs', '.ts']);
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', '.astro', 'coverage', 'vendor', '.vercel', '.turbo', '.cache', 'storybook-static']);

const REFLEX_FONTS = 'Inter|Poppins|Montserrat|Roboto|Open[ _+]Sans|Space[ _+]Grotesk|Plus[ _+]Jakarta[ _+]Sans|Outfit|Sora|Lato|Nunito|Raleway|DM[ _+]Sans|Playfair[ _+]Display|Instrument[ _+]Serif|Fraunces';

// where: m = markup, s = style, c = code. Rules run on the raw line unless copy: true.
const RULES = [
  // Visual tells
  { id: 'ai-purple', level: 'FAIL', re: /\b(?:from|via|to|bg|text|border|ring|shadow|fill|stroke|decoration|outline|accent)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b|#(?:6366f1|8b5cf6|7c3aed|a855f7|4f46e5|9333ea|a78bfa|818cf8|c084fc|6d28d9)\b/i, msg: 'Reflex purple or indigo. Keep only if it is the brand color (then --allow ai-purple).' },
  { id: 'gradient-text', level: 'FAIL', re: /\bbg-clip-text\b|\btext-transparent\b|background-clip:\s*text/, msg: 'Gradient text. Use weight, size or one solid color for emphasis.' },
  { id: 'gradient', level: 'WARN', re: /\bbg-(?:gradient|linear|radial|conic)-|(?:linear|radial|conic)-gradient\(/, msg: 'Gradient. Earned only as a subject texture, a scrim under text on a photo, or one chart area fade.' },
  { id: 'glow', level: 'FAIL', re: /\bshadow-\[0_0_|\bdrop-shadow-\[0_0_|box-shadow:[^;]*(?:^|[\s,:])0(?:px)?\s+0(?:px)?\s+\d{2,}px\s+(?:\d+px\s+)?(?:rgba?\(|#|oklch|hsl|var\()/, msg: 'Zero-offset colored glow. A shadow needs an offset and a reason to float.' },
  { id: 'blob', level: 'WARN', re: /\bblur-(?:2xl|3xl)\b|filter:\s*blur\((?:[4-9]\d|\d{3,})px\)/, msg: 'Large blur, probably a decorative glow blob. Replace with a real picture, the product, or flat color.' },
  { id: 'emoji-icon', level: 'FAIL', where: 'mc', re: /[\u{1F300}-\u{1FAFF}\u{2728}\u{2705}\u{274C}\u{2B50}\u{26A1}\u{2764}]/u, msg: 'Emoji used in the interface. Use one icon set, one stroke weight.' },
  { id: 'sparkle-icon', level: 'WARN', where: 'mc', re: /\b(?:Sparkles?|Wand2|WandSparkles)\b/, msg: 'Sparkle or wand icon: the stock "AI" mark. Name the feature by what it does.' },
  { id: 'eyebrow', level: 'WARN', re: /\b(?:eyebrow|kicker|overline|pretitle|section-(?:label|tag|badge)|hero-badge)\b/i, msg: 'Eyebrow or pill badge above a heading. Fold it into the heading or delete it.' },
  { id: 'micro-label', level: 'WARN', re: /^(?=.*\buppercase\b)(?=.*\btracking-(?:wide|wider|widest|\[))/, msg: 'Tiny tracked uppercase label. Keep one where it marks a real category, otherwise use sentence case.' },
  { id: 'icon-chip', level: 'WARN', where: 'm', re: /^(?=.*\brounded-(?:md|lg|xl|2xl|full)\b)(?=.*\bbg-[a-z]+-(?:50|100|500\/10|500\/20|600\/10)\b)(?=.*\b(?:[wh]-(?:8|9|10|11|12|14)|size-(?:8|9|10|11|12|14))\b)/, msg: 'Icon in a tinted rounded square. Let the icon sit on the surface, or show the real thing.' },
  { id: 'ghost-card', level: 'WARN', where: 'm', re: /^(?=.*(?:^|[\s"'`])border(?:[\s"'`]|-(?:[a-z]+-\d{2,3}|black|white)))(?=.*\bshadow-(?:md|lg|xl|2xl)\b)/, msg: 'Border and shadow on the same surface. Declare depth once.' },
  { id: 'side-stripe', level: 'WARN', re: /\bborder-[lr]-(?:4|8)\b|border-(?:left|right|inline-start):\s*[3-9]px/, msg: 'Colored side stripe on a card or callout. Use tone, an icon, or a heading instead.' },
  { id: 'hard-shadow', level: 'WARN', re: /box-shadow:\s*-?\d+px\s+-?\d+px\s+0(?:px)?[\s,;]|\bshadow-\[\d+px_\d+px_0(?:px)?_/, msg: 'Hard offset shadow. Earned only in a deliberate neobrutalist direction.' },
  { id: 'glass', level: 'WARN', re: /\bbackdrop-blur|backdrop-filter:\s*blur/, msg: 'Backdrop blur. Earned on chrome that content scrolls under, not on cards.' },
  { id: 'hover-scale', level: 'WARN', re: /\bhover:scale-(?:105|110|125|150)\b/, msg: 'Hover scale-up on a card or button. Raise contrast on hover instead, press to 0.97.' },
  { id: 'mono-costume', level: 'WARN', where: 'm', re: /^(?!.*<(?:code|pre|kbd|samp)\b)(?=.*\bfont-mono\b)/, msg: 'Monospace outside code. Earned for code, IDs, keys and aligned figures only.' },
  { id: 'reflex-font', level: 'WARN', re: new RegExp(`font-family:[^;]*\\b(?:${REFLEX_FONTS})\\b|import\\s*\\{[^}]*\\b(?:${REFLEX_FONTS})\\b[^}]*\\}\\s*from\\s*["']next/font|fonts\\.googleapis\\.com/css2?\\?family=(?:${REFLEX_FONTS})\\b`), msg: 'Reflex typeface. Keep it only if it was chosen for this product.' },
  // Motion
  { id: 'transition-all', level: 'FAIL', re: /\btransition-all\b|transition(?:-property)?:\s*all\b/, msg: 'transition: all. List the properties (transform, opacity, color).' },
  { id: 'bounce', level: 'WARN', re: /\banimate-(?:bounce|ping)\b|\b(?:elastic|bounce)\.(?:out|in|inOut)\b|cubic-bezier\(\s*[\d.]+\s*,\s*-?[\d.]+\s*,\s*[\d.]+\s*,\s*(?:1\.[2-9]|[2-9])/, msg: 'Bounce or overshoot. Not for everyday UI. Earned by a release with momentum or one rare moment.' },
  { id: 'scale-zero', level: 'WARN', re: /\bscale-0\b|scale\(\s*0\s*\)|\bscale:\s*0\s*[,}]/, msg: 'Entrance from scale 0. Start popovers and menus at 0.95 with opacity.' },
  { id: 'ease-in', level: 'WARN', re: /\bease-in\b(?!-out)/, msg: 'ease-in feels slow on entry. Use ease-out to enter, ease-in-out to move.' },
  { id: 'linear-ease', level: 'WARN', re: /\bease-linear\b|transition:[^;]*\slinear\b/, msg: 'Linear easing. Only for constant-rate progress, spinners and scroll-linked motion.' },
  { id: 'slow-ui', level: 'WARN', re: /\bduration-(?:700|1000)\b/, msg: 'Over 500ms. Fine for one authored reveal, slow for interface feedback.' },
  { id: 'layout-anim', level: 'WARN', re: /transition(?:-property)?:[^;]*\b(?:width|height|top|left|right|bottom|margin|padding)\b|\btransition-\[(?:width|height|margin|padding|top|left)/, msg: 'Animating a layout property. Use transform, opacity, clip-path or grid-template-rows.' },
  // Code and accessibility
  { id: 'outline-none', level: 'WARN', re: /\boutline-none\b(?!.*focus-visible)|outline:\s*(?:none|0)\s*[;}]/, msg: 'Outline removed. Confirm a visible :focus-visible replacement exists.' },
  { id: 'div-click', level: 'FAIL', where: 'm', re: /<(?:div|span|li|p|img|section)\b[^>]*\bon[Cc]lick\s*=/, msg: 'Click handler on a non-interactive element. Use <button> for actions, <a> for navigation.' },
  { id: 'zoom-disabled', level: 'FAIL', re: /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0)?\b/, msg: 'Zoom disabled. Never block pinch zoom.' },
  { id: 'paste-blocked', level: 'FAIL', where: 'mc', re: /onPaste\s*=\s*\{[^}]*preventDefault/, msg: 'Paste blocked. Never block paste, least of all on passwords and codes.' },
  { id: 'vh-unit', level: 'WARN', re: /\b(?:min-)?h-screen\b|:\s*100vh\b/, msg: '100vh breaks under mobile browser chrome. Use 100dvh or 100svh.' },
  { id: 'z-index-max', level: 'WARN', re: /z-index:\s*9{3,}|\bz-\[9{3,}\]/, msg: 'Arbitrary huge z-index. Use a small named scale.' },
  { id: 'placeholder-data', level: 'FAIL', re: /lorem ipsum|\bJohn Doe\b|\bJane Doe\b|\bAcme(?: Inc| Corp)\b|via\.placeholder\.com|placehold\.co|placekitten/i, msg: 'Placeholder content. Write real or plainly labeled sample content.' },
  // Copy (runs on visible text and multi-word strings only)
  { id: 'stock-phrase', level: 'WARN', where: 'mc', copy: true, re: /\b(?:unlock|unleash|supercharge|seamless(?:ly)?|elevate|empower(?:ing|s)?|streamline|effortless(?:ly)?|cutting[- ]edge|next[- ]gen(?:eration)?|world[- ]class|all[- ]in[- ]one|blazing(?:ly)? fast|reimagin(?:e|ed|ing)|revolutioni[sz]e|game[- ]chang(?:er|ing)|delve|tapestry|synergy|holistic)\b|take your .{1,40} to the next level|\bthe future of\b|\bsay goodbye to\b|\bin today's\b|\bnot just (?:a|an|another)\b/i, msg: 'Stock marketing phrase. Say the specific thing with a real noun or number.' },
  { id: 'generic-cta', level: 'WARN', where: 'm', copy: true, re: /^\s*(?:Learn more|Get started|Click here|Submit|Read more)\s*$/i, perSegment: true, msg: 'Generic button label. Name the action and its object.' },
  { id: 'welcome', level: 'WARN', where: 'm', copy: true, re: /\bWelcome back\b|^\s*Welcome to\b/i, msg: '"Welcome" headline. Lead with the thing the person came for.' },
];

const findings = [];
const stats = { files: 0, hex: new Map(), sizes: new Map(), radii: new Map(), shadows: 0, pureBW: 0, emDash: 0 };
const seen = { motion: false, reducedMotion: false, focusVisible: false, interactive: false, table: false, tabular: false, textWrap: false };

const bump = (map, k) => map.set(k, (map.get(k) || 0) + 1);
const kindOf = (ext) => (MARKUP.has(ext) ? 'm' : STYLE.has(ext) ? 's' : CODE.has(ext) ? 'c' : null);

function copySegments(line) {
  const out = [];
  for (const m of line.matchAll(/>([^<>{}]{3,})</g)) out.push(m[1]);
  for (const m of line.matchAll(/(["'`])((?:(?!\1)[^\\])*?\s(?:(?!\1)[^\\])*?)\1/g)) out.push(m[2]);
  return out;
}

function scanFile(path, root) {
  const kind = kindOf(extname(path).toLowerCase());
  if (!kind) return;
  let text;
  try {
    if (statSync(path).size > 1_000_000) return;
    text = readFileSync(path, 'utf8');
  } catch { return; }
  if (text.includes('ultra-design-ignore-file')) return;
  stats.files++;
  const rel = relative(root, path).replace(/\\/g, '/') || path;
  const perRule = new Map();
  const lines = text.split(/\r?\n/);

  if (/\btransition\b|\banimation\b|\banimate-|motion\.|\bgsap\b|@keyframes/.test(text)) seen.motion = true;
  if (/prefers-reduced-motion|motion-reduce|motion-safe|useReducedMotion|MotionConfig/.test(text)) seen.reducedMotion = true;
  if (/focus-visible/.test(text)) seen.focusVisible = true;
  if (/<(?:button|a|input|select|textarea)\b/i.test(text)) seen.interactive = true;
  if (/<(?:table|td)\b|\bTableCell\b/i.test(text)) seen.table = true;
  if (/tabular-nums|font-variant-numeric/.test(text)) seen.tabular = true;
  if (/text-wrap|text-balance|text-pretty/.test(text)) seen.textWrap = true;

  lines.forEach((line, i) => {
    if (line.length > 2000 || line.includes('ultra-design-ignore')) return;
    const t = line.trim();
    if (!t || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('<!--')) return;

    for (const m of line.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
      let h = m[0].toLowerCase();
      if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join('');
      bump(stats.hex, h.slice(0, 7));
      if (h.startsWith('#000000') || h.startsWith('#ffffff')) stats.pureBW++;
    }
    for (const m of line.matchAll(/\btext-(xs|sm|base|lg|xl|[2-9]xl|\[\d+(?:\.\d+)?(?:px|rem|em)\])(?=[\s"'`:]|$)/g)) bump(stats.sizes, m[1]);
    for (const m of line.matchAll(/font-size:\s*([^;}\n]+)/g)) bump(stats.sizes, m[1].trim());
    for (const m of line.matchAll(/\brounded(?:-[trblse]{1,2})?(?:-(none|sm|md|lg|xl|2xl|3xl|full|\[[^\]]+\]))?(?=[\s"'`:]|$)/g)) bump(stats.radii, m[1] || 'default');
    for (const m of line.matchAll(/border-radius:\s*([^;}\n]+)/g)) bump(stats.radii, m[1].trim());
    if (/\bshadow-(?:sm|md|lg|xl|2xl)\b|box-shadow:/.test(line)) stats.shadows++;

    let segs = null;
    for (const r of RULES) {
      if (allow.has(r.id)) continue;
      if (r.where && !r.where.includes(kind)) continue;
      let hit = false;
      if (r.copy) {
        segs ??= copySegments(line);
        hit = r.perSegment ? segs.some((s) => r.re.test(s)) : r.re.test(segs.join(' \u0001 '));
      } else hit = r.re.test(line);
      if (!hit) continue;
      const n = (perRule.get(r.id) || 0) + 1;
      perRule.set(r.id, n);
      if (n <= 6) findings.push({ file: rel, line: i + 1, level: r.level, rule: r.id, message: r.msg, excerpt: t.slice(0, 110) });
    }
    if (kind !== 's') { segs ??= copySegments(line); stats.emDash += (segs.join(' ').match(/—/g) || []).length; }
  });
  for (const [id, n] of perRule) if (n > 6) findings.push({ file: rel, line: 0, level: 'INFO', rule: id, message: `${n - 6} more in this file` });
}

function walk(p, root) {
  let st;
  try { st = statSync(p); } catch { console.error(`not found: ${p}`); return; }
  if (st.isFile()) return scanFile(p, root);
  for (const name of readdirSync(p)) {
    if (SKIP_DIR.has(name) || name.startsWith('.') && name !== '.') continue;
    if (/\.min\.(?:js|css)$/.test(name)) continue;
    walk(join(p, name), root);
  }
}

const roots = targets.length ? targets : ['.'];
for (const t of roots) { const abs = resolve(t); walk(abs, statSync(abs, { throwIfNoEntry: false })?.isFile() ? resolve(abs, '..') : abs); }

// Project-level checks
const project = [];
const add = (level, rule, message) => { if (!allow.has(rule)) project.push({ level, rule, message }); };
if (seen.motion && !seen.reducedMotion) add('WARN', 'no-reduced-motion', 'Motion exists but nothing honors prefers-reduced-motion. Add a gentler variant, not a kill switch.');
if (seen.interactive && !seen.focusVisible) add('WARN', 'no-focus-visible', 'No :focus-visible style anywhere. Add a 2px ring, offset 2px.');
if (seen.table && !seen.tabular) add('WARN', 'no-tabular-nums', 'Tables without tabular-nums. Numbers in columns must be tabular and right-aligned.');
if (stats.files && !seen.textWrap) add('WARN', 'no-text-wrap', 'No text-wrap: balance or pretty. Headings will strand single words.');
if (stats.emDash > 4) add('WARN', 'em-dash-habit', `${stats.emDash} em dashes in interface copy. One or two reads as writing, more reads as generated.`);
const hexCount = stats.hex.size, sizeCount = stats.sizes.size;
if (hexCount > 24) add('WARN', 'color-sprawl', `${hexCount} distinct hex colors. Move to named tokens: ground, surface, ink, muted, accent, plus states.`);
if (sizeCount > 9) add('WARN', 'size-sprawl', `${sizeCount} distinct font sizes. Aim for 5 to 7 steps, far apart.`);
const radiiTotal = [...stats.radii.values()].reduce((a, b) => a + b, 0);
const topRadius = [...stats.radii.entries()].sort((a, b) => b[1] - a[1])[0];
if (topRadius && radiiTotal >= 12 && topRadius[1] / radiiTotal > 0.8) add('WARN', 'one-radius', `"${topRadius[0]}" is ${topRadius[1]} of ${radiiTotal} radius uses. Nested surfaces need stepped radii: inner = outer minus padding.`);
if (stats.pureBW > 10) add('WARN', 'pure-black-white', `${stats.pureBW} uses of pure #000 or #fff. Tint neutrals toward the brand hue.`);

const count = (lvl) => findings.filter((f) => f.level === lvl).length + project.filter((f) => f.level === lvl).length;
const summary = { files: stats.files, fail: count('FAIL'), warn: count('WARN') };
const top = (map, n = 8) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} x${v}`).join(', ');

if (has('--json')) {
  console.log(JSON.stringify({ summary, findings, project, stats: { hexColors: hexCount, fontSizes: sizeCount, radii: Object.fromEntries(stats.radii), shadowUses: stats.shadows, pureBlackWhite: stats.pureBW, emDashes: stats.emDash } }, null, 2));
} else {
  let last = '';
  for (const f of findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)) {
    if (f.file !== last) { console.log(`\n${f.file}`); last = f.file; }
    console.log(`  ${f.line ? String(f.line).padStart(4) : '   +'}  ${f.level.padEnd(4)}  ${f.rule.padEnd(17)} ${f.message}`);
    if (f.excerpt && !has('--quiet')) console.log(`        ${f.excerpt}`);
  }
  if (project.length) { console.log('\nproject'); for (const p of project) console.log(`        ${p.level.padEnd(4)}  ${p.rule.padEnd(17)} ${p.message}`); }
  console.log(`\nstats   ${stats.files} files, ${hexCount} hex colors, ${sizeCount} font sizes, ${stats.shadows} shadow uses`);
  if (stats.radii.size) console.log(`        radii: ${top(stats.radii)}`);
  if (stats.sizes.size) console.log(`        sizes: ${top(stats.sizes, 12)}`);
  console.log(`\nresult  ${summary.fail} FAIL, ${summary.warn} WARN${summary.fail + summary.warn === 0 ? '. Clean scan: now look at the render.' : ''}`);
}
process.exit(summary.fail ? 1 : 0);
