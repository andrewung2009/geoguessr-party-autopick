'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

process.env.BRIDGE_SECRET = 'test-secret';
process.env.BRIDGE_PORT = '0';

const { Bridge, pickRandomCountry } = require('../src/bridge');
const { loadConfig } = require('../src/config');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(port, path, options = {}) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    ...options,
    headers: {
      'X-Bridge-Secret': 'test-secret',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: response.status, body };
}

const TEST_MAPS = [
  {
    shorthand: 'comp',
    geoguessrName: 'A Competitive World',
    mapId: 'comp-id',
    defaultMode: '',
    aliases: ['comp'],
    weight: 10
  },
  {
    shorthand: 'ASW',
    geoguessrName: 'A Skewed World',
    mapId: 'asw-id',
    defaultMode: 'nmpz',
    aliases: ['skewed'],
    weight: 1
  },
  {
    shorthand: 'AMW',
    geoguessrName: 'A Moving World',
    mapId: 'amw-id',
    defaultMode: 'move',
    aliases: ['amw'],
    weight: 10
  }
];

function makeTestBridge(options = {}) {
  return new Bridge({
    maps: TEST_MAPS,
    countries: [],
    cache: {},
    ...options,
    bridgeSecret: 'test-secret',
    bridgePort: 8787
  });
}

test('bridge delivers a command and receives the result', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const health = await request(port, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.ok, true);

    const nextPromise = request(port, '/next');
    await sleep(120);

    const commandPromise = request(port, '/command', {
      method: 'POST',
      body: JSON.stringify({ text: 'comp NM', wait: true, timeoutMs: 5000 })
    });

    const next = await nextPromise;
    assert.equal(next.status, 200);
    assert.equal(next.body.mode, 'nm');
    assert.equal(next.body.map.name, 'A Competitive World');

    const result = await request(port, '/result', {
      method: 'POST',
      body: JSON.stringify({
        id: next.body.id,
        ok: true,
        message: 'Applied.',
        mapKey: next.body.map.key,
        mapName: next.body.map.name,
        mode: next.body.mode
      })
    });
    assert.equal(result.status, 200);

    const command = await commandPromise;
    assert.equal(command.status, 200);
    assert.equal(command.body.ok, true);
    assert.equal(command.body.mapName, 'A Competitive World');
    assert.equal(command.body.modeLabel, 'NM');
  } finally {
    bridge.stop();
  }
});

test('bridge exposes maps and previews a command', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const maps = await request(port, '/maps');
    assert.equal(maps.status, 200);
    assert.equal(maps.body.ok, true);
    assert.equal(maps.body.maps.length, loadConfig().maps.length);
    assert.equal(Array.isArray(maps.body.conflicts), true);

    const preview = await request(port, '/maps/preview', {
      method: 'POST',
      body: JSON.stringify({ text: 'comp NM' })
    });
    assert.equal(preview.status, 200);
    assert.equal(preview.body.ok, true);
    assert.equal(preview.body.map.name, 'A Competitive World');
    assert.equal(preview.body.mode, 'nm');
    assert.equal(preview.body.modeLabel, 'NM');

    const customPreview = await request(port, '/maps/preview', {
      method: 'POST',
      body: JSON.stringify({
        text: 'tm nmpz',
        maps: [
          {
            shorthand: 'testmap',
            geoguessrName: 'Test Map',
            mapId: 'abc',
            aliases: ['tm'],
            weight: 1
          }
        ]
      })
    });
    assert.equal(customPreview.status, 200);
    assert.equal(customPreview.body.ok, true);
    assert.equal(customPreview.body.map.key, 'testmap');
    assert.equal(customPreview.body.mode, 'nmpz');
  } finally {
    bridge.stop();
  }
});

test('bridge forwards a search to the userscript and returns results', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const nextPromise = request(port, '/next');
    await sleep(120);

    const searchPromise = request(port, '/search', {
      method: 'POST',
      body: JSON.stringify({ query: 'A Competitive World', timeoutMs: 5000 })
    });

    const next = await nextPromise;
    assert.equal(next.status, 200);
    assert.equal(next.body.type, 'search');
    assert.equal(next.body.query, 'A Competitive World');

    const ack = await request(port, '/result', {
      method: 'POST',
      body: JSON.stringify({
        id: next.body.id,
        type: 'search',
        ok: true,
        results: [
          { id: '668ea3252973190af74233b5', name: 'A Competitive World', likes: 5000 }
        ]
      })
    });
    assert.equal(ack.status, 200);

    const search = await searchPromise;
    assert.equal(search.status, 200);
    assert.equal(search.body.ok, true);
    assert.equal(search.body.results.length, 1);
    assert.equal(search.body.results[0].name, 'A Competitive World');
  } finally {
    bridge.stop();
  }
});

test('bridge explains that map search needs the userscript', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const search = await request(port, '/search', {
      method: 'POST',
      body: JSON.stringify({ query: 'World' })
    });
    assert.equal(search.status, 422);
    assert.equal(search.body.ok, false);
    assert.match(search.body.message, /not connected/);
  } finally {
    bridge.stop();
  }
});

test('bridge creates a search-backed job for an unknown map', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const command = await request(port, '/command', {
      method: 'POST',
      body: JSON.stringify({ text: 'not a real map xyz', deliver: false })
    });

    assert.equal(command.status, 200);
    assert.equal(command.body.ok, true);
    assert.equal(command.body.job.map.dynamic, true);
    assert.equal(command.body.job.map.key, '@search:not a real map xyz');
  } finally {
    bridge.stop();
  }
});

test('testKeywords accepts the shipped config', () => {
  const bridge = new Bridge(loadConfig());
  const result = bridge.testKeywords();
  assert.equal(result.ok, true);
  assert.equal(result.summary.maps, loadConfig().maps.length);
  assert.equal(result.summary.issues, 0);
});

test('testKeywords finds a keyword conflict', () => {
  const bridge = new Bridge(loadConfig());
  const result = bridge.testKeywords([
    { shorthand: 'alpha', geoguessrName: 'Alpha Map', mapId: '1', aliases: ['same'], weight: 1 },
    { shorthand: 'beta', geoguessrName: 'Beta Map', mapId: '2', aliases: ['same'], weight: 1 }
  ]);
  assert.equal(result.ok, true);
  assert.ok(result.summary.issues > 0);
});

test('map-only commands use the map default mode', () => {
  const bridge = new Bridge(loadConfig());
  const cases = [
    ['AMW', 'move'],
    ['AMMW', 'move'],
    ['ASW', 'nmpz'],
    ['ARPZW', 'nmpz'],
    ['50/50', 'nmpz'],
    ['comp', null]
  ];

  for (const [text, expected] of cases) {
    const created = bridge.createJob(text);
    assert.equal(created.ok, true, text);
    assert.equal(created.job.mode, expected, text);
  }
});

test('a map default mode overrides an explicit mode', () => {
  const bridge = new Bridge(loadConfig());
  const created = bridge.createJob('AMW NM');
  assert.equal(created.ok, true);
  assert.equal(created.job.mode, 'move');
  assert.equal(created.job.modeLabel, 'Move');
  assert.equal(created.job.modeSource, 'locked');
  assert.equal(bridge.lastMode, 'nm');
});

test('Blink cannot override a locked map default', () => {
  const bridge = makeTestBridge();
  const created = bridge.createJob('ASW Blink');
  assert.equal(created.ok, true);
  assert.equal(created.job.mode, 'nmpz');
  assert.equal(created.job.modeSource, 'locked');
});

test('forced modes override locked map defaults', () => {
  const bridge = makeTestBridge();

  const moved = bridge.createJob('ASW MOVEbarr');
  assert.equal(moved.ok, true);
  assert.equal(moved.job.mode, 'movebarr');
  assert.equal(moved.job.modeLabel, 'MOVEbarr');
  assert.equal(moved.job.modeSource, 'forced');

  const nm = bridge.createJob('ASW NMbarr');
  assert.equal(nm.ok, true);
  assert.equal(nm.job.mode, 'nmbarr');
  assert.equal(nm.job.modeLabel, 'NMbarr');

  const nmpz = bridge.createJob('AMW NMPZbarr');
  assert.equal(nmpz.ok, true);
  assert.equal(nmpz.job.mode, 'nmpzbarr');
  assert.equal(nmpz.job.modeLabel, 'NMPZbarr');
});

test('a remembered forced mode overrides later locked map defaults', () => {
  const bridge = makeTestBridge();
  bridge.createJob('NMbarr');

  const result = bridge.createJob('ASW');
  assert.equal(result.ok, true);
  assert.equal(result.job.mode, 'nmbarr');
  assert.equal(result.job.modeSource, 'forced');
});

test('Random NM is mode-only and remembers NM', () => {
  const bridge = makeTestBridge();
  const result = bridge.createJob('Random NM');

  assert.equal(result.ok, true);
  assert.equal(result.job.map, null);
  assert.equal(result.job.mode, 'nm');
  assert.equal(result.job.modeSource, 'explicit');
  assert.equal(result.job.ignoredRandom, true);
  assert.equal(bridge.lastMode, 'nm');
});

test('Random Move and Random NMPZ only change the mode', () => {
  const bridge = makeTestBridge();

  for (const [text, mode] of [
    ['Random Move', 'move'],
    ['Random NMPZ', 'nmpz']
  ]) {
    const result = bridge.createJob(text);
    assert.equal(result.ok, true);
    assert.equal(result.job.map, null);
    assert.equal(result.job.mode, mode);
    assert.equal(result.job.ignoredRandom, true);
  }
});

test('a country message reuses the remembered mode', () => {
  const bridge = makeTestBridge();
  bridge.createJob('Random NMPZ');

  const result = bridge.createJob('Portugal');

  assert.equal(result.ok, true);
  assert.equal(result.job.map.key, '@search:portugal');
  assert.equal(result.job.map.name, 'portugal');
  assert.equal(result.job.map.mapId, '');
  assert.equal(result.job.map.dynamic, true);
  assert.equal(result.job.mode, 'nmpz');
  assert.equal(result.job.modeSource, 'remembered');
});

test('a cached country ID is reused', () => {
  const bridge = makeTestBridge({ cache: { '@search:portugal': 'portugal-id' } });
  const result = bridge.createJob('Portugal');

  assert.equal(result.ok, true);
  assert.equal(result.job.map.key, '@search:portugal');
  assert.equal(result.job.map.mapId, 'portugal-id');
});

test('map default mode wins over the remembered mode', () => {
  const bridge = makeTestBridge();
  bridge.createJob('Random NM');

  const result = bridge.createJob('ASW');

  assert.equal(result.job.mode, 'nmpz');
  assert.equal(result.job.modeSource, 'default');
});

test('an explicit mode in the country message wins', () => {
  const bridge = makeTestBridge();
  bridge.createJob('Random NM');

  const result = bridge.createJob('Portugal move');

  assert.equal(result.job.map.key, '@search:portugal');
  assert.equal(result.job.mode, 'move');
  assert.equal(result.job.modeSource, 'explicit');
});

test('config map-only messages reuse the remembered mode', () => {
  const bridge = makeTestBridge();
  bridge.createJob('comp NM');

  const result = bridge.createJob('comp');

  assert.equal(result.job.map.key, 'comp');
  assert.equal(result.job.mode, 'nm');
  assert.equal(result.job.modeSource, 'remembered');
});

test('an unknown map with no remembered mode stays map-only', () => {
  const bridge = makeTestBridge();
  const result = bridge.createJob('Portugal');

  assert.equal(result.ok, true);
  assert.equal(result.job.map.dynamic, true);
  assert.equal(result.job.mode, null);
  assert.equal(result.job.modeSource, null);
});

test('bare random still picks a configured weighted random map', () => {
  const bridge = makeTestBridge();
  const result = bridge.createJob('random');

  assert.equal(result.ok, true);
  assert.ok(result.job.map);
  assert.ok(TEST_MAPS.some((map) => map.shorthand === result.job.map.key));
});

test('Blink is a mode-only command', () => {
  const bridge = makeTestBridge();
  const result = bridge.createJob('Blink');

  assert.equal(result.ok, true);
  assert.equal(result.job.map, null);
  assert.equal(result.job.mode, 'blink');
  assert.equal(result.job.modeLabel, 'Blink (0.1s)');
  assert.equal(bridge.lastMode, 'blink');
});

test('Blink can be combined with a map', () => {
  const bridge = makeTestBridge();
  const result = bridge.createJob('comp Blink');

  assert.equal(result.ok, true);
  assert.equal(result.job.map.key, 'comp');
  assert.equal(result.job.mode, 'blink');
});

test('pickRandomCountry returns a country or null', () => {
  const countries = [
    { name: 'Portugal', slug: 'portugal' },
    { name: 'Japan', slug: 'japan' }
  ];

  assert.equal(pickRandomCountry(countries, () => 0).slug, 'portugal');
  assert.equal(pickRandomCountry(countries, () => 0.999).slug, 'japan');
  assert.equal(pickRandomCountry([], () => 0), null);
});

test('config payload includes Explorer countries for the chat announcer', () => {
  const bridge = makeTestBridge({
    countries: [
      { name: 'Portugal', slug: 'portugal' },
      { name: 'Japan', slug: 'japan' }
    ]
  });

  const payload = bridge.getConfigPayload();
  assert.deepEqual(payload.countries, [
    { name: 'Portugal', slug: 'portugal' },
    { name: 'Japan', slug: 'japan' }
  ]);
  assert.ok(Array.isArray(payload.maps));
});

test('announcement diagnostics are sanitized before logging', () => {
  const bridge = makeTestBridge();
  const lines = [];
  const original = console.log;
  console.log = (...args) => lines.push(args.join(' '));

  try {
    const result = bridge.handleAnnounceDebug({
      stage: 'sent\ninjected',
      ok: true,
      source: 'wheel',
      key: 'lobby-1',
      host: true,
      enabled: true,
      message: 'Map: A Community World | Mode: NMPZ\nsecond line',
      topic: 'chat:InGame:TextMessages:game-1',
      accessToken: 'must-not-be-logged'
    });

    assert.equal(result.ok, true);
    assert.equal(result.entry.stage, 'sent injected');
    assert.equal(result.entry.message, 'Map: A Community World | Mode: NMPZ second line');
    assert.equal(result.entry.accessToken, undefined);
  } finally {
    console.log = original;
  }

  assert.equal(lines.length, 1);
  assert.match(lines[0], /^\[announce\] /);
  assert.match(lines[0], /stage="sent injected"/);
  assert.match(lines[0], /source="wheel"/);
  assert.match(lines[0], /host=true/);
  assert.match(lines[0], /topic="chat:InGame:TextMessages:game-1"/);
  assert.doesNotMatch(lines[0], /must-not-be-logged/);
});

test('announcement diagnostics endpoint requires the bridge secret', async () => {
  const bridge = new Bridge(loadConfig());
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;
  const original = console.log;
  const lines = [];
  console.log = (...args) => lines.push(args.join(' '));

  try {
    const good = await request(port, '/announce-debug', {
      method: 'POST',
      body: JSON.stringify({ stage: 'boot', path: '/party/lobby/ABCDE', host: true })
    });
    assert.equal(good.status, 200);
    assert.equal(good.body.ok, true);

    const wheel = await request(port, '/announce-debug', {
      method: 'POST',
      body: JSON.stringify({ stage: 'wheel-test', host: true }),
      headers: {
        'X-Bridge-Secret': 'wrong-secret',
        'X-Announce-Source': 'gg-autopick'
      }
    });
    assert.equal(wheel.status, 200);
    assert.equal(wheel.body.ok, true);

    const bad = await request(port, '/announce-debug', {
      method: 'POST',
      body: '{}',
      headers: { 'X-Bridge-Secret': 'wrong-secret' }
    });
    assert.equal(bad.status, 401);
  } finally {
    console.log = original;
    server.close();
  }

  assert.ok(lines.some((line) => line.includes('[announce]')));
});

test('debug snapshot job reaches the userscript and returns its data', async () => {
  const bridge = new Bridge(loadConfig());
  bridge.lastClientPoll = Date.now();
  const server = bridge.start();
  if (!server.listening) await once(server, 'listening');

  const port = server.address().port;

  try {
    const snapshotPromise = request(port, '/debug/snapshot', {
      method: 'POST',
      body: JSON.stringify({ timeoutMs: 3000 })
    });

    let job = null;
    for (let attempt = 0; attempt < 20 && !job; attempt += 1) {
      const next = await request(port, '/next');
      if (next.status === 200 && next.body?.type === 'debug') job = next.body;
      else await sleep(25);
    }

    assert.ok(job, 'the debug job should be delivered to the userscript');
    assert.equal(job.action, 'snapshot');

    const result = await request(port, '/result', {
      method: 'POST',
      body: JSON.stringify({
        id: job.id,
        type: 'debug',
        ok: true,
        data: { version: 'test-snapshot', href: '/team-duels/test' }
      })
    });
    assert.equal(result.status, 200);

    const snapshot = await snapshotPromise;
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.body.ok, true);
    assert.equal(snapshot.body.data.version, 'test-snapshot');
    assert.equal(snapshot.body.data.href, '/team-duels/test');
  } finally {
    server.close();
  }
});

test('Random country uses the Explorer country list', () => {
  const bridge = makeTestBridge({
    countries: [
      { name: 'Portugal', slug: 'portugal' },
      { name: 'Japan', slug: 'japan' }
    ]
  });

  const result = bridge.createJob('Random country NM');

  assert.equal(result.ok, true);
  assert.match(result.job.map.key, /^@country:/);
  assert.ok(['portugal', 'japan'].includes(result.job.map.mapId));
  assert.equal(result.job.map.name, result.job.map.shorthand);
  assert.equal(result.job.mode, 'nm');
});

test('Random country works with Blink', () => {
  const bridge = makeTestBridge({
    countries: [{ name: 'Portugal', slug: 'portugal' }]
  });

  const result = bridge.createJob('Random country Blink');

  assert.equal(result.ok, true);
  assert.equal(result.job.map.mapId, 'portugal');
  assert.equal(result.job.mode, 'blink');
});
