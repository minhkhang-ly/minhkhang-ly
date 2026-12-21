import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const JB_REGULAR_PATH = path.join(
  ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files', 'jetbrains-mono-latin-400-normal.woff2',
);
const JB_BOLD_PATH = path.join(
  ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files', 'jetbrains-mono-latin-700-normal.woff2',
);
const SG_MEDIUM_PATH = path.join(
  ROOT, 'node_modules', '@fontsource', 'space-grotesk', 'files', 'space-grotesk-latin-500-normal.woff2',
);
const SG_BOLD_PATH = path.join(
  ROOT, 'node_modules', '@fontsource', 'space-grotesk', 'files', 'space-grotesk-latin-700-normal.woff2',
);

const ICON_CANDIDATES = {
  Rust: ['siRust'],
  Tauri: ['siTauri'],
  TypeScript: ['siTypescript'],
  React: ['siReact'],
  Dart: ['siDart'],
  Flutter: ['siFlutter'],
  'C#': ['siSharp', 'siCsharp'],
  '.NET': ['siDotnet'],
  PHP: ['siPhp'],
  Python: ['siPython'],
  JavaScript: ['siJavascript'],
  JS: ['siJavascript'],
  Lua: ['siLua'],
  Swift: ['siSwift'],
  HTML5: ['siHtml5', 'siHtml'],
  CSS3: ['siCss', 'siCss3'],
  Git: ['siGit'],
};

const DONUT_SHADES = {
  light: ['#064E4A', '#0F766E', '#1D9A8F', '#3BB8AE', '#67CEC5', '#92DFD8'],
  dark: ['#5EEAD4', '#2DD4BF', '#14B8A6', '#0D9488', '#0F766E', '#38BDF8'],
};

const PROJECT_LANG_COLORS = {
  Rust: '#DEA584',
  Dart: '#00B4AB',
  Swift: '#F05138',
  'C#': '#9B6DFF',
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  PHP: '#777BB4',
};

const DOCK_ACCENTS = {
  Website: { from: '#0D9488', to: '#06B6D4' },
  GitHub: { from: '#1E293B', to: '#0F766E' },
  Biopage: { from: '#0284C7', to: '#2DD4BF' },
  Email: { from: '#0F766E', to: '#34D399' },
};

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + 1 + word.length <= maxChars) {
      line += ' ' + word;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function lookupIconPath(name) {
  const candidates = ICON_CANDIDATES[name] || [];
  const normalized = 'si' + name.replace(/[^a-zA-Z0-9]/g, '').replace(/^./, (c) => c.toUpperCase());
  for (const key of [...candidates, normalized]) {
    if (simpleIcons[key]?.path) {
      return simpleIcons[key].path;
    }
  }
  return null;
}

function buildSampleData(config) {
  const today = new Date('2026-12-21T00:00:00Z');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());

  const rng = seededRandom(20261221);
  const weeks = [];
  let total = 0;

  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + w * 7 + d);
      const iso = date.toISOString().slice(0, 10);
      const r = rng();
      let count = 0;
      let level = 'NONE';
      if (w === 42 && d >= 1 && d <= 5) {
        count = 4;
        level = 'THIRD_QUARTILE';
      } else if (r > 0.88) {
        count = 5;
        level = 'FOURTH_QUARTILE';
      } else if (r > 0.78) {
        count = 3;
        level = 'SECOND_QUARTILE';
      } else if (r > 0.66) {
        count = 1;
        level = 'FIRST_QUARTILE';
      }
      total += count;
      contributionDays.push({ date: iso, contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays });
  }

  return {
    isSample: true,
    username: config.username,
    stats: {
      totalContributions: total,
      commits: 64,
      prs: 8,
      issues: 2,
      stars: 12,
      repos: 24,
      followers: 4,
    },
    streaks: {
      current: { count: 2, start: '2026-12-20', end: '2026-12-21' },
      longest: {
        count: 5,
        start: weeks[42].contributionDays[1].date,
        end: weeks[42].contributionDays[5].date,
      },
    },
    calendar: { totalContributions: total, weeks },
    languages: [
      { name: 'Rust', percentage: 24 },
      { name: 'TypeScript', percentage: 18 },
      { name: 'C#', percentage: 15 },
      { name: 'Dart', percentage: 12 },
      { name: 'PHP', percentage: 11 },
      { name: 'Lua', percentage: 8 },
      { name: 'Swift', percentage: 6 },
      { name: 'Python', percentage: 6 },
    ],
  };
}

async function loadData(config) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return buildSampleData(config);
  }
}

async function buildAvatarDataUri(config) {
  const { path: avatarRel, crop } = config.avatar;
  const buf = await sharp(path.join(ROOT, avatarRel))
    .extract(crop)
    .resize(280, 280, { fit: 'cover', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.9 })
    .modulate({ saturation: 0.45 })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function buildHeroIconDataUri(config) {
  const buf = await fs.readFile(path.join(ROOT, config.heroProject.iconPath));
  return `data:image/png;base64,${buf.toString('base64')}`;
}

async function createEmbeddedFontCss(fonts, textSample) {
  const uniqueChars = [...new Set([...textSample, ' ', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '%', '.'])].join('');
  const [jbReg, jbBold, sgMed, sgBold] = await Promise.all([
    subsetFont(fonts.jbRegular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fonts.jbBold, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fonts.sgMedium, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fonts.sgBold, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url("data:font/woff2;base64,${jbReg.toString('base64')}") format("woff2");
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url("data:font/woff2;base64,${jbBold.toString('base64')}") format("woff2");
    }
    @font-face {
      font-family: 'Space Grotesk';
      font-style: normal;
      font-weight: 500;
      src: url("data:font/woff2;base64,${sgMed.toString('base64')}") format("woff2");
    }
    @font-face {
      font-family: 'Space Grotesk';
      font-style: normal;
      font-weight: 700;
      src: url("data:font/woff2;base64,${sgBold.toString('base64')}") format("woff2");
    }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .sg {
      font-family: 'Space Grotesk', system-ui, -apple-system, sans-serif;
    }
    .fx-overlay {
      opacity: 0;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .fx-overlay {
        animation: none !important;
        opacity: 0 !important;
      }
    }
  `;
}

async function wrapSvg({ width, height, fonts, textContent, extraCss = '', body }) {
  const fontCss = await createEmbeddedFontCss(fonts, textContent);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    ${extraCss}
  </style>
  ${body}
</svg>
`;
}

function sheenCss(width, duration = 12, className = 'card-sheen') {
  const travel = width + 260;
  return `
    @keyframes ${className}Anim {
      0%, 8% { transform: translateX(0px) skewX(-22deg); opacity: 0; }
      14% { opacity: 0.30; }
      28% { opacity: 0.28; }
      35%, 100% { transform: translateX(${travel}px) skewX(-22deg); opacity: 0; }
    }
    .${className} {
      animation: ${className}Anim ${duration}s ease-in-out infinite;
    }
  `;
}

function cardPadding(height, customPad) {
  if (customPad) return customPad;
  if (height >= 150) return { padX: 8, padTop: 4, padBottom: 10 };
  if (height >= 70) return { padX: 6, padTop: 3, padBottom: 7 };
  return { padX: 6, padTop: 2, padBottom: 4 };
}

function glassCard(width, height, theme, mode, options = {}) {
  const {
    radius = 18,
    glowCx = '86%',
    glowCy = '12%',
    accentColor = '#14B8A6',
    secondaryColor = '#06B6D4',
    topAccentBar = false,
    sheenDelay = null,
    sheenClass = 'card-sheen',
    pad = null,
  } = options;
  const isDark = mode === 'dark';
  const { padX, padTop, padBottom } = cardPadding(height, pad);
  const cardX = padX;
  const cardY = padTop;
  const cardW = width - padX * 2;
  const cardH = height - padTop - padBottom;

  const secGlowCx = glowCx.startsWith('1') || glowCx.startsWith('2') ? '88%' : '14%';
  const secGlowCy = glowCy.startsWith('1') || glowCy.startsWith('2') ? '88%' : '18%';

  const bgStops = isDark
    ? '<stop offset="0%" stop-color="#0E2A2D"/><stop offset="55%" stop-color="#08181A"/><stop offset="100%" stop-color="#040D0F"/>'
    : '<stop offset="0%" stop-color="#FFFFFF"/><stop offset="55%" stop-color="#EFF8F7"/><stop offset="100%" stop-color="#DCEEEB"/>';
  const glowOpacity = isDark ? '0.26' : '0.18';
  const secOpacity = isDark ? '0.14' : '0.09';
  const domeTopOp = isDark ? '0.11' : '0.65';
  const domeBotOp = isDark ? '0' : '0.04';
  const dotColor = isDark ? '#5EEAD4' : '#0F766E';
  const dotOpacity = isDark ? '0.09' : '0.07';
  const rimTopColor = isDark ? accentColor : '#FFFFFF';
  const rimTopOpacity = isDark ? '0.52' : '0.98';
  const innerRimOpacity = isDark ? '0.18' : '0.70';
  const tileStops = isDark
    ? '<stop offset="0%" stop-color="#143538" stop-opacity="0.88"/><stop offset="100%" stop-color="#0A1D1F" stop-opacity="0.82"/>'
    : '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.94"/><stop offset="100%" stop-color="#EBF6F5" stop-opacity="0.86"/>';

  const shadowRects = isDark
    ? `
      <rect x="${cardX - 2}" y="${cardY + 5}" width="${cardW + 4}" height="${cardH + 2}" rx="${radius + 2}" fill="#000000" opacity="0.25"/>
      <rect x="${cardX - 1}" y="${cardY + 3}" width="${cardW + 2}" height="${cardH + 1}" rx="${radius + 1}" fill="#000000" opacity="0.34"/>
      <rect x="${cardX}" y="${cardY + 2}" width="${cardW}" height="${cardH}" rx="${radius}" fill="#000000" opacity="0.42"/>
      <rect x="${cardX - 0.8}" y="${cardY - 0.4}" width="${cardW + 1.6}" height="${cardH + 1}" rx="${radius + 1}" fill="none" stroke="${accentColor}" stroke-opacity="0.14" stroke-width="1"/>
    `
    : `
      <rect x="${cardX - 2}" y="${cardY + 5}" width="${cardW + 4}" height="${cardH + 2}" rx="${radius + 2}" fill="#064E4A" opacity="0.035"/>
      <rect x="${cardX - 1}" y="${cardY + 3}" width="${cardW + 2}" height="${cardH + 1}" rx="${radius + 1}" fill="#064E4A" opacity="0.055"/>
      <rect x="${cardX}" y="${cardY + 2}" width="${cardW}" height="${cardH}" rx="${radius}" fill="#064E4A" opacity="0.075"/>
    `;

  const domeYEdge = (cardY + cardH * 0.24).toFixed(1);
  const domeYMid = (cardY + cardH * 0.52).toFixed(1);
  const domePath = `M ${cardX} ${cardY} L ${cardX + cardW} ${cardY} L ${cardX + cardW} ${domeYEdge} Q ${(width / 2).toFixed(1)} ${domeYMid}, ${cardX} ${domeYEdge} Z`;

  const sheenEl = sheenDelay !== null
    ? `<rect class="fx-overlay ${sheenClass}" style="animation-delay:${sheenDelay}" x="${cardX - 170}" y="${cardY - 30}" width="110" height="${cardH + 60}" fill="url(#cardSheenGrad)"/>`
    : '';

  const accentBarEl = topAccentBar
    ? `<rect x="${(cardX + radius + 12).toFixed(1)}" y="${(cardY + 0.5).toFixed(1)}" width="${Math.max(48, cardW - (radius + 12) * 2).toFixed(1)}" height="2.5" rx="1.25" fill="url(#topAccentGrad)"/>`
    : '';

  return `
    <defs>
      <clipPath id="cardClip"><rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${radius}"/></clipPath>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">${bgStops}</linearGradient>
      <radialGradient id="ambientGlow" cx="${glowCx}" cy="${glowCy}" r="62%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="${glowOpacity}"/>
        <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="secondaryGlow" cx="${secGlowCx}" cy="${secGlowCy}" r="58%">
        <stop offset="0%" stop-color="${secondaryColor}" stop-opacity="${secOpacity}"/>
        <stop offset="100%" stop-color="${secondaryColor}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="domeSheen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${domeTopOp}"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="${domeBotOp}"/>
      </linearGradient>
      <linearGradient id="cardSheenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${isDark ? '0.26' : '0.82'}"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <pattern id="dotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="0.85" fill="${dotColor}" opacity="${dotOpacity}"/>
      </pattern>
      <linearGradient id="rimStroke" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${rimTopColor}" stop-opacity="${rimTopOpacity}"/>
        <stop offset="42%" stop-color="${theme.border}" stop-opacity="1"/>
        <stop offset="100%" stop-color="${theme.border}" stop-opacity="1"/>
      </linearGradient>
      <linearGradient id="innerRimStroke" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${innerRimOpacity}"/>
        <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="topAccentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="0"/>
        <stop offset="25%" stop-color="${accentColor}" stop-opacity="0.92"/>
        <stop offset="75%" stop-color="${accentColor}" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="tileGlass" x1="0%" y1="0%" x2="0%" y2="100%">${tileStops}</linearGradient>
    </defs>
    ${shadowRects}
    <g clip-path="url(#cardClip)">
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="url(#bgGrad)"/>
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="url(#ambientGlow)"/>
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="url(#secondaryGlow)"/>
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="url(#dotGrid)"/>
      <path d="${domePath}" fill="url(#domeSheen)"/>
      ${sheenEl}
      ${accentBarEl}
    </g>
    <rect x="${cardX + 1.5}" y="${cardY + 1.5}" width="${cardW - 3}" height="${cardH - 3}" rx="${Math.max(4, radius - 1.5)}" fill="none" stroke="url(#innerRimStroke)" stroke-width="1"/>
    <rect x="${cardX + 0.5}" y="${cardY + 0.5}" width="${cardW - 1}" height="${cardH - 1}" rx="${radius}" fill="none" stroke="url(#rimStroke)" stroke-width="1"/>
  `;
}

function glossChip(x, y, w, h, rx, theme, mode, options = {}) {
  const { stroke = theme.border, strokeOpacity = 1, fill = 'url(#tileGlass)', strokeWidth = 1 } = options;
  const isDark = mode === 'dark';
  const shadowColor = isDark ? '#000000' : '#064E4A';
  const shadowOp = isDark ? '0.32' : '0.06';
  const hiOp = isDark ? '0.16' : '0.88';
  const inset = Math.min(rx, 8);
  return `
    <rect x="${x}" y="${(y + 2).toFixed(1)}" width="${w}" height="${h}" rx="${rx}" fill="${shadowColor}" opacity="${shadowOp}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-opacity="${strokeOpacity}" stroke-width="${strokeWidth}"/>
    <line x1="${(x + inset).toFixed(1)}" y1="${(y + 1).toFixed(1)}" x2="${(x + w - inset).toFixed(1)}" y2="${(y + 1).toFixed(1)}" stroke="#FFFFFF" stroke-opacity="${hiOp}" stroke-width="1" stroke-linecap="round"/>
  `;
}

function sampleBadge(x, y, theme) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect width="98" height="22" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="49" y="15" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.muted}">Sample data</text>
    </g>
  `;
}

// 1. Bento Profile (474 x 300)
async function renderBentoProfile(config, avatarUri, theme, mode, fonts) {
  const width = 474;
  const height = 300;
  const isDark = mode === 'dark';
  const nodeLabel = `NODE // ${config.nodeId || 'LJRUI-HOME'}`;
  const coordsLabel = `HCM · ${config.coords || '10.8°N 106.7°E'}`;
  const statusLabel = 'ONLINE';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const shadowColor = isDark ? '#000000' : '#064E4A';

  const extraCss = `
    ${sheenCss(width, 12)}
    @keyframes radarSpin {
      0% { transform: rotate(0deg); opacity: 0.72; }
      50% { opacity: 0.96; }
      100% { transform: rotate(360deg); opacity: 0.72; }
    }
    @keyframes radarSpinRev {
      0% { transform: rotate(360deg); opacity: 0.42; }
      50% { opacity: 0.75; }
      100% { transform: rotate(0deg); opacity: 0.42; }
    }
    @keyframes statusBlink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }
    .radar-ring {
      transform-origin: 237px 146px;
      animation: radarSpin 18s linear infinite;
    }
    .radar-ring-outer {
      transform-origin: 237px 146px;
      animation: radarSpinRev 26s linear infinite;
    }
    .online-dot {
      animation: statusBlink 2.8s ease-in-out infinite;
    }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '50%', glowCy: '48%', sheenDelay: '1.5s' })}
    <defs>
      <clipPath id="avatarSquircle"><rect x="155" y="64" width="164" height="164" rx="28"/></clipPath>
      <linearGradient id="avatarGlassHi" x1="0%" y1="0%" x2="80%" y2="80%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${isDark ? '0.16' : '0.28'}"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
    </defs>

    <text x="24" y="34" font-size="11" font-weight="700" fill="${theme.muted}">${escapeXml(nodeLabel)}</text>

    ${glossChip(374, 18, 76, 22, 11, theme, mode)}
    <circle cx="390" cy="29" r="5" fill="${accent}" opacity="0.22"/>
    <circle class="online-dot" cx="390" cy="29" r="3" fill="${accent}"/>
    <text x="401" y="33" font-size="10.5" font-weight="700" fill="${theme.text}">${statusLabel}</text>

    <circle cx="237" cy="146" r="103" fill="none" stroke="${theme.border}" stroke-width="1" stroke-dasharray="3 6"/>
    <circle class="fx-overlay radar-ring-outer" cx="237" cy="146" r="103" fill="none" stroke="${accent}" stroke-width="1.2" stroke-dasharray="26 44 10 44" stroke-linecap="round"/>
    <circle class="fx-overlay radar-ring" cx="237" cy="146" r="93" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="34 24 12 24" stroke-linecap="round"/>

    <rect x="150" y="64" width="174" height="174" rx="32" fill="${shadowColor}" opacity="${isDark ? '0.45' : '0.10'}"/>
    <rect x="151" y="60" width="172" height="172" rx="31" fill="url(#tileGlass)" stroke="${theme.border}" stroke-width="1"/>
    <rect x="152.5" y="61.5" width="169" height="169" rx="29.5" fill="none" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.16' : '0.82'}" stroke-width="1"/>
    <g clip-path="url(#avatarSquircle)">
      <image href="${avatarUri}" x="155" y="64" width="164" height="164" preserveAspectRatio="xMidYMid slice"/>
      <rect x="155" y="64" width="164" height="164" fill="#0F766E" opacity="${isDark ? '0.16' : '0.08'}"/>
      <path d="M155 64 L296 64 Q218 106 155 164 Z" fill="url(#avatarGlassHi)"/>
    </g>
    <rect x="155" y="64" width="164" height="164" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.58" stroke-width="1.5"/>

    ${glossChip(92, 253, 290, 28, 9, theme, mode)}
    <g transform="translate(108, 259)" fill="none" stroke="${accent}" stroke-width="1.6">
      <path d="M8 1.5C5.1 1.5 2.75 3.85 2.75 6.75c0 3.94 5.25 9.25 5.25 9.25s5.25-5.31 5.25-9.25c0-2.9-2.35-5.25-5.25-5.25z"/>
      <circle cx="8" cy="6.75" r="1.8" fill="${accent}"/>
    </g>
    <text x="132" y="271" font-size="11.5" font-weight="700" fill="${theme.muted}">${escapeXml(coordsLabel)}</text>
  `;

  return wrapSvg({
    width,
    height,
    fonts,
    textContent: `${nodeLabel} ${statusLabel} ${coordsLabel}`,
    extraCss,
    body,
  });
}

// 2. Bento Overview (782 x 300)
async function renderBentoOverview(config, data, theme, mode, fonts) {
  const width = 782;
  const height = 300;
  const isDark = mode === 'dark';
  const cardX = 8;
  const cardY = 4;
  const cardW = 766;
  const cardH = 286;
  const rx = 18;
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const waveAccent = isDark ? '#5EEAD4' : '#0D9488';
  const waveCyan = isDark ? '#38BDF8' : '#06B6D4';
  const wordmark = config.shortName || 'LJRUI';
  const displayName = config.displayName || 'Lý Minh Khang';
  const role = config.role;
  const pills = [
    config.org || 'Hutech/Code',
    'ljrui.id.vn',
    `@${config.username}`,
  ];
  const kpis = [
    { label: 'Contrib 1y', value: String(data.stats.totalContributions) },
    { label: 'Commits', value: String(data.stats.commits) },
    { label: 'PRs', value: String(data.stats.prs) },
    { label: 'Public Repos', value: String(data.stats.repos) },
  ];

  // C1 periodic cubic-Hermite spline so +/-780px horizontal CSS loops are seamless.
  function buildPeriodicWavePath({ yBase, amp1, amp2 = 0, phase1 = 0, phase2 = 0, period = 780, cycles = 2, stepsPerPeriod = 12, bottomY = null }) {
    const dx = period / stepsPerPeriod;
    const totalSteps = (period * cycles) / dx;
    const w1 = (2 * Math.PI) / period;
    const w2 = (4 * Math.PI) / period;
    const yAt = (x) => yBase - amp1 * Math.sin(w1 * x + phase1) - amp2 * Math.sin(w2 * x + phase2);
    const dyAt = (x) => -amp1 * w1 * Math.cos(w1 * x + phase1) - amp2 * w2 * Math.cos(w2 * x + phase2);

    let d = `M 0 ${yAt(0).toFixed(2)}`;
    for (let i = 0; i < totalSteps; i++) {
      const x0 = i * dx;
      const x1 = (i + 1) * dx;
      const y0 = yAt(x0);
      const y1 = yAt(x1);
      const cp1x = x0 + dx / 3;
      const cp1y = y0 + (dyAt(x0) * dx) / 3;
      const cp2x = x1 - dx / 3;
      const cp2y = y1 - (dyAt(x1) * dx) / 3;
      d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }
    if (bottomY !== null) {
      d += ` L ${(period * cycles).toFixed(0)} ${bottomY} L 0 ${bottomY} Z`;
    }
    return d;
  }

  const wave1Path = buildPeriodicWavePath({ yBase: 168, amp1: 22, amp2: 8, phase1: 0.2, phase2: 1.1, bottomY: 300 });
  const wave2Crest = buildPeriodicWavePath({ yBase: 192, amp1: 19, amp2: 7, phase1: 1.8, phase2: 0.4, bottomY: null });
  const wave2Path = `${wave2Crest} L 1560 300 L 0 300 Z`;
  const wave3Crest = buildPeriodicWavePath({ yBase: 218, amp1: 15, amp2: 6, phase1: 3.2, phase2: 2.0, bottomY: null });
  const wave3Path = `${wave3Crest} L 1560 300 L 0 300 Z`;
  const wave4Path = buildPeriodicWavePath({ yBase: 126, amp1: 16, amp2: 6, phase1: 0.9, phase2: 2.6, bottomY: null });

  let pillsSvg = '';
  let px = 30;
  pills.forEach((pill, idx) => {
    const pw = Math.round(pill.length * 7.8 + 26);
    const isDomain = idx === 1;
    const chip = isDomain
      ? glossChip(px, 152, pw, 28, 9, theme, mode, { fill: 'url(#domainPillGrad)', stroke: waveAccent, strokeOpacity: '0.72' })
      : glossChip(px, 152, pw, 28, 9, theme, mode);
    const dotHalo = isDomain
      ? `<circle class="fx-overlay beacon-halo" cx="${px + 13}" cy="166" r="5.5" fill="${waveAccent}"/>`
      : '';
    const dotColor = isDomain ? waveAccent : accent;
    const textFill = isDomain ? (isDark ? '#CCFBF1' : '#064E4A') : theme.text;
    pillsSvg += `
      ${chip}
      ${dotHalo}
      <circle cx="${px + 13}" cy="166" r="3" fill="${dotColor}"/>
      <text x="${px + 22}" y="170" font-size="11.5" font-weight="700" fill="${textFill}">${escapeXml(pill)}</text>
    `;
    px += pw + 10;
  });

  let kpisSvg = '';
  const kpiW = 172;
  const kpiGap = 11;
  const maxKpi = Math.max(1, ...kpis.map((item) => Number(item.value) || 0));
  kpis.forEach((k, idx) => {
    const kx = 30 + idx * (kpiW + kpiGap);
    const isHero = idx === 0;
    const ratio = clamp(Math.log10((Number(k.value) || 0) + 1) / Math.log10(maxKpi + 1), 0.22, 1);
    const barW = Math.round(144 * ratio);
    const bgAttr = isHero
      ? `fill="url(#kpiHeroGlass)" stroke="${waveAccent}" stroke-opacity="0.65" stroke-width="1.1"`
      : `fill="url(#kpiTileGlass)" stroke="${theme.border}" stroke-width="1"`;
    const cornerDot = isHero
      ? ''
      : `<circle cx="${kx + kpiW - 14}" cy="211" r="2.8" fill="${waveAccent}" opacity="0.80"/>`;
    const glintEl = isHero
      ? `<rect class="fx-overlay kpi-glint" x="${kx + 14}" y="260" width="28" height="3.5" rx="1.75" fill="#FFFFFF"/>`
      : '';
    kpisSvg += `
      <rect x="${kx}" y="198" width="${kpiW}" height="78" rx="14" fill="${isDark ? '#000000' : '#064E4A'}" opacity="${isDark ? '0.34' : '0.06'}"/>
      <rect x="${kx}" y="196" width="${kpiW}" height="78" rx="14" ${bgAttr}/>
      <line x1="${kx + 10}" y1="197" x2="${kx + kpiW - 10}" y2="197" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.24' : '0.85'}" stroke-width="1" stroke-linecap="round"/>
      ${cornerDot}
      <text class="sg" x="${kx + 14}" y="232" font-size="28" font-weight="700" fill="${isHero ? 'url(#kpiNumGrad)' : theme.text}">${escapeXml(k.value)}</text>
      <text x="${kx + 14}" y="250" font-size="10.5" font-weight="700" fill="${theme.muted}">${escapeXml(k.label)}</text>
      <rect x="${kx + 14}" y="260" width="144" height="3.5" rx="1.75" fill="${waveAccent}" opacity="0.18"/>
      <rect x="${kx + 14}" y="260" width="${barW}" height="3.5" rx="1.75" fill="url(#kpiBarGrad)"/>
      ${glintEl}
    `;
  });

  const statusBadge = data.isSample
    ? sampleBadge(654, 20, theme)
    : `
      ${glossChip(662, 20, 90, 22, 6, theme, mode)}
      <circle cx="675" cy="31" r="3" fill="${accent}"/>
      <text x="684" y="34.5" font-size="10" font-weight="700" fill="${theme.text}">LIVE SYNC</text>
    `;

  const extraCss = `
    ${sheenCss(width, 12)}
    @keyframes waveLeft18 {
      0% { transform: translateX(0px); }
      100% { transform: translateX(-780px); }
    }
    @keyframes waveRight14 {
      0% { transform: translateX(-780px); }
      100% { transform: translateX(0px); }
    }
    @keyframes waveLeft10 {
      0% { transform: translateX(0px); }
      100% { transform: translateX(-780px); }
    }
    @keyframes waveRight8 {
      0% { transform: translateX(-780px); }
      100% { transform: translateX(0px); }
    }
    @keyframes waveRibbonGlow {
      0% { stroke-dashoffset: 1560; opacity: 0.78; }
      100% { stroke-dashoffset: 0; opacity: 0.78; }
    }
    @keyframes rippleExpand {
      0% { transform: scale(0.35); opacity: 0; }
      12% { opacity: 0.65; }
      100% { transform: scale(1.95); opacity: 0; }
    }
    @keyframes wordSweep {
      0%, 10% { transform: translateX(-110px) skewX(-20deg); opacity: 0; }
      18% { opacity: 0.92; }
      38% { opacity: 0.92; }
      48%, 100% { transform: translateX(300px) skewX(-20deg); opacity: 0; }
    }
    @keyframes underlineGlint {
      0%, 16% { transform: translateX(0px); opacity: 0; }
      32% { opacity: 0.85; }
      64% { opacity: 0.85; }
      82%, 100% { transform: translateX(152px); opacity: 0; }
    }
    @keyframes beaconHalo {
      0%, 100% { opacity: 0.16; }
      50% { opacity: 0.56; }
    }
    @keyframes kpiGlint {
      0%, 20% { transform: translateX(0px); opacity: 0; }
      35% { opacity: 0.72; }
      65% { opacity: 0.72; }
      80%, 100% { transform: translateX(116px); opacity: 0; }
    }
    .wave-1 { animation: waveLeft18 18s linear infinite; }
    .wave-2 { animation: waveRight14 14s linear infinite; }
    .wave-3 { animation: waveLeft10 10.5s linear infinite; }
    .wave-4 { animation: waveRight8 8.5s linear infinite; }
    .wave-ribbon-glow { animation: waveRibbonGlow 4.2s linear infinite; }
    .ripple-ring { transform-origin: 0px 0px; animation: rippleExpand 4.5s ease-out infinite; }
    .word-sweep { animation: wordSweep 4.8s ease-in-out infinite; }
    .underline-glint { animation: underlineGlint 4.4s ease-in-out infinite; }
    .beacon-halo { animation: beaconHalo 2.8s ease-in-out infinite; }
    .kpi-glint { animation: kpiGlint 4.2s ease-in-out infinite; }
  `;

  const wave3Highlight = isDark
    ? ''
    : `<path d="${wave3Crest}" transform="translate(0, 1.3)" fill="none" stroke="#FFFFFF" stroke-opacity="0.58" stroke-width="1"/>`;

  const body = `
    ${glassCard(width, height, theme, mode, {
      topAccentBar: true,
      accentColor: isDark ? '#14B8A6' : '#0D9488',
      secondaryColor: '#06B6D4',
      glowCx: '18%',
      glowCy: '22%',
      sheenDelay: '0.5s',
    })}
    <defs>
      <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#0F766E' : '#5EEAD4'}" stop-opacity="${isDark ? '0.38' : '0.24'}"/>
        <stop offset="100%" stop-color="${isDark ? '#064E4A' : '#0D9488'}" stop-opacity="${isDark ? '0.48' : '0.09'}"/>
      </linearGradient>
      <linearGradient id="waveGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#14B8A6' : '#2DD4BF'}" stop-opacity="${isDark ? '0.32' : '0.24'}"/>
        <stop offset="100%" stop-color="${isDark ? '#0891B2' : '#06B6D4'}" stop-opacity="${isDark ? '0.20' : '0.09'}"/>
      </linearGradient>
      <linearGradient id="waveGrad3" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#2DD4BF' : '#14B8A6'}" stop-opacity="${isDark ? '0.26' : '0.22'}"/>
        <stop offset="100%" stop-color="${isDark ? '#06B6D4' : '#0EA5E9'}" stop-opacity="${isDark ? '0.16' : '0.08'}"/>
      </linearGradient>
      <linearGradient id="waveRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${isDark ? '#CCFBF1' : '#0F766E'}"/>
        <stop offset="50%" stop-color="${isDark ? '#5EEAD4' : '#14B8A6'}"/>
        <stop offset="100%" stop-color="${isDark ? '#38BDF8' : '#06B6D4'}"/>
      </linearGradient>
      <linearGradient id="ljruiLiquidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#FFFFFF' : '#042F2E'}"/>
        <stop offset="${isDark ? '40%' : '46%'}" stop-color="${isDark ? '#E6FFFA' : '#0F766E'}"/>
        <stop offset="${isDark ? '75%' : '80%'}" stop-color="${isDark ? '#5EEAD4' : '#0891B2'}"/>
        <stop offset="100%" stop-color="${isDark ? '#38BDF8' : '#0284C7'}"/>
      </linearGradient>
      <clipPath id="ljruiHeroClip">
        <text class="sg" x="30" y="90" text-anchor="start" font-size="68" font-weight="700" letter-spacing="4">${escapeXml(wordmark)}</text>
      </clipPath>
      <linearGradient id="ljruiSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="underlineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${waveAccent}" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="${waveCyan}" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${waveCyan}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="domainPillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#0E4544' : '#D3F5F1'}"/>
        <stop offset="100%" stop-color="${isDark ? '#092B2C' : '#B6ECE6'}"/>
      </linearGradient>
      <linearGradient id="kpiHeroGlass" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#124143' : '#E4F8F5'}" stop-opacity="${isDark ? '0.80' : '0.86'}"/>
        <stop offset="100%" stop-color="${isDark ? '#0A2527' : '#C5ECE6'}" stop-opacity="${isDark ? '0.76' : '0.82'}"/>
      </linearGradient>
      <linearGradient id="kpiTileGlass" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#143538' : '#FFFFFF'}" stop-opacity="${isDark ? '0.78' : '0.84'}"/>
        <stop offset="100%" stop-color="${isDark ? '#0A1D1F' : '#EBF6F5'}" stop-opacity="${isDark ? '0.74' : '0.76'}"/>
      </linearGradient>
      <linearGradient id="kpiNumGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#FFFFFF' : '#042F2E'}"/>
        <stop offset="100%" stop-color="${isDark ? '#5EEAD4' : '#0D9488'}"/>
      </linearGradient>
      <linearGradient id="kpiBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${waveAccent}"/>
        <stop offset="100%" stop-color="${waveCyan}"/>
      </linearGradient>
    </defs>

    <g clip-path="url(#cardClip)">
      <g class="wave-1">
        <path d="${wave1Path}" fill="url(#waveGrad1)"/>
      </g>
      <g class="wave-2">
        <path d="${wave2Path}" fill="url(#waveGrad2)"/>
        <path class="wave-crest-2" d="${wave2Crest}" fill="none" stroke="${isDark ? '#99F6E4' : '#0D9488'}" stroke-opacity="${isDark ? '0.36' : '0.34'}" stroke-width="1.2"/>
      </g>
      <g class="wave-3">
        <path d="${wave3Path}" fill="url(#waveGrad3)"/>
        <path d="${wave3Crest}" fill="none" stroke="${isDark ? '#E6FFFA' : '#0F766E'}" stroke-opacity="${isDark ? '0.46' : '0.44'}" stroke-width="1.4"/>
        ${wave3Highlight}
      </g>
      <g class="wave-4">
        <path d="${wave4Path}" fill="none" stroke="url(#waveRibbonGrad)" stroke-width="${isDark ? '2' : '1.9'}" opacity="${isDark ? '0.42' : '0.34'}"/>
        <path class="fx-overlay wave-ribbon-glow" d="${wave4Path}" fill="none" stroke="${isDark ? '#FFFFFF' : '#06B6D4'}" stroke-opacity="${isDark ? '0.92' : '0.72'}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="110 1450"/>
      </g>

      <g transform="translate(632, 92)">
        <circle cx="0" cy="0" r="32" fill="none" stroke="${waveAccent}" stroke-opacity="${isDark ? '0.20' : '0.24'}" stroke-width="1"/>
        <circle cx="0" cy="0" r="58" fill="none" stroke="${waveAccent}" stroke-opacity="${isDark ? '0.12' : '0.14'}" stroke-width="1"/>
        <path d="M -22 -39 A 45 45 0 0 0 -22 39" fill="none" stroke="${waveAccent}" stroke-opacity="${isDark ? '0.24' : '0.32'}" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M -36 -62 A 72 72 0 0 0 -36 62" fill="none" stroke="${waveAccent}" stroke-opacity="${isDark ? '0.24' : '0.32'}" stroke-width="1" stroke-linecap="round"/>
        <circle class="fx-overlay ripple-ring" cx="0" cy="0" r="34" fill="none" stroke="${waveAccent}" stroke-width="1.5"/>
        <circle class="fx-overlay ripple-ring" style="animation-delay: 1.5s" cx="0" cy="0" r="34" fill="none" stroke="${waveAccent}" stroke-width="1.5"/>
        <circle class="fx-overlay ripple-ring" style="animation-delay: 3.0s" cx="0" cy="0" r="34" fill="none" stroke="${waveAccent}" stroke-width="1.5"/>
        <circle cx="0" cy="0" r="9" fill="${waveAccent}" opacity="${isDark ? '0.24' : '0.20'}"/>
        <circle cx="0" cy="0" r="3.8" fill="${waveAccent}"/>
        <circle cx="0" cy="0" r="1.7" fill="#FFFFFF"/>
      </g>
    </g>

    <rect x="${cardX + 1.5}" y="${cardY + 1.5}" width="${cardW - 3}" height="${cardH - 3}" rx="${rx - 1.5}" fill="none" stroke="url(#innerRimStroke)" stroke-width="1"/>
    <rect x="${cardX + 0.5}" y="${cardY + 0.5}" width="${cardW - 1}" height="${cardH - 1}" rx="${rx}" fill="none" stroke="url(#rimStroke)" stroke-width="1"/>

    <text class="sg" x="30" y="${isDark ? '94' : '93'}" text-anchor="start" font-size="68" font-weight="700" letter-spacing="4" fill="${isDark ? '#021316' : '#064E4A'}" opacity="${isDark ? '0.50' : '0.16'}">${escapeXml(wordmark)}</text>
    <text class="sg" x="${isDark ? '34' : '33.5'}" y="${isDark ? '92' : '91.5'}" text-anchor="start" font-size="68" font-weight="700" letter-spacing="4" fill="none" stroke="${isDark ? '#5EEAD4' : '#0D9488'}" stroke-width="1.15" stroke-opacity="${isDark ? '0.30' : '0.24'}">${escapeXml(wordmark)}</text>
    <text class="sg" x="30" y="90" text-anchor="start" font-size="68" font-weight="700" letter-spacing="4" fill="#14B8A6" stroke="${isDark ? '#2DD4BF' : '#14B8A6'}" stroke-width="${isDark ? '4.5' : '4'}" stroke-opacity="${isDark ? '0.22' : '0.14'}">${escapeXml(wordmark)}</text>
    <text class="sg" x="30" y="90" text-anchor="start" font-size="68" font-weight="700" letter-spacing="4" fill="url(#ljruiLiquidGrad)" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.38' : '0.35'}" stroke-width="${isDark ? '0.65' : '0.6'}">${escapeXml(wordmark)}</text>
    <g clip-path="url(#ljruiHeroClip)">
      <g class="fx-overlay word-sweep">
        <rect x="15" y="18" width="74" height="90" fill="url(#ljruiSweepGrad)" opacity="${isDark ? '0.68' : '0.72'}"/>
        <rect x="96" y="18" width="22" height="90" fill="${isDark ? 'url(#ljruiSweepGrad)' : '#CCFBF1'}" opacity="${isDark ? '0.95' : '0.92'}"/>
      </g>
    </g>

    <rect x="30" y="102" width="188" height="3" rx="1.5" fill="url(#underlineGrad)"/>
    <rect class="fx-overlay underline-glint" x="30" y="102" width="36" height="3" rx="1.5" fill="#FFFFFF"/>

    <line x1="262" y1="36" x2="262" y2="96" stroke="${theme.border}" stroke-width="1"/>
    <text class="sg" x="278" y="64" font-size="25" font-weight="700" fill="${theme.text}">${escapeXml(displayName)}</text>
    <text x="278" y="86" font-size="10.8" font-weight="700" fill="${theme.muted}">SYSTEMS · COMPUTER NETWORKS · E2EE LAN</text>

    ${statusBadge}

    <rect x="30" y="119" width="3" height="17" rx="1.5" fill="url(#kpiBarGrad)"/>
    <text class="sg" x="41" y="133" font-size="15.5" font-weight="500" fill="${theme.text}">${escapeXml(role)}</text>

    ${pillsSvg}
    ${kpisSvg}
  `;

  const textSample = `${wordmark} ${displayName} SYSTEMS COMPUTER NETWORKS E2EE LAN ${data.isSample ? 'Sample data' : 'LIVE SYNC'} ${role} ${pills.join(' ')} ${kpis.map((k) => `${k.label} ${k.value}`).join(' ')}`;

  return wrapSvg({ width, height, fonts, textContent: textSample, extraCss, body });
}

// 3. Topology Hub (1280 x 390)
async function renderTopology(config, theme, mode, fonts) {
  const width = 1280;
  const height = 390;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  let textSample = 'NETWORK TOPOLOGY ljrui.id.vn CORE HUB E2EE · LAN · APPS Journey Log ';

  const clusters = config.topologyClusters || [];
  const journey = (config.journey || []).slice(0, 3);

  function renderClusterPod(cluster, boxX, boxY, boxW, boxH, cols) {
    textSample += `${cluster.title} `;
    const padX = 14;
    const headerY = boxY + 26;
    const pillGap = 8;
    const innerW = boxW - padX * 2;
    const pillH = cols === 4 ? 42 : 40;
    const startY = boxY + 42;

    let itemsSvg = '';
    for (let rowStart = 0; rowStart < cluster.items.length; rowStart += cols) {
      const rowItems = cluster.items.slice(rowStart, rowStart + cols);
      const rowIdx = Math.floor(rowStart / cols);
      const py = startY + rowIdx * (pillH + 10);
      const availW = innerW - pillGap * (rowItems.length - 1);

      let widths;
      if (cols === 4) {
        const weights = rowItems.map((it) => Math.max(4, it.length + 3.5));
        const totalW = weights.reduce((a, b) => a + b, 0);
        widths = weights.map((w) => (w / totalW) * availW);
      } else {
        widths = rowItems.map(() => availW / rowItems.length);
      }

      let curX = boxX + padX;
      rowItems.forEach((item, cIdx) => {
        const pillW = widths[cIdx];
        const px = curX;
        curX += pillW + pillGap;
        const iconPath = lookupIconPath(item);
        textSample += `${item} `;

        const iconSvg = iconPath
          ? `<g transform="translate(${(px + 9).toFixed(1)}, ${py + (pillH - 16) / 2}) scale(0.67)">
               <path d="${escapeXml(iconPath)}" fill="${accent}"/>
             </g>`
          : `<circle cx="${(px + 16).toFixed(1)}" cy="${py + pillH / 2}" r="4" fill="${accent}"/>`;

        const labelX = cols === 4 ? px + 28 : px + 34;
        const fontSize = cols === 4 && item.length > 8 ? '11' : '11.5';

        itemsSvg += `
          ${glossChip(Number(px.toFixed(1)), py, Number(pillW.toFixed(1)), pillH, 9, theme, mode)}
          ${iconSvg}
          <text x="${labelX.toFixed(1)}" y="${py + pillH / 2 + 4}" font-size="${fontSize}" font-weight="700" fill="${theme.text}">${escapeXml(item)}</text>
        `;
      });
    }

    return `
      ${glossChip(boxX, boxY, boxW, boxH, 14, theme, mode)}
      <circle cx="${boxX + 18}" cy="${headerY - 4}" r="3.5" fill="${accent}"/>
      <text class="sg" x="${boxX + 29}" y="${headerY}" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(cluster.title)}</text>
      <line x1="${boxX + 14}" y1="${boxY + 34}" x2="${boxX + boxW - 14}" y2="${boxY + 34}" stroke="${theme.border}" stroke-width="1"/>
      ${itemsSvg}
    `;
  }

  function renderJourneyPod(boxX, boxY, boxW, boxH) {
    let rowsSvg = '';
    journey.forEach((entry, idx) => {
      const ry = boxY + 58 + idx * 30;
      const dotColor = entry.active ? accent : theme.squares[2];
      textSample += `${entry.date} ${entry.msg} `;
      rowsSvg += `
        <circle cx="${boxX + 20}" cy="${ry - 4}" r="${entry.active ? 4.5 : 3.5}" fill="${dotColor}"/>
        <text x="${boxX + 34}" y="${ry}" font-size="11.5" font-weight="700" fill="${accent}">${escapeXml(entry.date)}</text>
        <text x="${boxX + 98}" y="${ry}" font-size="11.5" font-weight="${entry.active ? '700' : '400'}" fill="${theme.text}">${escapeXml(entry.msg)}</text>
      `;
    });

    return `
      ${glossChip(boxX, boxY, boxW, boxH, 14, theme, mode)}
      <circle cx="${boxX + 18}" cy="${boxY + 22}" r="3.5" fill="${accent}"/>
      <text class="sg" x="${boxX + 29}" y="${boxY + 26}" font-size="14" font-weight="700" fill="${theme.text}">Journey Log</text>
      <line x1="${boxX + 14}" y1="${boxY + 34}" x2="${boxX + boxW - 14}" y2="${boxY + 34}" stroke="${theme.border}" stroke-width="1"/>
      <line x1="${boxX + 20}" y1="${boxY + 54}" x2="${boxX + 20}" y2="${boxY + 114}" stroke="${theme.border}" stroke-width="1.5"/>
      ${rowsSvg}
    `;
  }

  // 4 symmetric Bezier curves from core (640, 195) to the 4 corner pods
  const routes = [
    { d: 'M 564 176 C 492 176, 480 110, 418 110', delay: '0s' },
    { d: 'M 564 214 C 492 214, 480 280, 418 280', delay: '0.8s' },
    { d: 'M 716 176 C 788 176, 800 114, 862 114', delay: '0.4s' },
    { d: 'M 716 214 C 788 214, 800 282, 862 282', delay: '1.2s' },
  ];

  const routesSvg = routes
    .map(
      (r) => `
      <path d="${r.d}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity="0.16"/>
      <path d="${r.d}" fill="none" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>
      <path class="fx-overlay pkt-pulse" style="animation-delay:${r.delay}" d="${r.d}" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
    `,
    )
    .join('');

  const extraCss = `
    ${sheenCss(width, 14)}
    @keyframes pktPulse {
      0% { stroke-dashoffset: 240; opacity: 0; }
      18%, 78% { opacity: 0.96; }
      100% { stroke-dashoffset: -240; opacity: 0; }
    }
    @keyframes coreRingPulse {
      0%, 100% { transform: scale(1); opacity: 0.45; }
      50% { transform: scale(1.07); opacity: 0.16; }
    }
    .pkt-pulse {
      stroke-dasharray: 28 212;
      animation: pktPulse 3.4s linear infinite;
    }
    .core-pulse-outer {
      transform-origin: 640px 195px;
      animation: coreRingPulse 4.2s ease-in-out infinite;
    }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '50%', glowCy: '50%', sheenDelay: '2.5s' })}
    <defs>
      <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="${isDark ? '0.28' : '0.18'}"/>
        <stop offset="70%" stop-color="${accent}" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="coreSphereGrad" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="${isDark ? '#1A474A' : '#FFFFFF'}"/>
        <stop offset="62%" stop-color="${isDark ? '#0B2325' : '#EBF6F5'}"/>
        <stop offset="100%" stop-color="${isDark ? '#051314' : '#D5ECEA'}"/>
      </radialGradient>
    </defs>
    <text x="32" y="26" font-size="11" font-weight="700" fill="${theme.muted}">NETWORK TOPOLOGY</text>
    <text x="1248" y="26" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">CORE HUB // 4 SUBNETS</text>

    ${routesSvg}

    <circle cx="640" cy="195" r="96" fill="url(#coreHalo)"/>
    <circle class="fx-overlay core-pulse-outer" cx="640" cy="195" r="98" fill="none" stroke="${accent}" stroke-width="1.2" stroke-dasharray="6 6"/>
    <circle cx="640" cy="195" r="82" fill="none" stroke="${theme.border}" stroke-width="1.2"/>
    <circle cx="640" cy="198" r="74" fill="${isDark ? '#000000' : '#064E4A'}" opacity="${isDark ? '0.45' : '0.09'}"/>
    <circle cx="640" cy="195" r="74" fill="url(#coreSphereGrad)" stroke="${accent}" stroke-width="1.8"/>
    <path d="M 588 158 A 62 62 0 0 1 686 150" fill="none" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.26' : '0.88'}" stroke-width="2.2" stroke-linecap="round"/>
    <text x="640" y="170" text-anchor="middle" font-size="10" font-weight="700" fill="${accent}">CORE NODE</text>
    <text class="sg" x="640" y="198" text-anchor="middle" font-size="18.5" font-weight="700" fill="${theme.text}">ljrui.id.vn</text>
    <text x="640" y="220" text-anchor="middle" font-size="10" font-weight="400" fill="${theme.muted}">E2EE · LAN · APPS</text>

    <circle cx="564" cy="176" r="3.5" fill="${accent}"/>
    <circle cx="564" cy="214" r="3.5" fill="${accent}"/>
    <circle cx="716" cy="176" r="3.5" fill="${accent}"/>
    <circle cx="716" cy="214" r="3.5" fill="${accent}"/>

    ${clusters[0] ? renderClusterPod(clusters[0], 32, 38, 386, 146, 2) : ''}
    ${clusters[1] ? renderClusterPod(clusters[1], 32, 206, 386, 146, 2) : ''}
    ${clusters[2] ? renderClusterPod(clusters[2], 862, 38, 386, 152, 4) : ''}
    ${renderJourneyPod(862, 206, 386, 146)}
  `;

  return wrapSvg({
    width,
    height,
    fonts,
    textContent: `${textSample} CORE HUB // 4 SUBNETS`,
    extraCss,
    body,
  });
}

// 4. Wave Activity (794 x 310)
function buildCatmullRomPath(points, plotTop, plotBottom) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6, plotTop, plotBottom);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6, plotTop, plotBottom);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

async function renderWaveActivity(data, theme, mode, fonts) {
  const width = 794;
  const height = 310;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const weeks = (data.calendar?.weeks || []).slice(-53);
  const weeklyTotals = weeks.map((w) =>
    (w.contributionDays || []).reduce((sum, day) => sum + (day.contributionCount || 0), 0),
  );

  // Group into 2-week buckets (~27 points) then smooth gently [0.2, 0.6, 0.2] while keeping 53 raw bars below
  const rawBuckets = [];
  for (let i = 0; i < weeklyTotals.length; i += 2) {
    const slice = weeklyTotals.slice(i, i + 2);
    const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
    rawBuckets.push(avg);
  }
  if (rawBuckets.length === 0) rawBuckets.push(0, 0);
  const buckets = rawBuckets.map((val, i, arr) => {
    if (arr.length < 2) return val;
    if (i === 0) return val * 0.75 + arr[1] * 0.25;
    if (i === arr.length - 1) return arr[i - 1] * 0.25 + val * 0.75;
    return arr[i - 1] * 0.2 + val * 0.6 + arr[i + 1] * 0.2;
  });

  const plotLeft = 32;
  const plotRight = 762;
  const plotTop = 76;
  const plotBottom = 200;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const maxBucket = Math.max(0, ...buckets);
  const maxWeek = Math.max(0, ...weeklyTotals);

  const points = buckets.map((val, i) => {
    const x = plotLeft + (buckets.length > 1 ? (i / (buckets.length - 1)) * plotW : plotW / 2);
    const y = maxBucket === 0 ? plotBottom : plotBottom - (val / maxBucket) * (plotH - 18);
    return { x, y, val };
  });

  const linePath = maxBucket === 0
    ? `M ${plotLeft} ${plotBottom} L ${plotRight} ${plotBottom}`
    : buildCatmullRomPath(points, plotTop, plotBottom);
  const areaPath = `${linePath} L ${plotRight} ${plotBottom} L ${plotLeft} ${plotBottom} Z`;

  // Peak bucket indicator
  let peakIdx = 0;
  buckets.forEach((v, i) => {
    if (v > buckets[peakIdx]) peakIdx = i;
  });
  const peakPt = points[peakIdx];
  const peakVal = Math.round(maxWeek);
  const peakLabel = `PEAK · ${peakVal}/wk`;
  const peakPillW = peakLabel.length * 7 + 16;
  const peakPillX = clamp(peakPt.x - peakPillW / 2, plotLeft, plotRight - peakPillW);
  const peakPillY = clamp(peakPt.y - 34, 54, plotBottom - 30);

  // 53 capsule oscilloscope bars
  const barStep = plotW / Math.max(1, weeklyTotals.length);
  const barW = Math.max(5, barStep - 4);
  let barsSvg = '';
  weeklyTotals.forEach((cnt, i) => {
    const bx = plotLeft + i * barStep + (barStep - barW) / 2;
    const bh = maxWeek === 0 ? 3 : Math.max(3, (cnt / maxWeek) * (plotH * 0.65));
    const by = plotBottom - bh;
    barsSvg += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="url(#waveBarGrad)"/>`;
  });

  // Grid reference lines
  const gridLines = [plotTop + 18, plotTop + 62, plotBottom].map(
    (gy) => `<line x1="${plotLeft}" y1="${gy}" x2="${plotRight}" y2="${gy}" stroke="${theme.border}" stroke-width="1" stroke-dasharray="3 5" opacity="0.65"/>`,
  ).join('');

  const longest = data.streaks.longest;
  const current = data.streaks.current;
  const longestRange = longest.start && longest.end ? `${longest.start} -> ${longest.end}` : 'No streak';
  const currentRange = current.start && current.end ? `${current.start} -> ${current.end}` : 'No active streak';
  const streakBase = Math.max(1, longest.count || 1);

  const footerStats = [
    { label: 'Total (1y)', value: String(data.stats.totalContributions), sub: 'contributions', ratio: 0.78 },
    { label: 'Current Streak', value: `${current.count}d`, sub: currentRange, ratio: clamp((current.count || 0) / streakBase, 0.14, 1) },
    { label: 'Longest Streak', value: `${longest.count}d`, sub: longestRange, highlight: true, ratio: 1 },
  ];

  let footerSvg = '';
  const fW = 236;
  const fGap = 11;
  let textSample = `ACTIVITY TELEMETRY 53 WEEKS Sample data ${peakLabel} `;
  footerStats.forEach((f, idx) => {
    const fx = 32 + idx * (fW + fGap);
    textSample += `${f.label} ${f.value} ${f.sub} `;
    const barTrackW = fW - 28;
    const barFillW = Math.round(barTrackW * f.ratio);
    const chipFill = f.highlight ? 'url(#streakHighlightGrad)' : 'url(#tileGlass)';
    const chipStroke = f.highlight ? accent : theme.border;
    footerSvg += `
      ${glossChip(fx, 218, fW, 68, 14, theme, mode, { fill: chipFill, stroke: chipStroke })}
      ${f.highlight ? `<circle cx="${fx + 18}" cy="234" r="3" fill="${accent}"/>` : ''}
      <text x="${fx + (f.highlight ? 27 : 15)}" y="238" font-size="11" font-weight="700" fill="${theme.muted}">${escapeXml(f.label)}</text>
      <text class="sg" x="${fx + fW - 14}" y="246" text-anchor="end" font-size="22" font-weight="700" fill="${f.highlight ? accent : theme.text}">${escapeXml(f.value)}</text>
      <text x="${fx + 15}" y="264" font-size="10.5" font-weight="400" fill="${theme.muted}">${escapeXml(f.sub)}</text>
      <rect x="${fx + 14}" y="274" width="${barTrackW}" height="4" rx="2" fill="${theme.border}" opacity="0.45"/>
      <rect x="${fx + 14}" y="274" width="${barFillW}" height="4" rx="2" fill="url(#waveChipBarGrad)"/>
    `;
  });

  const extraCss = `
    ${sheenCss(width, 13)}
    @keyframes waveRunner {
      0% { stroke-dashoffset: 1120; opacity: 0; }
      10% { opacity: 0.95; }
      85% { opacity: 0.95; }
      100% { stroke-dashoffset: -160; opacity: 0; }
    }
    @keyframes peakRipple {
      0% { transform: scale(1); opacity: 0.72; }
      75% { transform: scale(3.8); opacity: 0; }
      100% { transform: scale(3.8); opacity: 0; }
    }
    .wave-runner {
      stroke-dasharray: 95 1100;
      animation: waveRunner 5.5s linear infinite;
    }
    .peak-ripple {
      transform-origin: ${peakPt.x.toFixed(1)}px ${peakPt.y.toFixed(1)}px;
      animation: peakRipple 2.8s ease-out infinite;
    }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '25%', glowCy: '20%', sheenDelay: '1.2s' })}
    <defs>
      <linearGradient id="waveAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0.02"/>
      </linearGradient>
      <linearGradient id="waveStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${isDark ? '#14B8A6' : '#064E4A'}"/>
        <stop offset="50%" stop-color="${isDark ? '#5EEAD4' : '#0F766E'}"/>
        <stop offset="100%" stop-color="${isDark ? '#A7F3D0' : '#14B8A6'}"/>
      </linearGradient>
      <linearGradient id="waveBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.36"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0.04"/>
      </linearGradient>
      <linearGradient id="waveChipBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${theme.squares[2]}"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
      <linearGradient id="streakHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${isDark ? '#134042' : '#FFFFFF'}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="${isDark ? '#0B2426' : '#DDF3F0'}" stop-opacity="0.92"/>
      </linearGradient>
    </defs>

    <text class="sg" x="32" y="38" font-size="16" font-weight="700" fill="${theme.text}">ACTIVITY TELEMETRY</text>
    <text x="210" y="37" font-size="11" font-weight="400" fill="${theme.muted}">53-WEEK OSCILLOSCOPE</text>
    ${data.isSample ? sampleBadge(664, 21, theme) : `<text x="762" y="37" text-anchor="end" font-size="11" font-weight="700" fill="${accent}">53 WEEKS</text>`}
    <line x1="32" y1="52" x2="762" y2="52" stroke="${theme.border}" stroke-width="1"/>

    ${gridLines}
    ${barsSvg}
    <path d="${areaPath}" fill="url(#waveAreaGrad)"/>
    <path d="${linePath}" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.16"/>
    <path d="${linePath}" fill="none" stroke="url(#waveStrokeGrad)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="fx-overlay wave-runner" d="${linePath}" fill="none" stroke="${isDark ? '#E6FFFA' : '#FFFFFF'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

    ${maxBucket > 0 ? `
      <line x1="${peakPt.x.toFixed(1)}" y1="${(peakPillY + 20).toFixed(1)}" x2="${peakPt.x.toFixed(1)}" y2="${peakPt.y.toFixed(1)}" stroke="${accent}" stroke-width="1.1" stroke-dasharray="3 4" opacity="0.65"/>
      <circle class="fx-overlay peak-ripple" cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="4.5" fill="none" stroke="${accent}" stroke-width="1.6"/>
      <circle cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="8" fill="${accent}" opacity="0.24"/>
      <circle cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="4" fill="${accent}" stroke="${theme.card}" stroke-width="1.5"/>
      ${glossChip(Number(peakPillX.toFixed(1)), Number(peakPillY.toFixed(1)), Number(peakPillW.toFixed(0)), 20, 7, theme, mode, { stroke: accent })}
      <text x="${(peakPillX + peakPillW / 2).toFixed(1)}" y="${(peakPillY + 13.5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${theme.text}">${escapeXml(peakLabel)}</text>
    ` : ''}

    ${footerSvg}
  `;

  return wrapSvg({
    width,
    height,
    fonts,
    textContent: `${textSample} 53-WEEK OSCILLOSCOPE`,
    extraCss,
    body,
  });
}

// 5. Languages Donut (460 x 310)
function normalizeDonutSlices(languages) {
  const valid = (languages || []).filter((l) => l && l.percentage > 0);
  if (valid.length === 0) return [];
  const top5 = valid.slice(0, 5);
  const restPct = valid.slice(5).reduce((s, l) => s + l.percentage, 0);
  const raw = restPct >= 0.5 ? [...top5, { name: 'Other', percentage: restPct }] : top5;
  const total = raw.reduce((s, l) => s + l.percentage, 0) || 100;
  return raw.map((item) => ({
    name: item.name,
    pct: (item.percentage / total) * 100,
  }));
}

async function renderLanguagesDonut(data, theme, mode, fonts) {
  const width = 460;
  const height = 310;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const shades = DONUT_SHADES[mode];
  const slices = normalizeDonutSlices(data.languages);
  const cx = 122;
  const cy = 176;
  const r = 68;
  const circ = 2 * Math.PI * r;
  const gapPx = slices.length > 1 ? 3 : 0;

  let textSample = 'LANGUAGES Sample data No data ';
  let arcsSvg = '';
  let legendSvg = '';

  if (slices.length === 0) {
    arcsSvg = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.squares[0]}" stroke-width="20"/>
      <text class="sg" x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${theme.muted}">No data</text>
    `;
  } else {
    let offset = 0;
    slices.forEach((slice, idx) => {
      const segLen = (slice.pct / 100) * circ;
      const dashLen = Math.max(1.5, segLen - gapPx);
      const color = shades[idx % shades.length];
      arcsSvg += `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="20"
          stroke-dasharray="${dashLen.toFixed(2)} ${circ.toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          transform="rotate(-90 ${cx} ${cy})"/>
      `;
      offset += segLen;

      const ly = 84 + idx * 34;
      const pctText = `${slice.pct.toFixed(1)}%`;
      const barW = Math.max(6, Math.round((slice.pct / 100) * 190));
      textSample += `${slice.name} ${pctText} `;
      legendSvg += `
        <circle cx="232" cy="${ly - 4}" r="8" fill="${color}" opacity="0.18"/>
        <circle cx="232" cy="${ly - 4}" r="4.8" fill="${color}"/>
        <text x="247" y="${ly}" font-size="12.5" font-weight="700" fill="${theme.text}">${escapeXml(slice.name)}</text>
        <text x="432" y="${ly}" text-anchor="end" font-size="11.5" font-weight="700" fill="${theme.muted}">${escapeXml(pctText)}</text>
        <rect x="247" y="${ly + 6}" width="185" height="4" rx="2" fill="${theme.border}" opacity="0.38"/>
        <rect x="247" y="${ly + 6}" width="${Math.min(185, barW)}" height="4" rx="2" fill="${color}"/>
      `;
    });

    const top = slices[0];
    const topPct = `${top.pct.toFixed(0)}%`;
    textSample += `${top.name} ${topPct} `;
    arcsSvg += `
      <circle cx="${cx}" cy="${cy}" r="73" fill="none" stroke="url(#donutGlassArc)" stroke-width="3.2"/>
      <circle cx="${cx}" cy="${cy + 2}" r="48" fill="${isDark ? '#000000' : '#064E4A'}" opacity="${isDark ? '0.35' : '0.07'}"/>
      <circle cx="${cx}" cy="${cy}" r="48" fill="url(#donutMedallion)" stroke="${theme.border}" stroke-width="1"/>
      <path d="M ${(cx - 32).toFixed(1)} ${(cy - 22).toFixed(1)} A 40 40 0 0 1 ${(cx + 32).toFixed(1)} ${(cy - 22).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.22' : '0.88'}" stroke-width="1.8" stroke-linecap="round"/>
      <text class="sg" x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="24" font-weight="700" fill="${theme.text}">${escapeXml(topPct)}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${theme.muted}">${escapeXml(top.name)}</text>
    `;
  }

  const extraCss = `
    ${sheenCss(width, 13)}
    @keyframes donutOrbit {
      0% { transform: rotate(0deg); opacity: 0.78; }
      50% { opacity: 0.96; }
      100% { transform: rotate(360deg); opacity: 0.78; }
    }
    .donut-orbit {
      transform-origin: ${cx}px ${cy}px;
      animation: donutOrbit 10s linear infinite;
    }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '25%', glowCy: '65%', sheenDelay: '3s' })}
    <defs>
      <linearGradient id="donutGlassArc" x1="0%" y1="0%" x2="80%" y2="80%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${isDark ? '0.24' : '0.46'}"/>
        <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="donutMedallion" cx="42%" cy="28%" r="75%">
        <stop offset="0%" stop-color="${isDark ? '#0D2628' : '#FFFFFF'}"/>
        <stop offset="100%" stop-color="${isDark ? '#061315' : '#EBF6F5'}"/>
      </radialGradient>
    </defs>
    <text class="sg" x="28" y="38" font-size="16" font-weight="700" fill="${theme.text}">LANGUAGES</text>
    ${data.isSample ? sampleBadge(334, 21, theme) : `<text x="432" y="37" text-anchor="end" font-size="11" font-weight="700" fill="${theme.muted}">SHARE %</text>`}
    <line x1="28" y1="52" x2="432" y2="52" stroke="${theme.border}" stroke-width="1"/>
    <circle cx="${cx}" cy="${cy}" r="84" fill="${accent}" opacity="0.10"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.squares[0]}" stroke-width="20" opacity="0.45"/>
    ${arcsSvg}
    <circle class="fx-overlay donut-orbit" cx="${cx}" cy="${cy}" r="84" fill="none" stroke="${accent}" stroke-width="1.6" stroke-dasharray="48 480" stroke-linecap="round"/>
    ${legendSvg}
  `;

  return wrapSvg({ width, height, fonts, textContent: `${textSample} SHARE %`, extraCss, body });
}

// 6. Hero LjruiDrop (1280 x 264)
async function renderHeroLjruiDrop(config, heroIconUri, theme, mode, fonts) {
  const width = 1280;
  const height = 264;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const sweepColor = isDark ? '#E6FFFA' : '#FFFFFF';
  const hero = config.heroProject;

  let tagsSvg = '';
  let tx = 234;
  let ty = 186;
  for (const tag of hero.tags) {
    const tw = Math.round(Math.max(58, tag.length * 7.8 + 20));
    if (tx + tw > 828) {
      tx = 234;
      ty += 32;
    }
    tagsSvg += `
      ${glossChip(tx, ty, tw, 26, 9, theme, mode)}
      <text x="${(tx + tw / 2).toFixed(0)}" y="${ty + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.text}">${escapeXml(tag)}</text>
    `;
    tx += tw + 8;
  }

  const extraCss = `
    ${sheenCss(width, 12)}
    @keyframes peerFlowRight {
      0% { stroke-dashoffset: 220; opacity: 0; }
      18%, 82% { opacity: 1; }
      100% { stroke-dashoffset: -220; opacity: 0; }
    }
    @keyframes peerFlowLeft {
      0% { stroke-dashoffset: -220; opacity: 0; }
      18%, 82% { opacity: 1; }
      100% { stroke-dashoffset: 220; opacity: 0; }
    }
    @keyframes heroWordSweep {
      0%, 16% { transform: translateX(-160px) skewX(-20deg); opacity: 0; }
      24% { opacity: 0.90; }
      40% { opacity: 0.90; }
      48%, 100% { transform: translateX(340px) skewX(-20deg); opacity: 0; }
    }
    @keyframes ledPulse {
      0%, 100% { opacity: 0.25; }
      40% { opacity: 1; }
    }
    .peer-fwd { stroke-dasharray: 28 192; animation: peerFlowRight 2.6s linear infinite; }
    .peer-rev { stroke-dasharray: 28 192; animation: peerFlowLeft 2.6s linear infinite; animation-delay: 1.3s; }
    .hero-word-sweep { animation: heroWordSweep 8.5s ease-in-out infinite; }
    .led-dot { animation: ledPulse 1.6s ease-in-out infinite; }
  `;

  const fiberTop = 'M 946 116 C 995 101, 1109 101, 1158 116';
  const fiberBot = 'M 946 138 C 995 153, 1109 153, 1158 138';

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '14%', glowCy: '50%', accentColor: '#0EA5E9', topAccentBar: true, sheenDelay: '0.8s' })}
    <defs>
      <radialGradient id="iconGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#0EA5E9" stop-opacity="${isDark ? '0.46' : '0.32'}"/>
        <stop offset="55%" stop-color="#14B8A6" stop-opacity="${isDark ? '0.24' : '0.16'}"/>
        <stop offset="100%" stop-color="#14B8A6" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="heroIconClip"><rect x="48" y="54" width="156" height="156" rx="36"/></clipPath>
      <linearGradient id="iconGlassHi" x1="0%" y1="0%" x2="80%" y2="80%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="heroIconRim" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${isDark ? '0.45' : '0.92'}"/>
        <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.35"/>
      </linearGradient>
      <linearGradient id="heroWordGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${isDark ? '#F0FDFA' : '#0B2A2B'}"/>
        <stop offset="60%" stop-color="${isDark ? '#5EEAD4' : '#0F766E'}"/>
        <stop offset="100%" stop-color="${isDark ? '#38BDF8' : '#0284C7'}"/>
      </linearGradient>
      <clipPath id="heroWordClip">
        <text class="sg" x="234" y="102" font-size="38" font-weight="700">${escapeXml(hero.name)}</text>
      </clipPath>
      <linearGradient id="heroSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${sweepColor}" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="lockHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="${isDark ? '0.28' : '0.20'}"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <circle cx="126" cy="132" r="98" fill="url(#iconGlow)"/>
    <rect x="46" y="60" width="160" height="156" rx="37" fill="${isDark ? '#000000' : '#064E4A'}" opacity="${isDark ? '0.42' : '0.12'}"/>
    <rect x="48" y="57" width="156" height="156" rx="36" fill="#0EA5E9" opacity="${isDark ? '0.18' : '0.14'}"/>
    <g clip-path="url(#heroIconClip)">
      <image href="${heroIconUri}" x="48" y="54" width="156" height="156" preserveAspectRatio="xMidYMid slice"/>
      <path d="M48 54 L182 54 Q112 96 48 148 Z" fill="url(#iconGlassHi)"/>
    </g>
    <rect x="48" y="54" width="156" height="156" rx="36" fill="none" stroke="url(#heroIconRim)" stroke-width="1.4"/>

    <rect x="234" y="36" width="144" height="22" rx="11" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="1"/>
    <circle cx="247" cy="47" r="4.5" fill="${accent}" opacity="0.25"/>
    <circle class="led-dot" cx="247" cy="47" r="2.6" fill="${accent}"/>
    <text x="313" y="51" text-anchor="middle" font-size="10.5" font-weight="700" fill="${accent}">FLAGSHIP PROJECT</text>

    ${glossChip(388, 36, 66, 22, 11, theme, mode)}
    <text x="421" y="51" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.text}">${escapeXml(hero.version)}</text>

    <text class="sg" x="234" y="102" font-size="38" font-weight="700" fill="url(#heroWordGrad)">${escapeXml(hero.name)}</text>
    <g clip-path="url(#heroWordClip)">
      <rect class="fx-overlay hero-word-sweep" x="220" y="60" width="90" height="56" fill="url(#heroSweepGrad)"/>
    </g>
    <text x="234" y="124" font-size="12" font-weight="400" fill="${theme.muted}">${escapeXml(`${config.username}/${hero.repo}`)}</text>
    <text class="sg" x="234" y="158" font-size="16" font-weight="500" fill="${theme.text}">${escapeXml(hero.description)}</text>
    ${tagsSvg}

    ${glossChip(854, 32, 396, 200, 18, theme, mode)}
    <text x="876" y="58" font-size="10.5" font-weight="700" fill="${accent}">E2EE LAN TUNNEL</text>
    <text x="1228" y="58" text-anchor="end" font-size="10.5" font-weight="400" fill="${theme.muted}">ZERO-CLOUD</text>

    <ellipse cx="1052" cy="127" rx="94" ry="30" fill="url(#lockHalo)"/>
    <path d="${fiberTop}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity="0.16"/>
    <path d="${fiberBot}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity="0.16"/>
    <path d="${fiberTop}" fill="none" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>
    <path d="${fiberBot}" fill="none" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>
    <path class="fx-overlay peer-fwd" d="${fiberTop}" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
    <path class="fx-overlay peer-rev" d="${fiberBot}" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>

    ${glossChip(874, 96, 76, 62, 12, theme, mode, { stroke: accent })}
    <circle class="led-dot" cx="942" cy="106" r="2.8" fill="${accent}"/>
    <text class="sg" x="912" y="131" text-anchor="middle" font-size="13" font-weight="700" fill="${theme.text}">${escapeXml(hero.protocolLeft)}</text>

    ${glossChip(1154, 96, 76, 62, 12, theme, mode, { stroke: accent })}
    <circle class="led-dot" style="animation-delay:0.8s" cx="1162" cy="106" r="2.8" fill="${accent}"/>
    <text class="sg" x="1192" y="131" text-anchor="middle" font-size="13" font-weight="700" fill="${theme.text}">${escapeXml(hero.protocolRight)}</text>

    ${glossChip(964, 111, 176, 32, 10, theme, mode, { fill: theme.card, stroke: accent, strokeWidth: 1.2 })}
    <g transform="translate(974, 119)" fill="none" stroke="${accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="6.5" width="9" height="7" rx="1.8"/>
      <path d="M4 6.5V4.5a2.5 2.5 0 0 1 5 0v2"/>
    </g>
    <text x="1060" y="131" text-anchor="middle" font-size="10.2" font-weight="700" fill="${accent}">${escapeXml(hero.protocolLabel)}</text>

    <line x1="876" y1="184" x2="1228" y2="184" stroke="${theme.border}" stroke-width="1"/>
    <text x="876" y="208" font-size="11.5" font-weight="700" fill="${theme.text}">${escapeXml(hero.protocolSub)}</text>
    <circle class="led-dot" style="animation-delay:0s" cx="1116" cy="204" r="2.5" fill="${accent}"/>
    <circle class="led-dot" style="animation-delay:0.25s" cx="1125" cy="204" r="2.5" fill="${accent}"/>
    <circle class="led-dot" style="animation-delay:0.5s" cx="1134" cy="204" r="2.5" fill="${accent}"/>
    <circle class="led-dot" style="animation-delay:0.75s" cx="1143" cy="204" r="2.5" fill="${accent}"/>
    <text x="1228" y="208" text-anchor="end" font-size="10.5" font-weight="400" fill="${theme.muted}">LOCAL FIRST</text>
  `;

  const textSample = `FLAGSHIP PROJECT ${hero.version} ${hero.name} ${config.username}/${hero.repo} ${hero.description} ${hero.tags.join(' ')} E2EE LAN TUNNEL ZERO-CLOUD ${hero.protocolLeft} ${hero.protocolRight} ${hero.protocolLabel} ${hero.protocolSub} LOCAL FIRST`;

  return wrapSvg({ width, height, fonts, textContent: textSample, extraCss, body });
}

// 7. Secondary Project Cards (410 x 216)
const PROJECT_SHEEN_DELAYS = {
  'proj-ltdd': '1s',
  'proj-omp': '4.5s',
  'proj-food': '8s',
};

function projectBadge(cardName, accent, theme, mode) {
  const isDark = mode === 'dark';
  const bx = 334;
  const by = 22;
  const bw = 52;
  const bh = 52;
  const shadowFill = isDark ? '#000000' : accent;
  const shadowOp = isDark ? '0.42' : '0.16';

  let inner = '';
  if (cardName === 'proj-ltdd') {
    const routeD = 'M 343 60 C 352 44, 366 56, 377 35';
    inner = `
      <path d="${routeD}" fill="none" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>
      <path class="fx-overlay route-trace" d="${routeD}" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="343" cy="60" r="3" fill="${accent}"/>
      <circle class="fx-overlay gps-ripple" cx="377" cy="35" r="3.5" fill="none" stroke="${accent}" stroke-width="1.5"/>
      <circle cx="377" cy="35" r="3.5" fill="${accent}" stroke="#FFFFFF" stroke-width="1"/>
    `;
  } else if (cardName === 'proj-omp') {
    inner = `
      <path d="M 353 56 a 9 9 0 0 1 14 0" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" opacity="0.45"/>
      <path d="M 348 50 a 16 16 0 0 1 24 0" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" opacity="0.35"/>
      <path d="M 343 44 a 23 23 0 0 1 34 0" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" opacity="0.25"/>
      <path class="fx-overlay signal-wave" style="animation-delay:0s" d="M 353 56 a 9 9 0 0 1 14 0" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
      <path class="fx-overlay signal-wave" style="animation-delay:0.4s" d="M 348 50 a 16 16 0 0 1 24 0" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
      <path class="fx-overlay signal-wave" style="animation-delay:0.8s" d="M 343 44 a 23 23 0 0 1 34 0" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="360" cy="61" r="3.2" fill="${accent}"/>
    `;
  } else {
    inner = `
      <clipPath id="webBadgeClip"><rect x="343" y="33" width="34" height="30" rx="5"/></clipPath>
      <rect x="343" y="33" width="34" height="30" rx="5" fill="${isDark ? '#0B1D1F' : '#FFFFFF'}" fill-opacity="0.72" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
      <line x1="343" y1="41" x2="377" y2="41" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
      <circle cx="348" cy="37" r="1.3" fill="${accent}"/>
      <circle class="fx-overlay web-dot" cx="371" cy="37" r="1.5" fill="${accent}"/>
      <rect x="347" y="45" width="11" height="13" rx="2.2" fill="${accent}" opacity="0.45"/>
      <line x1="362" y1="48" x2="373" y2="48" stroke="${accent}" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="362" y1="54" x2="370" y2="54" stroke="${theme.muted}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
      <g clip-path="url(#webBadgeClip)">
        <rect class="fx-overlay web-shimmer" x="331" y="33" width="12" height="30" fill="#FFFFFF" opacity="0.65"/>
      </g>
    `;
  }

  return `
    <defs>
      <linearGradient id="badgeBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="${isDark ? '0.28' : '0.20'}"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="${isDark ? '0.10' : '0.06'}"/>
      </linearGradient>
    </defs>
    <rect x="${bx}" y="${by + 3}" width="${bw}" height="${bh}" rx="14" fill="${shadowFill}" opacity="${shadowOp}"/>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="url(#tileGlass)" stroke="${accent}" stroke-opacity="0.42" stroke-width="1"/>
    <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="url(#badgeBgGrad)"/>
    <path d="M ${bx + 9} ${by + 2.5} H ${bx + bw - 9}" fill="none" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.28' : '0.90'}" stroke-width="1.5" stroke-linecap="round"/>
    ${inner}
  `;
}

async function renderSecondaryProject(proj, theme, mode, fonts) {
  const width = 410;
  const height = 216;
  const langColor = proj.languageColor || PROJECT_LANG_COLORS[proj.language] || theme.squares[3];
  const title = proj.displayTitle || proj.name;
  const lines = wrapText(proj.description, 38).slice(0, 2);
  const sheenDelay = PROJECT_SHEEN_DELAYS[proj.card] || '2s';

  let tagsSvg = '';
  let tagCursor = 386;
  for (let i = proj.tags.length - 1; i >= 0; i--) {
    const tag = proj.tags[i];
    const tagW = Math.round(Math.max(48, tag.length * 7.4 + 16));
    tagCursor -= tagW;
    tagsSvg += `
      ${glossChip(tagCursor, 168, tagW, 24, 8, theme, mode, { stroke: langColor, strokeOpacity: 0.42 })}
      <text x="${(tagCursor + tagW / 2).toFixed(1)}" y="184" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.muted}">${escapeXml(tag)}</text>
    `;
    tagCursor -= 6;
  }

  const descSvg = lines
    .map(
      (line, i) =>
        `<text x="24" y="${108 + i * 21}" font-size="12.5" font-weight="400" fill="${theme.muted}">${escapeXml(line)}</text>`,
    )
    .join('');

  const arrowX = Math.min(318, Math.round(24 + proj.name.length * 6.65 + 7));

  let cardAnimCss = '';
  if (proj.card === 'proj-ltdd') {
    cardAnimCss = `
      @keyframes routeTrace {
        0% { stroke-dashoffset: 68; opacity: 0; }
        20%, 80% { opacity: 0.95; }
        100% { stroke-dashoffset: -68; opacity: 0; }
      }
      @keyframes gpsRipple {
        0% { transform: scale(1); opacity: 0.85; }
        75% { transform: scale(3.2); opacity: 0; }
        100% { transform: scale(3.2); opacity: 0; }
      }
      .route-trace { stroke-dasharray: 16 58; animation: routeTrace 2.8s linear infinite; }
      .gps-ripple { transform-origin: 377px 35px; animation: gpsRipple 2.4s ease-out infinite; }
    `;
  } else if (proj.card === 'proj-omp') {
    cardAnimCss = `
      @keyframes signalWave {
        0%, 100% { opacity: 0.15; }
        35% { opacity: 0.95; }
        70% { opacity: 0.25; }
      }
      .signal-wave { animation: signalWave 1.8s ease-in-out infinite; }
    `;
  } else {
    cardAnimCss = `
      @keyframes webShimmer {
        0%, 20% { transform: translateX(0px) skewX(-18deg); opacity: 0; }
        35% { opacity: 0.65; }
        65% { opacity: 0.65; }
        80%, 100% { transform: translateX(58px) skewX(-18deg); opacity: 0; }
      }
      @keyframes webDotPulse {
        0%, 100% { opacity: 0.35; }
        50% { opacity: 1; }
      }
      .web-shimmer { animation: webShimmer 4.2s ease-in-out infinite; }
      .web-dot { animation: webDotPulse 2.2s ease-in-out infinite; }
    `;
  }

  const extraCss = `
    ${sheenCss(width, 12)}
    ${cardAnimCss}
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { glowCx: '90%', glowCy: '15%', accentColor: langColor, topAccentBar: true, sheenDelay })}
    ${projectBadge(proj.card, langColor, theme, mode)}
    <text class="sg" x="24" y="42" font-size="20" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>
    <text x="24" y="63" font-size="11" font-weight="400" fill="${theme.muted}">${escapeXml(proj.name)}</text>
    <g transform="translate(${arrowX}, 54.5)" fill="none" stroke="${langColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M1 7L7 1M2.5 1H7V5.5"/>
    </g>
    <line x1="24" y1="78" x2="386" y2="78" stroke="${theme.border}" stroke-width="1"/>
    ${descSvg}
    <circle cx="31" cy="180" r="8" fill="${langColor}" opacity="0.22"/>
    <circle cx="31" cy="180" r="4.5" fill="${langColor}"/>
    <text x="45" y="184" font-size="12" font-weight="700" fill="${theme.text}">${escapeXml(proj.language)}</text>
    ${tagsSvg}
  `;

  const textSample = `${title} ${proj.name} ${lines.join(' ')} ${proj.language} ${proj.tags.join(' ')}`;
  return wrapSvg({ width, height, fonts, textContent: textSample, extraCss, body });
}

// 8. Floating Dock Buttons (260 x 78)
function dockIconMarkup(label) {
  switch (label) {
    case 'Website':
      return `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>`;
    case 'GitHub':
      return `<path d="M9 19c-4 1.2-4-2-6-2m12 4v-3.5a3 3 0 0 0-.8-2.3c2.8-.3 5.8-1.4 5.8-6.2a4.8 4.8 0 0 0-1.3-3.3 4.5 4.5 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.7 11.7 0 0 0-6.2 0C6.6 2.1 5.6 2.4 5.6 2.4a4.5 4.5 0 0 0-.1 3.3A4.8 4.8 0 0 0 4.2 9c0 4.8 3 5.9 5.8 6.2a3 3 0 0 0-.8 2.3V21"/>`;
    case 'Biopage':
      return `<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9h8M8 13h6M8 17h4"/>`;
    default:
      return `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>`;
  }
}

function shortDockSub(link) {
  if (link.label === 'Biopage') return link.sub.replace(/^biopage\.vn\//, '');
  if (link.label === 'Email') return link.sub.replace(/@gmail\.com$/, '');
  return link.sub;
}

async function renderDockButton(link, index, theme, mode, fonts) {
  const width = 260;
  const height = 78;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const dockAccent = DOCK_ACCENTS[link.label] || { from: '#0D9488', to: '#06B6D4' };
  const sub = shortDockSub(link);
  const dotDelay = (index * 0.35).toFixed(2);
  const sheenDelay = (index * 0.9).toFixed(1);

  const extraCss = `
    ${sheenCss(width, 10, 'dock-sheen')}
    @keyframes dockPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .dock-dot { animation: dockPulse 3.2s ease-in-out infinite; }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { radius: 22, glowCx: '20%', glowCy: '20%', accentColor: dockAccent.from, sheenDelay: `${sheenDelay}s`, sheenClass: 'dock-sheen' })}
    <defs>
      <linearGradient id="dockIconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${dockAccent.from}"/>
        <stop offset="100%" stop-color="${dockAccent.to}"/>
      </linearGradient>
      <clipPath id="dockIconClip"><rect x="14" y="13" width="46" height="46" rx="14"/></clipPath>
      <linearGradient id="dockIconHi" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.04"/>
      </linearGradient>
    </defs>
    <rect x="14" y="16" width="46" height="46" rx="14" fill="${dockAccent.from}" opacity="${isDark ? '0.45' : '0.24'}"/>
    <g clip-path="url(#dockIconClip)">
      <rect x="14" y="13" width="46" height="46" fill="url(#dockIconGrad)"/>
      <path d="M14 13 H60 V33 Q37 39 14 33 Z" fill="url(#dockIconHi)"/>
    </g>
    <rect x="14.5" y="13.5" width="45" height="45" rx="13.5" fill="none" stroke="#FFFFFF" stroke-opacity="${isDark ? '0.24' : '0.55'}" stroke-width="1"/>
    <g transform="translate(25, 24)" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      ${dockIconMarkup(link.label)}
    </g>
    <text class="sg" x="72" y="34" font-size="15.5" font-weight="700" fill="${theme.text}">${escapeXml(link.label)}</text>
    <text x="72" y="53" font-size="11" font-weight="400" fill="${theme.muted}">${escapeXml(sub)}</text>
    <circle cx="236" cy="24" r="5" fill="${accent}" opacity="0.22"/>
    <circle class="dock-dot" style="animation-delay:${dotDelay}s" cx="236" cy="24" r="2.6" fill="${accent}"/>
  `;

  return wrapSvg({
    width,
    height,
    fonts,
    textContent: `${link.label} ${sub}`,
    extraCss,
    body,
  });
}

// 9. Dock Sign-off (1280 x 48)
async function renderDockSignoff(config, theme, mode, fonts) {
  const width = 1280;
  const height = 48;
  const isDark = mode === 'dark';
  const accent = isDark ? theme.squares[4] : theme.squares[3];
  const leftText = `${config.shortName || 'LJRUI'} // SELF-HOSTED PROFILE`;
  const midText = 'HCMC, VIET NAM';
  const rightText = 'AUTO-SYNCED DAILY';

  const dotsSvg = theme.squares
    .map(
      (fill, i) =>
        `<circle class="signoff-dot" style="animation-delay:${(i * 0.22).toFixed(2)}s" cx="${1180 + i * 16}" cy="23" r="4.5" fill="${fill}"/>`,
    )
    .join('');

  const extraCss = `
    @keyframes signoffBeam {
      0%, 10% { transform: translateX(0px); opacity: 0; }
      22% { opacity: 0.9; }
      72% { opacity: 0.9; }
      85%, 100% { transform: translateX(1320px); opacity: 0; }
    }
    @keyframes signoffDot {
      0%, 100% { transform: scale(1); opacity: 0.78; }
      50% { transform: scale(1.18); opacity: 1; }
    }
    .signoff-beam { animation: signoffBeam 8s ease-in-out infinite; }
    .signoff-dot { transform-box: fill-box; transform-origin: center; animation: signoffDot 3s ease-in-out infinite; }
  `;

  const body = `
    ${glassCard(width, height, theme, mode, { radius: 14, glowCx: '50%', glowCy: '50%' })}
    <defs>
      <linearGradient id="signoffBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${isDark ? '#A7F3D0' : '#FFFFFF'}" stop-opacity="${isDark ? '0.85' : '0.95'}"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#cardClip)">
      <rect class="fx-overlay signoff-beam" x="-140" y="2.5" width="160" height="2" rx="1" fill="url(#signoffBeamGrad)"/>
    </g>
    <text x="24" y="27" font-size="11" font-weight="700" fill="${theme.text}">${escapeXml(leftText)}</text>
    <text x="640" y="27" text-anchor="middle" font-size="11" font-weight="400" fill="${theme.muted}">${escapeXml(midText)}</text>
    <text x="1160" y="27" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${escapeXml(rightText)}</text>
    ${dotsSvg}
  `;

  return wrapSvg({
    width,
    height,
    fonts,
    textContent: `${leftText} ${midText} ${rightText}`,
    extraCss,
    body,
  });
}

function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${escapeXml(alt)}" src="profile/cards/${name}-light.svg" width="${width}"></picture>`;
}

function buildReadme(config) {
  const hero = config.heroProject;
  const sec = config.secondaryProjects;
  const l = config.links;

  return `<div align="center">

<p align="center">
  ${pictureTag('bento-profile', `${config.displayName} - ${config.nodeId}`, '37%')} ${pictureTag('bento-overview', `${config.shortName} - ${config.role}`, '61%')}
</p>

${pictureTag('topology', 'Network Topology & Tech Stack', '100%')}

<p align="center">
  ${pictureTag('wave-activity', '53-Week Contribution Wave & Streaks', '62%')} ${pictureTag('languages-donut', 'Top Languages Share', '36%')}
</p>

<a href="${hero.url}">${pictureTag('hero-ljruidrop', `${hero.name} ${hero.version}: ${hero.description}`, '100%')}</a>

<p align="center">
  <a href="${sec[0].url}">${pictureTag(sec[0].card, `${sec[0].displayTitle}: ${sec[0].description}`, '32%')}</a> <a href="${sec[1].url}">${pictureTag(sec[1].card, `${sec[1].displayTitle}: ${sec[1].description}`, '32%')}</a> <a href="${sec[2].url}">${pictureTag(sec[2].card, `${sec[2].displayTitle}: ${sec[2].description}`, '32%')}</a>
</p>

<p align="center">
  <a href="${l[0].url}">${pictureTag('dock-1', `${l[0].label} - ${l[0].sub}`, '21%')}</a> <a href="${l[1].url}">${pictureTag('dock-2', `${l[1].label} - ${l[1].sub}`, '21%')}</a> <a href="${l[2].url}">${pictureTag('dock-3', `${l[2].label} - ${l[2].sub}`, '21%')}</a> <a href="${l[3].url}">${pictureTag('dock-4', `${l[3].label} - ${l[3].sub}`, '21%')}</a>
</p>

${pictureTag('dock-signoff', `${config.shortName} // Self-Hosted Profile`, '100%')}

</div>
`;
}

async function main() {
  const [config, jbRegular, jbBold, sgMedium, sgBold] = await Promise.all([
    fs.readFile(CONFIG_PATH, 'utf8').then(JSON.parse),
    fs.readFile(JB_REGULAR_PATH),
    fs.readFile(JB_BOLD_PATH),
    fs.readFile(SG_MEDIUM_PATH),
    fs.readFile(SG_BOLD_PATH),
  ]);
  const fonts = { jbRegular, jbBold, sgMedium, sgBold };

  const [data, avatarUri, heroIconUri] = await Promise.all([
    loadData(config),
    buildAvatarDataUri(config),
    buildHeroIconDataUri(config),
  ]);

  await fs.mkdir(CARDS_DIR, { recursive: true });
  const existing = await fs.readdir(CARDS_DIR);
  await Promise.all(
    existing.filter((f) => f.endsWith('.svg')).map((f) => fs.unlink(path.join(CARDS_DIR, f))),
  );

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.palette[mode];
    const write = (name, promise) =>
      promise.then((svg) => fs.writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8'));

    jobs.push(write('bento-profile', renderBentoProfile(config, avatarUri, theme, mode, fonts)));
    jobs.push(write('bento-overview', renderBentoOverview(config, data, theme, mode, fonts)));
    jobs.push(write('topology', renderTopology(config, theme, mode, fonts)));
    jobs.push(write('wave-activity', renderWaveActivity(data, theme, mode, fonts)));
    jobs.push(write('languages-donut', renderLanguagesDonut(data, theme, mode, fonts)));
    jobs.push(write('hero-ljruidrop', renderHeroLjruiDrop(config, heroIconUri, theme, mode, fonts)));

    for (const proj of config.secondaryProjects) {
      jobs.push(write(proj.card, renderSecondaryProject(proj, theme, mode, fonts)));
    }
    config.links.forEach((link, idx) => {
      jobs.push(write(`dock-${idx + 1}`, renderDockButton(link, idx, theme, mode, fonts)));
    });
    jobs.push(write('dock-signoff', renderDockSignoff(config, theme, mode, fonts)));
  }

  await Promise.all(jobs);
  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${jobs.length} SVG cards (${data.isSample ? 'Sample data' : 'GitHub data'}) and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
