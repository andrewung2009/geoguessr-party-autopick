'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const { buildUserscript } = require('../scripts/build-wheel-userscript');

const ROOT = path.join(__dirname, '..');

function loadWheelApi() {
  const built = buildUserscript();
  const source = built.source.replace(
    /\n\}\)\(\);\s*$/,
    '\n  globalThis.__wheelTest = { parseCommand, buildMapIndex, resolveMap, weightedRandomMap, classifyWheelResult, describeCommand, pickRandomCountry, describeModeFromSettings, resolvePartyMapName, formatAnnouncement, MAPS, MAP_INDEX, COUNTRIES, COUNTRY_COUNT, SCRIPT_VERSION, CONFIG_FINGERPRINT, CONFIG_MAP_COUNT };\n})();\n'
  );

  const context = {
    location: { hostname: 'example.com', pathname: '/' },
    document: {
      readyState: 'complete',
      addEventListener() {}
    },
    GM_getValue(key, fallback) {
      return fallback;
    },
    GM_setValue() {},
    GM_addValueChangeListener() {},
    GM_addStyle() {},
    console
  };

  vm.createContext(context);
  vm.runInContext(source, context);
  return { api: context.__wheelTest, maps: built.maps, built };
}

const { api, maps, built } = loadWheelApi();

test('generated wheel userscript is up to date', () => {
  const actual = fs.readFileSync(
    path.join(ROOT, 'wheel-standalone', 'geoguessr-wheel.user.js'),
    'utf8'
  );
  assert.equal(actual, built.source);
});

test('generated wheel userscript has a config fingerprint', () => {
  assert.match(api.CONFIG_FINGERPRINT, /^[a-f0-9]{12}$/);
  assert.equal(api.CONFIG_MAP_COUNT, maps.length);
  assert.equal(api.COUNTRY_COUNT, built.countries.length);
  assert.equal(api.SCRIPT_VERSION, '1.9.0');
  assert.ok(built.source.includes(api.CONFIG_FINGERPRINT));
  assert.ok(built.source.includes('@version      1.9.0'));
});

test('wheel script embeds the Explorer country list', () => {
  assert.equal(api.COUNTRIES.length, built.countries.length);
  assert.ok(api.COUNTRIES.length >= 100);
  const slugs = new Set();
  for (const country of api.COUNTRIES) {
    assert.ok(country.name, 'country name should not be empty');
    assert.match(country.slug, /^[a-z0-9-]+$/);
    assert.equal(slugs.has(country.slug), false, `duplicate slug ${country.slug}`);
    slugs.add(country.slug);
  }
});

test('random country picks a valid Explorer country', () => {
  const picked = api.pickRandomCountry();
  assert.ok(picked);
  assert.ok(api.COUNTRIES.some((country) => country.slug === picked.slug));
  assert.equal(typeof picked.name, 'string');
});

test('wheel script embeds every dashboard map', () => {
  assert.equal(api.MAPS.length, maps.length);
  assert.equal(api.MAPS.length > 0, true);
});

test('wheel script has no ambiguous dashboard aliases', () => {
  assert.equal(api.MAP_INDEX.conflicts.length, 0);
});

test('wheel script parses map + mode commands', () => {
  const acw = api.parseCommand('ACW NM');
  assert.equal(acw.mapQuery, 'acw');
  assert.equal(acw.mode, 'nm');

  const malaysia = api.parseCommand('Malaysia Move');
  assert.equal(malaysia.mapQuery, 'malaysia');
  assert.equal(malaysia.mode, 'move');

  const er = api.parseCommand('ER NMPZ');
  assert.equal(er.mapQuery, 'er');
  assert.equal(er.mode, 'nmpz');

  const decorated = api.parseCommand('Malaysia 🇲🇾 Move');
  assert.equal(decorated.mapQuery, 'malaysia');
  assert.equal(decorated.mode, 'move');

  const punctuated = api.parseCommand('ACW - NM');
  assert.equal(punctuated.mapQuery, 'acw');
  assert.equal(punctuated.mode, 'nm');
});

test('every dashboard shorthand, name, and alias resolves to its map', () => {
  for (const map of maps) {
    const keywords = [map.shorthand, map.geoguessrName, ...map.aliases].filter(Boolean);
    for (const keyword of keywords) {
      const resolved = api.resolveMap(keyword, api.MAP_INDEX);
      assert.equal(
        resolved.map?.shorthand,
        map.shorthand,
        `${keyword} should resolve to ${map.shorthand}`
      );
    }
  }
});

test('wheel script follows the dashboard default modes', () => {
  const defaults = Object.fromEntries(
    api.MAPS.filter((map) => map.defaultMode).map((map) => [map.shorthand, map.defaultMode])
  );
  assert.deepEqual(defaults, {
    ASW: 'nmpz',
    ARPZW: 'nmpz',
    '50/50': 'nmpz',
    AMW: 'move',
    AMMW: 'move'
  });
});

test('wheel script follows the dashboard weights', () => {
  for (const map of api.MAPS) {
    assert.ok(Number(map.weight) >= 1, `${map.shorthand} should have a positive weight`);
  }
  assert.equal(api.MAPS.find((map) => map.shorthand === 'AARW').weight, 10);
  assert.equal(api.MAPS.find((map) => map.shorthand === 'comp').weight, 10);
  assert.equal(api.MAPS.find((map) => map.shorthand === 'AMW').weight, 10);
});

test('wheel script picks a weighted random map', () => {
  assert.equal(api.weightedRandomMap(api.MAPS, () => 0).shorthand, api.MAPS[0].shorthand);
  assert.ok(api.weightedRandomMap(api.MAPS, () => 0.999));
});

test('wheel script separates map results from mode results', () => {
  const mapOnly = api.classifyWheelResult('ACW');
  assert.equal(mapOnly.map, 'ACW');
  assert.equal(mapOnly.mode, null);

  const modeOnly = api.classifyWheelResult('Move');
  assert.equal(modeOnly.map, undefined);
  assert.equal(modeOnly.mode, 'move');

  const combined = api.classifyWheelResult('Malaysia NMPZ');
  assert.equal(combined.map, 'malaysia');
  assert.equal(combined.mode, 'nmpz');

  for (const [text, mode] of [
    ['Random NM', 'nm'],
    ['Random Move', 'move'],
    ['Random NMPZ', 'nmpz']
  ]) {
    const randomMode = api.classifyWheelResult(text);
    assert.equal(randomMode.map, undefined);
    assert.equal(randomMode.mode, mode);
    assert.equal(randomMode.ignoredRandom, true);
  }

  const randomOnly = api.classifyWheelResult('random');
  assert.equal(randomOnly.map, 'random');
  assert.equal(randomOnly.mode, null);

  const blink = api.classifyWheelResult('Blink');
  assert.equal(blink.map, undefined);
  assert.equal(blink.mode, 'blink');
});

test('wheel script explains map conditions clearly', () => {
  const override = api.describeCommand('50/50 NM');
  assert.equal(override.map, '50/50');
  assert.equal(override.full, 'A 50/50 World (NMPZ)');
  assert.equal(override.defaultMode, 'NMPZ');
  assert.equal(override.wheelMode, 'NM');
  assert.equal(override.finalMode, 'NMPZ');
  assert.match(override.reason, /locked/);
  assert.match(override.reason, /ignored/);

  const moving = api.describeCommand('AMW NM');
  assert.equal(moving.defaultMode, 'Move');
  assert.equal(moving.wheelMode, 'NM');
  assert.equal(moving.finalMode, 'Move');
  assert.match(moving.reason, /locked/);

  const defaultOnly = api.describeCommand('50/50');
  assert.equal(defaultOnly.defaultMode, 'NMPZ');
  assert.equal(defaultOnly.wheelMode, null);
  assert.equal(defaultOnly.finalMode, 'NMPZ');
  assert.match(defaultOnly.reason, /default NMPZ/);

  const noDefault = api.describeCommand('comp');
  assert.equal(noDefault.defaultMode, null);
  assert.equal(noDefault.finalMode, 'unchanged');

  const modeOnly = api.describeCommand('NM');
  assert.equal(modeOnly.map, null);
  assert.equal(modeOnly.finalMode, 'NM');

  const blink = api.describeCommand('Blink');
  assert.equal(blink.map, null);
  assert.equal(blink.wheelMode, 'Blink (0.1s)');
  assert.equal(blink.finalMode, 'Blink (0.1s + NMPZ)');
  assert.match(blink.reason, /0\.1s/);

  const blinkMap = api.describeCommand('50/50 Blink');
  assert.equal(blinkMap.defaultMode, 'NMPZ');
  assert.equal(blinkMap.wheelMode, 'Blink (0.1s)');
  assert.equal(blinkMap.finalMode, 'NMPZ');
  assert.match(blinkMap.reason, /locked/);

  const unlisted = api.describeCommand('Portugal');
  assert.equal(unlisted.listed, false);
  assert.match(unlisted.reason, /search/);
});

test('forced wheel modes override locked map defaults', () => {
  const moved = api.describeCommand('ASW MOVEbarr');
  assert.equal(moved.map, 'ASW');
  assert.equal(moved.defaultMode, 'NMPZ');
  assert.equal(moved.wheelMode, 'MOVEbarr');
  assert.equal(moved.finalMode, 'MOVEbarr');
  assert.match(moved.reason, /Forced MOVEbarr overrides locked map default NMPZ/);

  const nm = api.describeCommand('AMW NMbarr');
  assert.equal(nm.defaultMode, 'Move');
  assert.equal(nm.wheelMode, 'NMbarr');
  assert.equal(nm.finalMode, 'NMbarr');
  assert.match(nm.reason, /Forced NMbarr overrides locked map default Move/);

  const nmpz = api.describeCommand('AMW NMPZbarr');
  assert.equal(nmpz.defaultMode, 'Move');
  assert.equal(nmpz.wheelMode, 'NMPZbarr');
  assert.equal(nmpz.finalMode, 'NMPZbarr');
  assert.match(nmpz.reason, /Forced NMPZbarr overrides locked map default Move/);

  const unlocked = api.describeCommand('comp NMbarr');
  assert.equal(unlocked.defaultMode, null);
  assert.equal(unlocked.finalMode, 'NMbarr');
  assert.match(unlocked.reason, /Forced NMbarr/);

  for (const [text, mode] of [
    ['MOVEbarr', 'movebarr'],
    ['NMbarr', 'nmbarr'],
    ['NMPZbarr', 'nmpzbarr']
  ]) {
    const classified = api.classifyWheelResult(text);
    assert.equal(classified.mode, mode);
  }
});

test('wheel script handles the Random country entry', () => {
  const random = api.classifyWheelResult('Random country');
  assert.equal(random.randomCountry, true);
  assert.equal(random.map, null);
  assert.equal(random.mode, null);

  const randomWithMode = api.classifyWheelResult('Random country NM');
  assert.equal(randomWithMode.randomCountry, true);
  assert.equal(randomWithMode.mode, 'nm');
  assert.ok(api.COUNTRIES.length >= 100);
});

test('random country conditions use the Explorer list', () => {
  const country = api.COUNTRIES.find((entry) => entry.name === 'Portugal');
  assert.ok(country);
  const details = api.describeCommand(country.name, { randomCountry: true });
  assert.equal(details.map, country.name);
  assert.equal(details.randomCountry, true);
  assert.match(details.reason, /Explorer/);
});

test('announcement mode labels match the party settings', () => {
  assert.equal(
    api.describeModeFromSettings({
      forbidMoving: false,
      forbidZooming: false,
      forbidRotating: false
    }),
    'Move'
  );
  assert.equal(
    api.describeModeFromSettings({
      forbidMoving: true,
      forbidZooming: false,
      forbidRotating: false
    }),
    'NM'
  );
  assert.equal(
    api.describeModeFromSettings({
      forbidMoving: true,
      forbidZooming: true,
      forbidRotating: true
    }),
    'NMPZ'
  );
  assert.equal(
    api.describeModeFromSettings({
      blinkMode: true,
      forbidMoving: true,
      forbidZooming: true,
      forbidRotating: true
    }),
    'Blink (0.1s)'
  );
  assert.match(
    api.describeModeFromSettings({
      forbidMoving: true,
      forbidZooming: true,
      forbidRotating: false
    }),
    /^Custom/
  );
});

test('announcement resolves configured map and Explorer country names', () => {
  const map = api.MAPS.find((entry) => entry.mapId && (entry.geoguessrName || entry.shorthand));
  assert.ok(map);
  assert.equal(api.resolvePartyMapName(map.mapId, null), map.geoguessrName || map.shorthand);

  const country = api.COUNTRIES.find((entry) => entry.slug === 'portugal');
  assert.ok(country);
  assert.equal(api.resolvePartyMapName('portugal', null), country.name);
  assert.equal(api.resolvePartyMapName('unknown-slug', { mapName: 'Last Applied' }), 'unknown-slug');
});

test('announcement message includes map and mode', () => {
  assert.equal(
    api.formatAnnouncement(
      { forbidMoving: true, forbidZooming: true, forbidRotating: true },
      'A Community World'
    ),
    'Map: A Community World | Mode: NMPZ'
  );
  assert.equal(
    api.formatAnnouncement({ blinkMode: true }, 'A Community World'),
    'Map: A Community World | Mode: Blink (0.1s)'
  );
});

test('wheel script hooks GeoGuessr before its socket starts', () => {
  assert.ok(built.source.includes('@run-at       document-start'));
  assert.ok(built.source.includes('@match        https://www.geoguessr.com/*'));
  assert.ok(built.source.includes("topic.startsWith('chat:InGame:')"));
  assert.ok(built.source.includes("code: 'ChatMessage'"));
  assert.ok(built.source.includes('PartyGameStarted'));
});
