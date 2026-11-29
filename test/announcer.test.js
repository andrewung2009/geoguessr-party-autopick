'use strict';

const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const { buildUserscript } = require('../scripts/build-wheel-userscript');

function createStorage(initial = {}) {
  const values = { ...initial };
  return {
    values,
    get(key, fallback) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : fallback;
    },
    set(key, value) {
      values[key] = value;
    }
  };
}

function loadAnnouncer(options = {}) {
  const built = buildUserscript();
  const storage = createStorage(options.storage || {});
  const frames = [];
  const debugCalls = [];
  const localStorageData = new Map();

  class MockWebSocket {
    constructor() {
      this.readyState = 1;
      this.listeners = new Map();
    }

    send(data) {
      frames.push(data);
    }

    addEventListener(type, listener) {
      const list = this.listeners.get(type) || [];
      list.push(listener);
      this.listeners.set(type, list);
    }

    emit(type, event) {
      for (const listener of this.listeners.get(type) || []) listener.call(this, event);
    }
  }

  const pageWindow = { WebSocket: MockWebSocket };
  const context = {
    location: {
      hostname: 'www.geoguessr.com',
      pathname: options.pathname || '/duels/test-game'
    },
    document: {
      readyState: 'loading',
      addEventListener() {}
    },
    GM_getValue(key, fallback) {
      return storage.get(key, fallback);
    },
    GM_setValue(key, value) {
      storage.set(key, value);
    },
    GM_deleteValue(key) {
      delete storage.values[key];
    },
    GM_addValueChangeListener() {},
    GM_addStyle() {},
    GM_xmlhttpRequest(options) {
      debugCalls.push(options);
      if (options.onload) options.onload({ status: 200, responseText: '{}' });
    },
    localStorage: {
      getItem(key) {
        return localStorageData.has(key) ? localStorageData.get(key) : null;
      },
      setItem(key, value) {
        localStorageData.set(key, String(value));
      },
      removeItem(key) {
        localStorageData.delete(key);
      }
    },
    unsafeWindow: pageWindow,
    window: pageWindow,
    fetch: async () => ({ ok: false, status: 401 }),
    setTimeout(fn) {
      fn();
      return 0;
    },
    setInterval() {
      return 0;
    },
    clearInterval() {},
    clearTimeout() {},
    console: { info() {}, log() {}, warn() {}, error() {} }
  };

  vm.createContext(context);
  vm.runInContext(built.source, context);

  return { context, MockWebSocket, frames, storage, localStorageData, debugCalls };
}

const ACW_MAP_ID = '62a44b22040f04bd36e8a914';

function baseStorage(overrides = {}) {
  const now = Date.now();
  return {
    ggWheelSelfId: 'user-1',
    ggWheelPartyState: {
      partyId: 'party-1',
      ownerId: 'user-1',
      gameSettings: {
        mapSlug: ACW_MAP_ID,
        forbidMoving: true,
        forbidZooming: true,
        forbidRotating: true,
        blinkMode: false
      },
      partySettings: {},
      updatedAt: now
    },
    ...overrides
  };
}

test('announcer posts the map and mode to in-game chat on game start', () => {
  const now = Date.now();
  const { MockWebSocket, frames, debugCalls } = loadAnnouncer({
    storage: baseStorage({
      ggWheelAnnouncePending: {
        key: 'lobby-1',
        partyId: 'party-1',
        message: 'Map: A Community World | Mode: NMPZ',
        at: now,
        sent: false
      }
    })
  });

  const socket = new MockWebSocket();
  socket.addEventListener('message', () => {});
  socket.send(
    JSON.stringify({
      code: 'Subscribe',
      topic: 'chat:InGame:TextMessages:game-123',
      accessToken: 'test-token'
    })
  );

  socket.emit('message', {
    data: JSON.stringify({
      code: 'Subscribed',
      topic: 'chat:InGame:TextMessages:game-123'
    })
  });

  assert.equal(frames.length, 2);
  assert.equal(JSON.parse(frames[0]).code, 'Subscribe');
  const sent = JSON.parse(frames[1]);
  assert.equal(sent.code, 'ChatMessage');
  assert.equal(sent.topic, 'chat:InGame:TextMessages:game-123');
  assert.equal(sent.payload, 'Map: A Community World | Mode: NMPZ');
  assert.equal(sent.accessToken, 'test-token');

  const sentDebug = debugCalls
    .map((call) => ({ headers: call.headers, payload: JSON.parse(call.data) }))
    .find((call) => call.payload.stage === 'sent');
  assert.ok(sentDebug);
  assert.equal(sentDebug.headers['X-Announce-Source'], 'gg-autopick');
  assert.equal(sentDebug.payload.message, 'Map: A Community World | Mode: NMPZ');
  assert.equal(sentDebug.payload.key, 'lobby-1');
});

test('announcer uses the server-confirmed chat topic when it has a suffix', () => {
  const { MockWebSocket, frames, storage } = loadAnnouncer({ storage: baseStorage() });
  const socket = new MockWebSocket();
  socket.addEventListener('message', () => {});

  socket.send(
    JSON.stringify({
      code: 'Subscribe',
      topic: 'chat:InGame:TextMessages:game-123',
      accessToken: 'test-token'
    })
  );

  assert.equal(frames.length, 1);

  storage.set('ggWheelAnnouncePending', {
    key: 'lobby-2',
    partyId: 'party-1',
    message: 'Map: A Community World | Mode: NMPZ',
    at: Date.now(),
    sent: false
  });

  socket.emit('message', {
    data: JSON.stringify({
      code: 'Subscribed',
      topic: 'chat:InGame:TextMessages:game-123:green'
    })
  });

  const sent = frames.map((frame) => JSON.parse(frame)).find((frame) => frame.code === 'ChatMessage');
  assert.ok(sent);
  assert.equal(sent.topic, 'chat:InGame:TextMessages:game-123:green');
  assert.equal(sent.accessToken, 'test-token');
});

test('announcer stays quiet when the local user is not the party owner', () => {
  const now = Date.now();
  const { MockWebSocket, frames } = loadAnnouncer({
    storage: baseStorage({
      ggWheelSelfId: 'user-2',
      ggWheelAnnouncePending: {
        key: 'lobby-1',
        partyId: 'party-1',
        message: 'Map: A Community World | Mode: NMPZ',
        at: now,
        sent: false
      }
    })
  });

  const socket = new MockWebSocket();
  socket.addEventListener('message', () => {});
  socket.send(
    JSON.stringify({
      code: 'Subscribe',
      topic: 'chat:InGame:TextMessages:game-123',
      accessToken: 'test-token'
    })
  );

  socket.emit('message', {
    data: JSON.stringify({
      code: 'Subscribed',
      topic: 'chat:InGame:TextMessages:game-123'
    })
  });

  assert.equal(frames.length, 1);
});

test('announcer falls back to party chat when in-game chat never subscribes', () => {
  const { MockWebSocket, frames } = loadAnnouncer({
    pathname: '/party/lobby/ABCDE',
    storage: baseStorage({
      ggWheelPartyState: {
        partyId: 'party-1',
        ownerId: 'user-1',
        gameSettings: {
          mapSlug: ACW_MAP_ID,
          forbidMoving: false,
          forbidZooming: false,
          forbidRotating: false,
          blinkMode: false
        },
        partySettings: {},
        updatedAt: Date.now()
      }
    })
  });

  const socket = new MockWebSocket();
  socket.send(
    JSON.stringify({
      code: 'Subscribe',
      topic: 'chat:Party:TextMessages:party-1',
      accessToken: 'party-token'
    })
  );

  socket.addEventListener('message', () => {});
  socket.emit('message', {
    data: JSON.stringify({
      code: 'PartyGameStarted',
      payload: JSON.stringify({
        lobbyId: 'lobby-1',
        gameType: 'TeamDuels',
        players: ['user-1']
      })
    })
  });

  const sent = frames.map((frame) => JSON.parse(frame)).find((frame) => frame.code === 'ChatMessage');
  assert.ok(sent);
  assert.equal(sent.topic, 'chat:Party:TextMessages:party-1');
  assert.equal(sent.payload, 'Map: A Community World | Mode: Move');
  assert.equal(sent.accessToken, 'party-token');
});

test('announcer turns PartyGameStarted into one in-game chat message', () => {
  const { MockWebSocket, frames, storage } = loadAnnouncer({
    pathname: '/party/lobby/ABCDE',
    storage: baseStorage({
      ggWheelPartyState: {
        partyId: 'party-1',
        ownerId: 'user-1',
        gameSettings: {
          mapSlug: ACW_MAP_ID,
          forbidMoving: false,
          forbidZooming: false,
          forbidRotating: false,
          blinkMode: false
        },
        partySettings: {},
        updatedAt: Date.now()
      }
    })
  });

  const socket = new MockWebSocket();
  socket.addEventListener('message', () => {});

  socket.emit('message', {
    data: JSON.stringify({
      code: 'PartyGameStarted',
      payload: JSON.stringify({
        lobbyId: 'lobby-1',
        gameType: 'TeamDuels',
        players: ['user-1']
      })
    })
  });

  assert.ok(storage.values.ggWheelAnnouncePending);
  assert.equal(storage.values.ggWheelAnnouncePending.key, 'lobby-1');

  socket.send(
    JSON.stringify({
      code: 'Subscribe',
      topic: 'chat:InGame:TextMessages:game-123',
      accessToken: 'test-token'
    })
  );

  socket.emit('message', {
    data: JSON.stringify({
      code: 'Subscribed',
      topic: 'chat:InGame:TextMessages:game-123'
    })
  });

  const sent = frames.map((frame) => JSON.parse(frame)).find((frame) => frame.code === 'ChatMessage');
  assert.ok(sent);
  assert.equal(sent.payload, 'Map: A Community World | Mode: Move');
  assert.equal(sent.topic, 'chat:InGame:TextMessages:game-123');
});
