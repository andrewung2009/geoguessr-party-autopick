'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT, 'config', 'countries.json');
const EXPLORER_URL = 'https://www.geoguessr.com/explorer';

function decodeHtml(value) {
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchCountries() {
  const response = await fetch(EXPLORER_URL, {
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; GeoGuessr-Party-Autopick/1.0)'
    }
  });

  if (!response.ok) {
    throw new Error(`Explorer request failed: HTTP ${response.status}`);
  }

  const html = await response.text();
  const entries = [];
  const seen = new Set();
  const pattern = /<a[^>]+href="\/maps\/([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;

  for (const match of html.matchAll(pattern)) {
    const slug = String(match[1] || '').trim();
    const name = decodeHtml(match[2]);
    if (!slug || !name || seen.has(slug)) continue;
    seen.add(slug);
    entries.push({ name, slug });
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));

  if (entries.length < 50) {
    throw new Error(`Only ${entries.length} Explorer countries found; refusing to overwrite.`);
  }

  return entries;
}

async function main() {
  const countries = await fetchCountries();
  const data = {
    generatedAt: new Date().toISOString(),
    source: EXPLORER_URL,
    countries
  };
  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${countries.length} countries to ${OUTPUT_PATH}.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { fetchCountries, decodeHtml };
