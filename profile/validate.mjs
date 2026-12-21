import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const README_PATH = path.join(ROOT, 'README.md');

const EXPECTED_BASES = [
  'bento-profile',
  'bento-overview',
  'topology',
  'wave-activity',
  'languages-donut',
  'hero-ljruidrop',
  'proj-ltdd',
  'proj-omp',
  'proj-food',
  'dock-1',
  'dock-2',
  'dock-3',
  'dock-4',
  'dock-signoff',
];

const FORBIDDEN_PRIVATE_REPOS = ['PortMed', 'reown2c2', 'projectljrui'];

function validateXmlStructure(svg, filename) {
  const errors = [];
  const stripped = svg
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');

  const withoutStyle = stripped.replace(/<style[\s\S]*?<\/style>/gi, '');
  const ampMatch = withoutStyle.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (ampMatch) {
    errors.push(`unescaped '&' (${ampMatch.length}x)`);
  }

  const stack = [];
  const tagRe = /<\/?([a-zA-Z_][\w:-]*)(\s[^<>]*?)?\s*(\/?)>/g;
  let m;
  while ((m = tagRe.exec(stripped)) !== null) {
    const [full, tagName, attrs = '', selfClose] = m;
    const isClose = full.startsWith('</');

    if (!isClose && attrs && /\son[a-z]+\s*=/i.test(attrs)) {
      errors.push(`inline event attribute in <${tagName}>`);
    }

    if (isClose) {
      const top = stack.pop();
      if (top !== tagName) {
        errors.push(`mismatched closing </${tagName}> (expected </${top || 'none'}>)`);
        break;
      }
    } else if (!selfClose) {
      stack.push(tagName);
    }
  }

  if (stack.length > 0) {
    errors.push(`unclosed tag(s): ${stack.join(', ')}`);
  }

  if (/<script[\s>]/i.test(svg)) {
    errors.push('contains forbidden <script> tag');
  }
  if (/:hover\b/i.test(svg)) {
    errors.push('contains forbidden :hover rule');
  }

  const externalUrls = svg.match(/https?:\/\/[^\s"'<>)]+/gi) || [];
  const badUrls = externalUrls.filter((u) => u !== 'http://www.w3.org/2000/svg');
  if (badUrls.length > 0) {
    errors.push(`contains external URL(s): ${badUrls.join(', ')}`);
  }

  if (!svg.includes('data:font/woff2;base64,')) {
    errors.push('missing embedded woff2 font');
  }

  const imageDataUris = svg.match(/data:image\/[^;,\s"']+;base64,/gi) || [];
  const badImageUris = imageDataUris.filter((u) => !/^data:image\/(png|jpeg);base64,$/i.test(u));
  if (badImageUris.length > 0) {
    errors.push(`unexpected image data URI(s): ${badImageUris.join(', ')}`);
  }
  if (filename.startsWith('bento-profile-') && !svg.includes('data:image/jpeg;base64,')) {
    errors.push('missing embedded JPEG avatar');
  }
  if (filename.startsWith('hero-ljruidrop-') && !svg.includes('data:image/png;base64,')) {
    errors.push('missing embedded PNG LjruiDrop icon');
  }

  const wMatch = svg.match(/<svg[^>]*\bwidth="(\d+)"/);
  const hMatch = svg.match(/<svg[^>]*\bheight="(\d+)"/);
  const width = wMatch ? Number(wMatch[1]) : 0;
  const height = hMatch ? Number(hMatch[1]) : 0;
  if (width < 100 || width > 2000 || height < 40 || height > 1000) {
    errors.push(`invalid SVG dimensions ${width}x${height}`);
  }

  if (errors.length > 0) {
    throw new Error(`${filename}: ${errors.join('; ')}`);
  }
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const files = await fs.readdir(CARDS_DIR);
  const svgFiles = files.filter((f) => f.endsWith('.svg'));
  const svgSet = new Set(svgFiles);

  const expectedFiles = EXPECTED_BASES.flatMap((base) => [`${base}-light.svg`, `${base}-dark.svg`]);
  const missing = expectedFiles.filter((f) => !svgSet.has(f));
  if (missing.length > 0) {
    throw new Error(`Missing SVG cards: ${missing.join(', ')}`);
  }

  const expectedSet = new Set(expectedFiles);
  const extra = svgFiles.filter((f) => !expectedSet.has(f));
  if (extra.length > 0 || svgFiles.length !== 28) {
    throw new Error(`Unexpected SVG files in profile/cards (found ${svgFiles.length}): ${extra.join(', ')}`);
  }

  for (const file of expectedFiles) {
    const content = await fs.readFile(path.join(CARDS_DIR, file), 'utf8');
    if (content.length < 500 || content.length > 500_000) {
      throw new Error(`${file}: unexpected byte size ${content.length}`);
    }
    validateXmlStructure(content, file);
  }

  const readme = await fs.readFile(README_PATH, 'utf8');
  for (const base of EXPECTED_BASES) {
    if (!readme.includes(`${base}-light.svg`) || !readme.includes(`${base}-dark.svg`)) {
      throw new Error(`README.md missing light/dark <picture> references for ${base}`);
    }
  }
  for (const proj of config.projects) {
    if (!readme.includes(proj.url)) {
      throw new Error(`README.md missing project link ${proj.url}`);
    }
  }
  for (const link of config.links) {
    if (!readme.includes(link.url)) {
      throw new Error(`README.md missing profile link ${link.url}`);
    }
  }
  for (const priv of FORBIDDEN_PRIVATE_REPOS) {
    if (readme.includes(priv)) {
      throw new Error(`README.md must not expose private repo ${priv}`);
    }
  }

  console.log(`Validated ${expectedFiles.length} SVG cards and README.md successfully.`);
}

main().catch((err) => {
  console.error(`Validation failed: ${err.message}`);
  process.exit(1);
});
