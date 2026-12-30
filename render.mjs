import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const sample = !fs.existsSync('profile/data/github.json');
const data = sample ? sampleData() : JSON.parse(fs.readFileSync('profile/data/github.json'));
function sampleData() {
  const days = [];
  for (let i = 0; i < 365; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    days.push([d, (i * 37 % 11) > 5 || (i > 300 && i < 314) ? i * 13 % 7 + 1 : 0]);
  }
  return { commits: 120, prs: 8, issues: 5, stars: 3, repos: 3, days,
    total: days.reduce((s, d) => s + d[1], 0), langs: { JavaScript: 50, HTML: 30, CSS: 20 }, repoLang: {} };
}
const themes = {
  light: { bg: '#FBF3EC', line: '#EAD3CC', fg: '#1E0B0C', dim: '#7A5E5A', s: ['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'] },
  dark:  { bg: '#140A0B', line: '#2E1A1C', fg: '#FBF3EC', dim: '#A98F8B', s: ['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'] }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const rect = (x, y, w, fill, delay, extra = '', h = w) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 5}" fill="${fill}"${delay == null ? '' : ` class="p" style="animation-delay:${delay.toFixed(2)}s"`} ${extra}/>`;
const text = (x, y, s, size, fill, extra = '', delay) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${delay == null ? '' : ` class="p" style="animation-delay:${delay.toFixed(2)}s"`} ${extra}>${esc(s)}</text>`;
function svg(t, w, h, body, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<style>text{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace}
.p{animation:p 12s ease-out infinite backwards;transform-box:fill-box;transform-origin:center}
@keyframes p{0%{opacity:0;transform:scale(.3)}5%,92%{opacity:1;transform:scale(1)}96%,100%{opacity:0;transform:scale(.3)}}
@media (prefers-reduced-motion:reduce){.p{animation:none}}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>
${body}${label && sample ? text(w - 24, h - 16, 'Sample data', 14, t.dim, 'text-anchor="end"') : ''}</svg>`;
}
const font = { I:['11111','00100','00100','00100','00100','00100','11111'], Y:['10001','10001','01010','00100','00100','00100','00100'],
  A:['01110','10001','10001','11111','10001','10001','10001'], D:['11110','10001','10001','10001','10001','10001','11110'] };
const { data: px } = await sharp('profile/avatar.png').resize(40, 40).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const lums = [];
for (let i = 0; i < 1600; i++) if (px[i*4+3] > 127) lums.push(.3*px[i*4] + .6*px[i*4+1] + .1*px[i*4+2]);
lums.sort((a, b) => a - b);
function header(t, mode) {
  const shades = mode === 'dark' ? ['#3A1013','#5A0D12','#7C1015','#9A1218','#E1141A','#FF5A5E','#FFB0B2']
    : ['#FBDCD7','#F7C6BF','#F08A80','#E94B47','#E1141A','#9A0B10','#4A0508'];
  let b = '';
  for (let i = 0; i < 1600; i++) {
    const x = i % 40, y = i / 40 | 0;
    let fill = t.s[0];
    if (px[i*4+3] > 127) {
      const l = .3*px[i*4] + .6*px[i*4+1] + .1*px[i*4+2];
      let r = lums.findIndex(v => v >= l) / lums.length;
      if (mode === 'light') r = 1 - r;
      fill = shades[Math.min(6, Math.floor(r * 7))];
    }
    b += rect(30 + x * 9, 30 + y * 9, 8, fill, (x + y) * .02);
  }
  const letters = [...cfg.name.toUpperCase()], cols = letters.length * 6 + 3, size = Math.min(26, 780 / cols), gx = 440;
  for (let x = 0; x < cols; x++) for (let y = 0; y < 11; y++) {
    const lx = x - 2, ch = letters[Math.floor(lx / 6)];
    const on = lx >= 0 && y >= 2 && y < 9 && lx % 6 < 5 && font[ch]?.[y - 2][lx % 6] === '1';
    b += rect(gx + x * size, 30 + y * size, size - 4, t.s[(x * 7 + y * 3) % 5 % 3], x * .02);
    if (on) b += rect(gx + x * size, 30 + y * size, size - 4, t.s[4], 1 + x * .08);
  }
  return svg(t, 1280, 420, b + text(gx, 355, cfg.role, 26, t.fg) + text(gx, 390, cfg.location, 20, t.dim));
}
function about(t) {
  const n = cfg.about.length;
  let b = text(30, 45, '$ git log --graph', 20, t.dim) + rect(48, 75, 4, t.s[3], .2, '', (n - 1) * 56);
  cfg.about.forEach((c, i) => {
    const y = 80 + i * 56, d = .3 + i * .6, hash = crypto.createHash('sha1').update(c.msg).digest('hex').slice(0, 7);
    b += rect(41, y - 9, 18, t.s[4], d) + text(80, y + 6, hash, 20, t.s[3], '', d) +
      text(180, y + 6, (i ? '' : '(HEAD -> main) ') + c.msg, 21, t.fg, '', d) + text(1250, y + 6, c.date, 18, t.dim, 'text-anchor="end"', d);
  });
  return svg(t, 1280, 80 + n * 56, b);
}
function stack(t) {
  let b = text(30, 45, 'Skills I’m growing', 22, t.fg);
  cfg.stack.forEach((s, i) => {
    const x = 30 + (i % 3) * 410, y = 70 + (i / 3 | 0) * 80;
    b += rect(x, y, 400, t.s[0], i * .2, '', 66) + rect(x + 20, y + 19, 28, t.s[2 + i % 3], i * .2) + text(x + 66, y + 41, s, 21, t.fg, '', i * .2);
  });
  return svg(t, 1280, 90 + Math.ceil(cfg.stack.length / 3) * 80, b);
}
function stats(t) {
  let b = text(24, 40, 'Stats', 22, t.fg);
  [['Commits', data.commits], ['PRs', data.prs], ['Issues', data.issues], ['Stars', data.stars], ['Repos', data.repos]].forEach(([k, v], i) => {
    const n = v ? Math.min(10, Math.max(1, Math.round(Math.log2(v + 1)))) : 0, x = 45 + i * 115;
    for (let j = 0; j < n; j++) b += rect(x, 300 - j * 22, 70, t.s[1 + Math.min(3, j / 2 | 0)], i * .3 + j * .1, '', 18);
    b += text(x + 35, 308 - n * 22, v, 22, t.fg, 'text-anchor="middle"') + text(x + 35, 345, k, 16, t.dim, 'text-anchor="middle"');
  });
  return svg(t, 630, 390, b, true);
}
function languages(t) {
  const all = Object.entries(data.langs).sort((a, b) => b[1] - a[1]).slice(0, 5), sum = all.reduce((s, l) => s + l[1], 0);
  let b = text(24, 40, 'Languages', 22, t.fg), used = 0, acc = 0;
  const colors = [t.s[4], t.s[3], t.s[2], t.s[1], t.dim];
  all.forEach(([name, size], i) => {
    acc += size;
    const end = Math.round(acc / sum * 100);
    for (; used < end; used++) b += rect(30 + used % 10 * 29, 65 + (used / 10 | 0) * 29, 24, colors[i], used * .03);
    b += rect(350, 75 + i * 40, 20, colors[i]) + text(382, 91 + i * 40, `${name} ${Math.round(size / sum * 100)}%`, 18, t.fg);
  });
  if (!all.length) b += text(30, 100, 'No public code yet', 20, t.dim);
  return svg(t, 630, 390, b, true);
}
function streak(t) {
  let best = [0, 0], run = 0, cur = 0;
  data.days.forEach(([, c], i) => { run = c ? run + 1 : 0; if (run > best[0]) best = [run, i - run + 1]; });
  for (let i = data.days.length - 1; i >= 0; i--) { if (data.days[i][1]) cur++; else if (i < data.days.length - 1) break; }
  const offset = new Date(data.days[0][0]).getUTCDay(), max = Math.max(1, ...data.days.map(d => d[1]));
  let b = text(30, 42, 'Contributions, last year', 22, t.fg);
  data.days.forEach(([, c], i) => {
    const w = (i + offset) / 7 | 0, d = (i + offset) % 7, x = 30 + w * 17, y = 65 + d * 17;
    b += rect(x, y, 14, t.s[c ? Math.ceil(c / max * 4) : 0], w * .02);
    if (best[0] && i >= best[1] && i < best[1] + best[0]) b += rect(x, y, 14, 'none', 2 + (i - best[1]) * .2, `stroke="${t.fg}" stroke-width="2"`);
  });
  const range = best[0] ? `${data.days[best[1]][0]} to ${data.days[best[1] + best[0] - 1][0]}` : '';
  [['Total', data.total], ['Current streak', `${cur} days`], ['Longest streak', `${best[0]} days`]].forEach(([k, v], i) =>
    b += text(970, 55 + i * 58, k, 15, t.dim) + text(970, 82 + i * 58, v, 26, t.fg));
  return svg(t, 1280, 250, b + text(30, 215, range && `Longest: ${range}`, 16, t.dim), true);
}
const project = (p, t) => {
  const lang = data.repoLang[p.repo];
  return svg(t, 630, 180, text(28, 50, p.title, 28, t.fg) + text(28, 90, p.text, 19, t.dim) +
    (lang ? rect(28, 125, 16, t.s[3], .3) + text(54, 139, lang, 17, t.fg) : '') +
    p.tags.map((g, i) => text(600 - i * 120, 139, '#' + g, 17, t.s[3], 'text-anchor="end"', .6)).join(''));
};
function footer(t) {
  let b = text(30, 45, '$ git push origin main', 22, t.fg);
  for (let i = 0; i < 61; i++) b += rect(30 + i * 20, 70, 16, t.s[1 + Math.min(3, i / 15 | 0)], .5 + i * .07);
  return svg(t, 1280, 140, b + text(30, 120, 'Everything up-to-date', 18, t.dim, '', 5));
}
fs.mkdirSync('profile/cards', { recursive: true });
function card(name, draw, alt, width = '100%', href) {
  for (const [mode, t] of Object.entries(themes)) fs.writeFileSync(`profile/cards/${name}-${mode}.svg`, draw(t, mode));
  const pic = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
  return href ? `<a href="${esc(href)}">${pic}</a>` : pic;
}
const md = [
  card('header', header, `${cfg.name}, ${cfg.role}, ${cfg.location}`),
  card('about', about, cfg.about.map(a => a.msg).join('; ')),
  card('stack', stack, 'Skills: ' + cfg.stack.join(', ')),
  card('stats', stats, 'GitHub stats', '49%') + '\n' + card('languages', languages, 'Languages', '49%'),
  card('streak', streak, 'Contribution streak'),
  card('projects', t => svg(t, 1280, 70, text(30, 45, 'Projects', 26, t.fg)), 'Projects'),
  cfg.projects.map(p => card('project-' + p.repo.toLowerCase(), t => project(p, t), `${p.title}: ${p.text}`, '49%', `https://github.com/${cfg.username}/${p.repo}`)).join('\n'),
  cfg.links.map(l => card('link-' + l.label.toLowerCase(), t => svg(t, 300, 80, rect(70, 28, 24, t.s[3], .2) + text(112, 49, l.label, 24, t.fg)), l.label, '23%', l.url)).join('\n'),
  card('footer', footer, 'git push origin main: Everything up-to-date')
];
const readme = md.map(x => `<p align="center">\n${x}\n</p>`).join('\n') + '\n';
fs.writeFileSync('README.md', readme);
fs.writeFileSync('preview.html', ['light', 'dark'].map(m =>
  `<div style="background:${m === 'dark' ? '#0d1117' : '#fff'};padding:20px"><div style="max-width:846px;margin:auto">${readme
    .replace(/<picture>.*?<img src="profile\/cards\/(.*?)-light\.svg"(.*?)><\/picture>/g, `<img src="profile/cards/$1-${m}.svg"$2>`)}</div></div>`).join(''));
