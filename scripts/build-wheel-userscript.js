'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const MAPS_PATH = path.join(ROOT, 'config', 'maps.json');
const COUNTRIES_PATH = path.join(ROOT, 'config', 'countries.json');
const TEMPLATE_PATH = path.join(ROOT, 'wheel-standalone', 'geoguessr-wheel.template.js');
const OUTPUT_PATH = path.join(ROOT, 'wheel-standalone', 'geoguessr-wheel.user.js');

function loadMaps() {
  const data = JSON.parse(fs.readFileSync(MAPS_PATH, 'utf8'));
  if (!data || !Array.isArray(data.maps)) {
    throw new Error('config/maps.json is missing a "maps" array.');
  }

  return data.maps.map((map, index) => ({
    shorthand: String(map.shorthand || `map-${index}`).trim(),
    geoguessrName: String(map.geoguessrName || '').trim(),
    mapId: String(map.mapId || '').trim(),
    defaultMode: ['move', 'nm', 'nmpz'].includes(String(map.defaultMode || '').toLowerCase())
      ? String(map.defaultMode).toLowerCase()
      : '',
    aliases: Array.isArray(map.aliases) ? map.aliases.map(String) : [],
    weight: Number(map.weight) > 0 ? Number(map.weight) : 1
  }));
}

function loadCountries() {
  const data = JSON.parse(fs.readFileSync(COUNTRIES_PATH, 'utf8'));
  if (!data || !Array.isArray(data.countries)) {
    throw new Error('config/countries.json is missing a "countries" array.');
  }

  const countries = data.countries.map((country) => ({
    name: String(country.name || '').trim(),
    slug: String(country.slug || '').trim()
  })).filter((country) => country.name && country.slug);

  if (countries.length === 0) {
    throw new Error('config/countries.json has no valid countries.');
  }

  return countries;
}

function buildUserscript() {
  const maps = loadMaps();
  const countries = loadCountries();
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const fingerprint = crypto
    .createHash('sha256')
    .update(JSON.stringify({ maps, countries }))
    .digest('hex')
    .slice(0, 12);

  const replacements = {
    __MAP_DATA__: JSON.stringify(maps, null, 2),
    __COUNTRIES_DATA__: JSON.stringify(countries, null, 2),
    __COUNTRY_COUNT__: String(countries.length),
    __CONFIG_FINGERPRINT__: JSON.stringify(fingerprint),
    __CONFIG_MAP_COUNT__: String(maps.length)
  };

  let source = template;
  for (const [marker, value] of Object.entries(replacements)) {
    if (!source.includes(marker)) {
      throw new Error(`Template is missing the ${marker} marker.`);
    }
    source = source.replace(marker, () => value);
  }

  return { source, maps, countries, fingerprint };
}

function main() {
  const { source, maps, countries, fingerprint } = buildUserscript();
  fs.writeFileSync(OUTPUT_PATH, source, 'utf8');
  console.log(
    `Built ${OUTPUT_PATH} with ${maps.length} maps and ${countries.length} countries (${fingerprint}).`
  );
}

if (require.main === module) {
  main();
}

module.exports = { buildUserscript, loadMaps, loadCountries };
