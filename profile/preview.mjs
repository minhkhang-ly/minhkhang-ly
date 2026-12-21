import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const PORT = Number(process.env.PREVIEW_PORT || 4321);

function buildHtml(config) {
  const hero = config.heroProject;
  const sec = config.secondaryProjects;
  const l = config.links;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${config.username} - Bento OS Preview</title>
  <style>
    :root { --bg: #ffffff; --surface: #f6f8fa; --fg: #1f2328; --border: #d0d7de; --accent: #0f766e; }
    body.mist:not(.dark) { --bg: #f1f7f6; --surface: #e8f1ef; }
    body.dark { --bg: #0d1117; --surface: #161b22; --fg: #e6edf3; --border: #30363d; --accent: #14b8a6; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: var(--bg); color: var(--fg); transition: background 0.2s, color 0.2s; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 20px; background: var(--surface); border-bottom: 1px solid var(--border); }
    .controls { display: flex; gap: 10px; align-items: center; }
    button { cursor: pointer; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; }
    button.active { border-color: var(--accent); color: var(--accent); font-weight: 700; }
    .readme-wrap { max-width: 896px; margin: 28px auto 56px; padding: 24px; border: 1px solid var(--border); border-radius: 12px; }
    .stack { display: flex; flex-direction: column; gap: 14px; }
    .row-bento { display: grid; grid-template-columns: 37fr 61fr; gap: 12px; }
    .row-telemetry { display: grid; grid-template-columns: 62fr 36fr; gap: 12px; }
    .row-projects { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .row-dock { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; width: 84%; margin: 0 auto; }
    .card-img { display: block; width: 100%; height: auto; }
    a { display: block; text-decoration: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>@${config.username} // Bento OS Preview (896px)</strong>
    <div class="controls">
      <button id="btn-light" class="active" type="button">Light Mode</button>
      <button id="btn-dark" type="button">Dark Mode</button>
      <button id="btn-bg" type="button">Bg: GitHub White</button>
      <button id="btn-motion" type="button">Reduced Motion: OFF</button>
    </div>
  </div>

  <main class="readme-wrap">
    <div class="stack">
      <div class="row-bento">
        <img class="card-img" data-card="bento-profile" alt="Profile">
        <img class="card-img" data-card="bento-overview" alt="Overview">
      </div>
      <img class="card-img" data-card="topology" alt="Network Topology">
      <div class="row-telemetry">
        <img class="card-img" data-card="wave-activity" alt="Activity Telemetry">
        <img class="card-img" data-card="languages-donut" alt="Top Languages">
      </div>
      <a href="${hero.url}" target="_blank" rel="noreferrer">
        <img class="card-img" data-card="hero-ljruidrop" alt="${hero.name}">
      </a>
      <div class="row-projects">
        <a href="${sec[0].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="${sec[0].card}" alt="${sec[0].displayTitle}"></a>
        <a href="${sec[1].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="${sec[1].card}" alt="${sec[1].displayTitle}"></a>
        <a href="${sec[2].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="${sec[2].card}" alt="${sec[2].displayTitle}"></a>
      </div>
      <div class="row-dock">
        <a href="${l[0].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="dock-1" alt="${l[0].label}"></a>
        <a href="${l[1].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="dock-2" alt="${l[1].label}"></a>
        <a href="${l[2].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="dock-3" alt="${l[2].label}"></a>
        <a href="${l[3].url}" target="_blank" rel="noreferrer"><img class="card-img" data-card="dock-4" alt="${l[3].label}"></a>
      </div>
      <img class="card-img" data-card="dock-signoff" alt="Sign-off">
    </div>
  </main>

  <script>
    let mode = 'light';
    let softMist = false;
    let reduced = false;
    const btnLight = document.getElementById('btn-light');
    const btnDark = document.getElementById('btn-dark');
    const btnBg = document.getElementById('btn-bg');
    const btnMotion = document.getElementById('btn-motion');

    function sync() {
      document.body.classList.toggle('dark', mode === 'dark');
      document.body.classList.toggle('mist', softMist);
      btnLight.classList.toggle('active', mode === 'light');
      btnDark.classList.toggle('active', mode === 'dark');
      btnBg.classList.toggle('active', softMist && mode === 'light');
      btnBg.textContent = softMist ? 'Bg: Soft Mist' : 'Bg: GitHub White';
      btnBg.disabled = mode === 'dark';
      btnMotion.classList.toggle('active', reduced);
      btnMotion.textContent = reduced ? 'Reduced Motion: ON' : 'Reduced Motion: OFF';
      const suffix = reduced ? '?reduced=1' : '';
      for (const img of document.querySelectorAll('img[data-card]')) {
        img.src = '/profile/cards/' + img.dataset.card + '-' + mode + '.svg' + suffix;
      }
    }

    btnLight.addEventListener('click', () => { mode = 'light'; sync(); });
    btnDark.addEventListener('click', () => { mode = 'dark'; sync(); });
    btnBg.addEventListener('click', () => { softMist = !softMist; sync(); });
    btnMotion.addEventListener('click', () => { reduced = !reduced; sync(); });
    sync();
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHtml(config));
      return;
    }

    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (url.pathname.startsWith('/profile/cards/') && url.pathname.endsWith('.svg')) {
      const name = path.basename(url.pathname);
      const filePath = path.join(CARDS_DIR, name);
      let svg = await fs.readFile(filePath, 'utf8');
      if (url.searchParams.get('reduced') === '1') {
        svg = svg.replace(
          '</style>',
          '\n* { animation: none !important; transform: none !important; stroke-dashoffset: 0 !important; }\n.fx-overlay { animation: none !important; opacity: 0 !important; }\n</style>',
        );
      }
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(svg);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(err.message);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
