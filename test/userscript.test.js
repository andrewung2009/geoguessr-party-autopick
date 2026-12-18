'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const USERSCRIPT_PATH = path.join(ROOT, 'userscript', 'geoguessr-party-autopick.user.js');
const SOURCE = fs.readFileSync(USERSCRIPT_PATH, 'utf8');

function loadUserscriptApi(values = {}) {
  const source = SOURCE.replace(
    /\n\}\)\(\);\s*$/,
    `\n  globalThis.__apTest = {
    describeModeFromSettings,
    formatAnnouncement,
    resolvePartyMapName,
    parseSocketJson,
    parseSocketPayload,
    postAnnounceDebug,
    debugSnapshot,
    setAnnounceTestData(data) {
      if (data.mapNames) mapNames = data.mapNames;
      if (data.remoteCountries) remoteCountries = data.remoteCountries;
      if (data.remoteMaps) remoteMaps = data.remoteMaps;
    }
  };\n})();\n`
  );

  const gmCalls = [];
  const pageWindow = { __GEOGUESSR_BUILD_ID__: 'test-build' };
  const context = {
    location: { hostname: 'example.com', pathname: '/' },
    document: {
      readyState: 'loading',
      title: 'Test page',
      visibilityState: 'visible',
      addEventListener() {}
    },
    navigator: { userAgent: 'test-agent' },
    window: pageWindow,
    unsafeWindow: pageWindow,
    GM_getValue(key, fallback) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : fallback;
    },
    GM_setValue() {},
    GM_deleteValue() {},
    GM_addStyle() {},
    GM_xmlhttpRequest(options) {
      gmCalls.push(options);
      if (options.onload) options.onload({ status: 200, responseText: '{}' });
    },
    console
  };

  vm.createContext(context);
  vm.runInContext(source, context);
  context.__apTest.gmCalls = gmCalls;
  return context.__apTest;
}

const api = loadUserscriptApi();

test('bridge userscript is valid JavaScript', () => {
  assert.doesNotThrow(() => new vm.Script(SOURCE, { filename: 'geoguessr-party-autopick.user.js' }));
});

test('bridge userscript runs before GeoGuessr creates its socket', () => {
  assert.ok(SOURCE.includes('@version      1.2.0'));
  assert.ok(SOURCE.includes('@run-at       document-start'));
  assert.ok(SOURCE.includes('@match        https://www.geoguessr.com/*'));
  assert.ok(SOURCE.includes("topic.startsWith('chat:InGame:')"));
  assert.ok(SOURCE.includes("code: 'ChatMessage'"));
  assert.ok(SOURCE.includes('PartyGameStarted'));
  assert.ok(SOURCE.includes('movebarr:'));
  assert.ok(SOURCE.includes('nmbarr:'));
  assert.ok(SOURCE.includes('nmpzbarr:'));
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

test('bridge userscript posts announcement diagnostics to the local bridge', () => {
  const diagnosticApi = loadUserscriptApi({ bridgeSecret: 'test-secret' });

  diagnosticApi.postAnnounceDebug({
    stage: 'sent',
    ok: true,
    key: 'lobby-1',
    message: 'Map: A Community World | Mode: NMPZ'
  });

  assert.equal(diagnosticApi.gmCalls.length, 1);
  const call = diagnosticApi.gmCalls[0];
  assert.equal(call.method, 'POST');
  assert.equal(call.url, 'http://127.0.0.1:8787/announce-debug');
  assert.equal(call.headers['X-Bridge-Secret'], 'test-secret');

  const payload = JSON.parse(call.data);
  assert.equal(payload.source, 'bridge');
  assert.equal(payload.stage, 'sent');
  assert.equal(payload.key, 'lobby-1');
  assert.equal(payload.message, 'Map: A Community World | Mode: NMPZ');
});

test('bridge userscript returns a debug snapshot of the page state', async () => {
  const snapshot = await api.debugSnapshot();

  assert.equal(snapshot.version, '1.2.0');
  assert.equal(snapshot.title, 'Test page');
  assert.equal(snapshot.pathname, '/');
  assert.equal(snapshot.buildId, 'test-build');
  assert.ok(snapshot.announcer);
  assert.equal(snapshot.announcer.enabled, true);
  assert.equal(snapshot.announcer.host, false);
  assert.ok(Array.isArray(snapshot.announcer.recentErrors));
});

test('bridge userscript parses websocket frames safely', () => {
  assert.equal(api.parseSocketJson('{"code":"PartyUpdated"}').code, 'PartyUpdated');
  assert.equal(api.parseSocketJson('{"code":"PartyUpdated"}\u001e').code, 'PartyUpdated');
  assert.equal(api.parseSocketJson('not json'), null);
  assert.equal(api.parseSocketPayload('{"partyId":"abc"}').partyId, 'abc');
  assert.equal(api.parseSocketPayload(null), null);
});
