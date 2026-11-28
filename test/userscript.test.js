'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const USERSCRIPT_PATH = path.join(ROOT, 'userscript', 'geoguessr-party-autopick.user.js');
const SOURCE = fs.readFileSync(USERSCRIPT_PATH, 'utf8');

function loadUserscriptApi() {
  const source = SOURCE.replace(
    /\n\}\)\(\);\s*$/,
    `\n  globalThis.__apTest = {
    describeModeFromSettings,
    formatAnnouncement,
    resolvePartyMapName,
    parseSocketJson,
    parseSocketPayload,
    setAnnounceTestData(data) {
      if (data.mapNames) mapNames = data.mapNames;
      if (data.remoteCountries) remoteCountries = data.remoteCountries;
      if (data.remoteMaps) remoteMaps = data.remoteMaps;
    }
  };\n})();\n`
  );

  const context = {
    location: { hostname: 'example.com', pathname: '/' },
    document: {
      readyState: 'loading',
      addEventListener() {}
    },
    GM_getValue(key, fallback) {
      return fallback;
    },
    GM_setValue() {},
    GM_deleteValue() {},
    GM_addStyle() {},
    console
  };

  vm.createContext(context);
  vm.runInContext(source, context);
  return context.__apTest;
}

const api = loadUserscriptApi();

test('bridge userscript is valid JavaScript', () => {
  assert.doesNotThrow(() => new vm.Script(SOURCE, { filename: 'geoguessr-party-autopick.user.js' }));
});

test('bridge userscript runs before GeoGuessr creates its socket', () => {
  assert.ok(SOURCE.includes('@version      1.1.0'));
  assert.ok(SOURCE.includes('@run-at       document-start'));
  assert.ok(SOURCE.includes('@match        https://www.geoguessr.com/*'));
  assert.ok(SOURCE.includes("topic.startsWith('chat:InGame:')"));
  assert.ok(SOURCE.includes("code: 'ChatMessage'"));
  assert.ok(SOURCE.includes('PartyGameStarted'));
});

test('bridge userscript describes party modes for chat', () => {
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
});

test('bridge userscript formats the chat announcement', () => {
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

test('bridge userscript resolves map and country names', () => {
  api.setAnnounceTestData({
    mapNames: { 'map-1': 'A Community World' },
    remoteCountries: [{ name: 'Portugal', slug: 'portugal' }],
    remoteMaps: [{ shorthand: 'ACW', geoguessrName: 'A Community World', mapId: 'map-1' }]
  });

  assert.equal(api.resolvePartyMapName('map-1', null), 'A Community World');
  assert.equal(api.resolvePartyMapName('portugal', null), 'Portugal');
  assert.equal(
    api.resolvePartyMapName('unknown', { mapId: 'other', mapName: 'Last Applied' }),
    'unknown'
  );
});

test('bridge userscript parses websocket frames safely', () => {
  assert.equal(api.parseSocketJson('{"code":"PartyUpdated"}').code, 'PartyUpdated');
  assert.equal(api.parseSocketJson('{"code":"PartyUpdated"}\u001e').code, 'PartyUpdated');
  assert.equal(api.parseSocketJson('not json'), null);
  assert.equal(api.parseSocketPayload('{"partyId":"abc"}').partyId, 'abc');
  assert.equal(api.parseSocketPayload(null), null);
});
