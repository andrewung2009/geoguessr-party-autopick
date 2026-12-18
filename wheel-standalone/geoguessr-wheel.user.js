// ==UserScript==
// @name         GeoGuessr Wheel Autopick
// @namespace    https://geoguessr-party-autopick.local/wheel
// @version      1.9.0
// @description  Apply a GeoGuessr party map and mode from a Wheel of Names result.
// @updateURL    https://raw.githubusercontent.com/andrewung2009/geoguessr-party-autopick/main/wheel-standalone/geoguessr-wheel.user.js
// @downloadURL  https://raw.githubusercontent.com/andrewung2009/geoguessr-party-autopick/main/wheel-standalone/geoguessr-wheel.user.js
// @match        https://www.geoguessr.com/*
// @match        https://geoguessr.com/*
// @match        https://wheelofnames.com/*
// @match        https://www.wheelofnames.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// @connect      localhost
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const IS_WHEEL = /(^|\.)wheelofnames\.com$/i.test(location.hostname);
  const IS_GEO = /(^|\.)geoguessr\.com$/i.test(location.hostname);

  const SCRIPT_VERSION = '1.9.0';
  const MAPS = [
  {
    "shorthand": "ACW",
    "geoguessrName": "A Community World",
    "mapId": "62a44b22040f04bd36e8a914",
    "defaultMode": "",
    "aliases": [
      "community"
    ],
    "weight": 3
  },
  {
    "shorthand": "A Pinpointable World",
    "geoguessrName": "A Pinpointable World",
    "mapId": "6029991c5048850001d572a9",
    "defaultMode": "",
    "aliases": [
      "pinpointable",
      "apw"
    ],
    "weight": 1
  },
  {
    "shorthand": "An Official World",
    "geoguessrName": "An Official World",
    "mapId": "652ba0d9002aa0d36f996153",
    "defaultMode": "",
    "aliases": [
      "aow"
    ],
    "weight": 3
  },
  {
    "shorthand": "Dirty World",
    "geoguessrName": "Dirty World",
    "mapId": "63f3ff1e0355e40ded075e0c",
    "defaultMode": "",
    "aliases": [
      "dirty",
      "adw",
      "a dirty world"
    ],
    "weight": 1
  },
  {
    "shorthand": "ARW",
    "geoguessrName": "A Rural World",
    "mapId": "5be0de51fe3a84037ca36447",
    "defaultMode": "",
    "aliases": [
      "rural",
      "rural world"
    ],
    "weight": 1
  },
  {
    "shorthand": "AARW",
    "geoguessrName": "An Arbitrary Rural World",
    "mapId": "643dbc7ccc47d3a344307998",
    "defaultMode": "",
    "aliases": [
      "aarw",
      "arbitrary rural",
      "arbitrary rural world"
    ],
    "weight": 10
  },
  {
    "shorthand": "AI Degen",
    "geoguessrName": "AI Degenerated World",
    "mapId": "6367bcd862285023a1d61e75",
    "defaultMode": "",
    "aliases": [
      "degenerated",
      "ai degenerated"
    ],
    "weight": 1
  },
  {
    "shorthand": "AI Gen",
    "geoguessrName": "AI Generated World",
    "mapId": "5dbaf08ed0d2a478444d2e8e",
    "defaultMode": "",
    "aliases": [
      "ai gen",
      "aigen"
    ],
    "weight": 1
  },
  {
    "shorthand": "AAW",
    "geoguessrName": "An Arbitrary World",
    "mapId": "6089bfcff6a0770001f645dd",
    "defaultMode": "",
    "aliases": [
      "arbitrary",
      "arbitrary world"
    ],
    "weight": 3
  },
  {
    "shorthand": "AIW",
    "geoguessrName": "An Improved World",
    "mapId": "5b0a80f8596695b708122809",
    "defaultMode": "",
    "aliases": [
      "improved",
      "aiw"
    ],
    "weight": 3
  },
  {
    "shorthand": "urban",
    "geoguessrName": "An Urban World",
    "mapId": "640d01bf1b14982128374759",
    "defaultMode": "",
    "aliases": [
      "urban",
      "auw"
    ],
    "weight": 1
  },
  {
    "shorthand": "ISTS",
    "geoguessrName": "I Saw The Sign 2.0",
    "mapId": "5cfda2c9bc79e16dd866104d",
    "defaultMode": "",
    "aliases": [
      "saw the sign",
      "sign"
    ],
    "weight": 1
  },
  {
    "shorthand": "Indo",
    "geoguessrName": "Indonesia",
    "mapId": "indonesia",
    "defaultMode": "",
    "aliases": [
      "indonesia"
    ],
    "weight": 1
  },
  {
    "shorthand": "Malaysia",
    "geoguessrName": "Malaysia",
    "mapId": "malaysia",
    "defaultMode": "",
    "aliases": [
      "malaysia"
    ],
    "weight": 1
  },
  {
    "shorthand": "USA",
    "geoguessrName": "USA",
    "mapId": "usa",
    "defaultMode": "",
    "aliases": [
      "usa",
      "united states"
    ],
    "weight": 1
  },
  {
    "shorthand": "World",
    "geoguessrName": "World",
    "mapId": "world",
    "defaultMode": "",
    "aliases": [
      "world"
    ],
    "weight": 1
  },
  {
    "shorthand": "ATW",
    "geoguessrName": "A Tweaked World",
    "mapId": "64205c50e014cf9bb1a04e01",
    "defaultMode": "",
    "aliases": [
      "tweaked",
      "tweaked world"
    ],
    "weight": 1
  },
  {
    "shorthand": "AVW",
    "geoguessrName": "A Varied World",
    "mapId": "64ce812adc7614680516ff8c",
    "defaultMode": "",
    "aliases": [
      "varied",
      "varied world"
    ],
    "weight": 3
  },
  {
    "shorthand": "ASW",
    "geoguessrName": "A Skewed World",
    "mapId": "6165f7176c26ac00016bca3d",
    "defaultMode": "nmpz",
    "aliases": [
      "skewed",
      "skewed world"
    ],
    "weight": 1
  },
  {
    "shorthand": "rainbolt",
    "geoguessrName": "A Rainbolt World",
    "mapId": "65c86935d327035509fd616f",
    "defaultMode": "",
    "aliases": [
      "rainbolt",
      "rainbolt world"
    ],
    "weight": 3
  },
  {
    "shorthand": "ACP",
    "geoguessrName": "A Curated Planet",
    "mapId": "642a97be3c5b7968a1eb1af3",
    "defaultMode": "",
    "aliases": [
      "curated",
      "curated planet"
    ],
    "weight": 1
  },
  {
    "shorthand": "Terminus",
    "geoguessrName": "Terminus",
    "mapId": "64919f3c95165ff26469091a",
    "defaultMode": "",
    "aliases": [
      "terminus"
    ],
    "weight": 1
  },
  {
    "shorthand": "inter",
    "geoguessrName": "Intersectionguessr",
    "mapId": "61325442eadbec00018b6385",
    "defaultMode": "",
    "aliases": [
      "intersection",
      "intersectionguessr"
    ],
    "weight": 3
  },
  {
    "shorthand": "pro",
    "geoguessrName": "A Pro World",
    "mapId": "6620b311f64a7b842b2ca83a",
    "defaultMode": "",
    "aliases": [
      "pro",
      "pro world"
    ],
    "weight": 3
  },
  {
    "shorthand": "z8",
    "geoguessrName": "A zi8gzag world",
    "mapId": "672efde5c22a8c3d28dc5554",
    "defaultMode": "",
    "aliases": [
      "zi8gzag",
      "zigzag"
    ],
    "weight": 1
  },
  {
    "shorthand": "ai pop",
    "geoguessrName": "AI Populated World",
    "mapId": "61f1cafb52502d0001a9a5b6",
    "defaultMode": "",
    "aliases": [
      "populated",
      "ai populated"
    ],
    "weight": 1
  },
  {
    "shorthand": "ARPZW",
    "geoguessrName": "A Random Pan & Zoom World",
    "mapId": "650236876f4b3e608b9549c2",
    "defaultMode": "nmpz",
    "aliases": [
      "pan zoom",
      "pan and zoom",
      "rpz"
    ],
    "weight": 1
  },
  {
    "shorthand": "geod",
    "geoguessrName": "GeoDetective World 🌎",
    "mapId": "61c1d9be6f87f70001eb6055",
    "defaultMode": "",
    "aliases": [
      "geodetective",
      "detective"
    ],
    "weight": 1
  },
  {
    "shorthand": "UR",
    "geoguessrName": "Urban Roulette",
    "mapId": "674453762e55e7ece12b3300",
    "defaultMode": "",
    "aliases": [
      "roulette",
      "urban roulette"
    ],
    "weight": 1
  },
  {
    "shorthand": "comp",
    "geoguessrName": "A Competitive World",
    "mapId": "668ea3252973190af74233b5",
    "defaultMode": "",
    "aliases": [
      "comp",
      "comp world"
    ],
    "weight": 10
  },
  {
    "shorthand": "Supersonic",
    "geoguessrName": "Supersonic",
    "mapId": "67101e71077612dd6ac8de79",
    "defaultMode": "",
    "aliases": [
      "supersonic"
    ],
    "weight": 3
  },
  {
    "shorthand": "SIGNS",
    "geoguessrName": "Signs",
    "mapId": "64a3e94dca7a53bf2d0fcf06",
    "defaultMode": "",
    "aliases": [
      "signs"
    ],
    "weight": 1
  },
  {
    "shorthand": "AEW",
    "geoguessrName": "An Extraordinary World",
    "mapId": "5cd30a0d17e6fc441ceda867",
    "defaultMode": "",
    "aliases": [
      "extraordinary",
      "extraordinary world"
    ],
    "weight": 1
  },
  {
    "shorthand": "AER",
    "geoguessrName": "An Extraordinary Road",
    "mapId": "6650bf3f10696353ac358f9b",
    "defaultMode": "",
    "aliases": [
      "extraordinary road"
    ],
    "weight": 1
  },
  {
    "shorthand": "informed",
    "geoguessrName": "An Informed World",
    "mapId": "676340ae2f718dbabdf30331",
    "defaultMode": "",
    "aliases": [
      "informed",
      "informed world"
    ],
    "weight": 3
  },
  {
    "shorthand": "50/50",
    "geoguessrName": "A 50/50 World (NMPZ)",
    "mapId": "664518443e3ebb19007e34ea",
    "defaultMode": "nmpz",
    "aliases": [
      "50 50",
      "5050",
      "fifty fifty"
    ],
    "weight": 1
  },
  {
    "shorthand": "2069",
    "geoguessrName": "GeoGuessr in 2069",
    "mapId": "643b19d4490671c1730be963",
    "defaultMode": "",
    "aliases": [
      "2069",
      "geoguessr in 2069"
    ],
    "weight": 1
  },
  {
    "shorthand": "ER",
    "geoguessrName": "Extreme Regionguessing",
    "mapId": "63cfd5ba9512ebc734807d3d",
    "defaultMode": "",
    "aliases": [
      "extreme region",
      "extreme regionguessing"
    ],
    "weight": 1
  },
  {
    "shorthand": "LER",
    "geoguessrName": "Less Extreme Regionguessing",
    "mapId": "658a3ef12255cca9e7f39c06",
    "defaultMode": "",
    "aliases": [
      "less extreme",
      "less extreme regionguessing"
    ],
    "weight": 1
  },
  {
    "shorthand": "GS",
    "geoguessrName": "Geoguessr Saturday",
    "mapId": "661ecb894e20c3a560ef26eb",
    "defaultMode": "",
    "aliases": [
      "saturday",
      "geoguessr saturday"
    ],
    "weight": 3
  },
  {
    "shorthand": "GT",
    "geoguessrName": "GeoTime",
    "mapId": "63c23ec9563ddfcf1b8cd67e",
    "defaultMode": "",
    "aliases": [
      "geotime"
    ],
    "weight": 3
  },
  {
    "shorthand": "AEIW",
    "geoguessrName": "An Extra Informed World",
    "mapId": "6782d7f16a0a261e8f6dad60",
    "defaultMode": "",
    "aliases": [
      "extra informed",
      "extra informed world"
    ],
    "weight": 3
  },
  {
    "shorthand": "YB",
    "geoguessrName": "Yellow Belly",
    "mapId": "681ab5c4e47c07651a02582b",
    "defaultMode": "",
    "aliases": [
      "yellow belly",
      "yellow"
    ],
    "weight": 3
  },
  {
    "shorthand": "AMW",
    "geoguessrName": "A Moving World",
    "mapId": "696fe47c5b07bed052077a95",
    "defaultMode": "move",
    "aliases": [
      "amw",
      "moving world"
    ],
    "weight": 10
  },
  {
    "shorthand": "AMMW",
    "geoguessrName": "A Modified Moving World",
    "mapId": "698ef135b77fb917bcdf8425",
    "defaultMode": "move",
    "aliases": [
      "ammw",
      "modified moving",
      "modified moving world"
    ],
    "weight": 3
  },
  {
    "shorthand": "anti",
    "geoguessrName": "Antibiotic",
    "mapId": "68bea2cfd3027b2016ce4f74",
    "defaultMode": "",
    "aliases": [
      "antibiotic"
    ],
    "weight": 3
  },
  {
    "shorthand": "indoor",
    "geoguessrName": "An Indoor World",
    "mapId": "67756e6c8d7eb43c58faeebe",
    "defaultMode": "",
    "aliases": [
      "indoor",
      "indoor world"
    ],
    "weight": 1
  }
];
  const COUNTRIES = [
  {
    "name": "Albania",
    "slug": "albania"
  },
  {
    "name": "American Samoa",
    "slug": "american-samoa"
  },
  {
    "name": "Andorra",
    "slug": "andorra"
  },
  {
    "name": "Argentina",
    "slug": "argentina"
  },
  {
    "name": "Australia",
    "slug": "australia"
  },
  {
    "name": "Austria",
    "slug": "austria"
  },
  {
    "name": "Bangladesh",
    "slug": "bangladesh"
  },
  {
    "name": "Belgium",
    "slug": "belgium"
  },
  {
    "name": "Bermuda",
    "slug": "bermuda"
  },
  {
    "name": "Bhutan",
    "slug": "bhutan"
  },
  {
    "name": "Bolivia",
    "slug": "bolivia"
  },
  {
    "name": "Bosnia and Herzegovina",
    "slug": "bosnia-and-herzegovina"
  },
  {
    "name": "Botswana",
    "slug": "botswana"
  },
  {
    "name": "Brazil",
    "slug": "brazil"
  },
  {
    "name": "Bulgaria",
    "slug": "bulgaria"
  },
  {
    "name": "Cambodia",
    "slug": "cambodia"
  },
  {
    "name": "Canada",
    "slug": "canada"
  },
  {
    "name": "Chile",
    "slug": "chile"
  },
  {
    "name": "Christmas Island",
    "slug": "christmas-island"
  },
  {
    "name": "Colombia",
    "slug": "colombia"
  },
  {
    "name": "Costa Rica",
    "slug": "costa-rica"
  },
  {
    "name": "Croatia",
    "slug": "croatia"
  },
  {
    "name": "Curacao",
    "slug": "curacao"
  },
  {
    "name": "Cyprus",
    "slug": "cyprus"
  },
  {
    "name": "Czech Republic",
    "slug": "czech-republic"
  },
  {
    "name": "Denmark",
    "slug": "denmark"
  },
  {
    "name": "Dominican Republic",
    "slug": "dominican-republic"
  },
  {
    "name": "Ecuador",
    "slug": "ecuador"
  },
  {
    "name": "Estonia",
    "slug": "estonia"
  },
  {
    "name": "Eswatini",
    "slug": "eswatini"
  },
  {
    "name": "Faroe Islands",
    "slug": "faroe-islands"
  },
  {
    "name": "Finland",
    "slug": "finland"
  },
  {
    "name": "France",
    "slug": "france"
  },
  {
    "name": "Georgia",
    "slug": "georgia"
  },
  {
    "name": "Germany",
    "slug": "germany"
  },
  {
    "name": "Ghana",
    "slug": "ghana"
  },
  {
    "name": "Gibraltar",
    "slug": "gibraltar"
  },
  {
    "name": "Greece",
    "slug": "greece"
  },
  {
    "name": "Greenland",
    "slug": "greenland"
  },
  {
    "name": "Guam",
    "slug": "guam"
  },
  {
    "name": "Guatemala",
    "slug": "guatemala"
  },
  {
    "name": "Hong Kong",
    "slug": "hongkong"
  },
  {
    "name": "Hungary",
    "slug": "hungary"
  },
  {
    "name": "Iceland",
    "slug": "iceland"
  },
  {
    "name": "India",
    "slug": "india"
  },
  {
    "name": "Indonesia",
    "slug": "indonesia"
  },
  {
    "name": "Ireland",
    "slug": "ireland"
  },
  {
    "name": "Isle of Man",
    "slug": "isle-of-man"
  },
  {
    "name": "Israel",
    "slug": "israel"
  },
  {
    "name": "Italy",
    "slug": "italy"
  },
  {
    "name": "Japan",
    "slug": "japan"
  },
  {
    "name": "Jersey",
    "slug": "jersey"
  },
  {
    "name": "Jordan",
    "slug": "jordan"
  },
  {
    "name": "Kazakhstan",
    "slug": "kazakhstan"
  },
  {
    "name": "Kenya",
    "slug": "kenya"
  },
  {
    "name": "Kosovo",
    "slug": "kosovo"
  },
  {
    "name": "Kyrgyzstan",
    "slug": "kyrgyzstan"
  },
  {
    "name": "Laos",
    "slug": "laos"
  },
  {
    "name": "Latvia",
    "slug": "latvia"
  },
  {
    "name": "Lebanon",
    "slug": "lebanon"
  },
  {
    "name": "Lesotho",
    "slug": "lesotho"
  },
  {
    "name": "Liechtenstein",
    "slug": "liechtenstein"
  },
  {
    "name": "Lithuania",
    "slug": "lithuania"
  },
  {
    "name": "Luxembourg",
    "slug": "luxembourg"
  },
  {
    "name": "Macao",
    "slug": "macao"
  },
  {
    "name": "Madagascar",
    "slug": "madagascar"
  },
  {
    "name": "Malaysia",
    "slug": "malaysia"
  },
  {
    "name": "Malta",
    "slug": "malta"
  },
  {
    "name": "Mexico",
    "slug": "mexico"
  },
  {
    "name": "Monaco",
    "slug": "monaco"
  },
  {
    "name": "Mongolia",
    "slug": "mongolia"
  },
  {
    "name": "Montenegro",
    "slug": "montenegro"
  },
  {
    "name": "Namibia",
    "slug": "namibia"
  },
  {
    "name": "Nepal",
    "slug": "nepal"
  },
  {
    "name": "Netherlands",
    "slug": "netherlands"
  },
  {
    "name": "New Zealand",
    "slug": "new-zealand"
  },
  {
    "name": "Nigeria",
    "slug": "nigeria"
  },
  {
    "name": "North Macedonia",
    "slug": "north-macedonia"
  },
  {
    "name": "Northern Mariana Islands",
    "slug": "northern-mariana-islands"
  },
  {
    "name": "Norway",
    "slug": "norway"
  },
  {
    "name": "Oman",
    "slug": "oman"
  },
  {
    "name": "Panama",
    "slug": "panama"
  },
  {
    "name": "Paraguay",
    "slug": "paraguay"
  },
  {
    "name": "Peru",
    "slug": "peru"
  },
  {
    "name": "Philippines",
    "slug": "philippines"
  },
  {
    "name": "Poland",
    "slug": "poland"
  },
  {
    "name": "Portugal",
    "slug": "portugal"
  },
  {
    "name": "Puerto Rico",
    "slug": "puerto-rico"
  },
  {
    "name": "Qatar",
    "slug": "qatar"
  },
  {
    "name": "Romania",
    "slug": "romania"
  },
  {
    "name": "Russia",
    "slug": "russia"
  },
  {
    "name": "Rwanda",
    "slug": "rwanda"
  },
  {
    "name": "San Marino",
    "slug": "san-marino"
  },
  {
    "name": "São Tomé and Príncipe",
    "slug": "sao-tome-and-principe"
  },
  {
    "name": "Senegal",
    "slug": "senegal"
  },
  {
    "name": "Serbia",
    "slug": "serbia"
  },
  {
    "name": "Singapore",
    "slug": "singapore"
  },
  {
    "name": "Slovakia",
    "slug": "slovakia"
  },
  {
    "name": "Slovenia",
    "slug": "slovenia"
  },
  {
    "name": "South Africa",
    "slug": "south-africa"
  },
  {
    "name": "South Korea",
    "slug": "south-korea"
  },
  {
    "name": "Spain",
    "slug": "spain"
  },
  {
    "name": "Sri Lanka",
    "slug": "sri-lanka"
  },
  {
    "name": "Sweden",
    "slug": "sweden"
  },
  {
    "name": "Switzerland",
    "slug": "switzerland"
  },
  {
    "name": "Taiwan",
    "slug": "taiwan"
  },
  {
    "name": "Thailand",
    "slug": "thailand"
  },
  {
    "name": "Tunisia",
    "slug": "tunisia"
  },
  {
    "name": "Türkiye",
    "slug": "turkey"
  },
  {
    "name": "Uganda",
    "slug": "uganda"
  },
  {
    "name": "Ukraine",
    "slug": "ukraine"
  },
  {
    "name": "United Arab Emirates",
    "slug": "uae"
  },
  {
    "name": "United Kingdom",
    "slug": "uk"
  },
  {
    "name": "United States",
    "slug": "usa"
  },
  {
    "name": "United States Virgin Islands",
    "slug": "us-virgin-islands"
  },
  {
    "name": "Uruguay",
    "slug": "uruguay"
  },
  {
    "name": "Vietnam",
    "slug": "vietnam"
  }
];
  const COUNTRY_COUNT = 117;
  const CONFIG_FINGERPRINT = "f5ded96e5a4b";
  const CONFIG_MAP_COUNT = 47;

  const MODE_ALIASES = {
    move: ['move', 'moving', 'mv'],
    nm: ['nm', 'no move', 'nomove', 'no moving'],
    nmpz: ['nmpz', 'no move no pan no zoom', 'no move no pan', 'no pan no zoom'],
    blink: ['blink', 'blink mode'],
    movebarr: ['movebarr'],
    nmbarr: ['nmbarr'],
    nmpzbarr: ['nmpzbarr']
  };

  const MODE_LABELS = {
    move: 'Move',
    nm: 'NM',
    nmpz: 'NMPZ',
    blink: 'Blink (0.1s)',
    movebarr: 'MOVEbarr',
    nmbarr: 'NMbarr',
    nmpzbarr: 'NMPZbarr'
  };

  const MODE_FLAGS = {
    move: { forbidMoving: false, forbidZooming: false, forbidRotating: false },
    nm: { forbidMoving: true, forbidZooming: false, forbidRotating: false },
    nmpz: { forbidMoving: true, forbidZooming: true, forbidRotating: true },
    blink: { forbidMoving: true, forbidZooming: true, forbidRotating: true },
    movebarr: { forbidMoving: false, forbidZooming: false, forbidRotating: false },
    nmbarr: { forbidMoving: true, forbidZooming: false, forbidRotating: false },
    nmpzbarr: { forbidMoving: true, forbidZooming: true, forbidRotating: true }
  };

  const FORCED_MODES = new Set(['movebarr', 'nmbarr', 'nmpzbarr']);

  function isForcedMode(mode) {
    return FORCED_MODES.has(String(mode || '').toLowerCase());
  }

  const ACTIVE_PARTY_URL = '/api/v4/parties/v2/active';
  const GAME_SETTINGS_URL = '/api/v4/parties/v2/game-settings';
  const SEARCH_URL = '/api/v3/search/map';
  const SEARCH_V4_URL = '/api/v4/map-search';

  const KEYS = {
    command: 'ggWheelCommand',
    results: 'ggWheelResults',
    heartbeat: 'ggWheelHeartbeat',
    applied: 'ggWheelApplied',
    mapCache: 'ggWheelMapCache',
    mapResult: 'ggWheelMapResult',
    modeResult: 'ggWheelModeResult',
    lastRandom: 'ggWheelLastRandom',
    copyData: 'ggWheelCopyData',
    announceEnabled: 'ggWheelAnnounceOnStart',
    announceDebug: 'ggWheelAnnounceDebug',
    partyState: 'ggWheelPartyState',
    selfId: 'ggWheelSelfId',
    announcePending: 'ggWheelAnnouncePending',
    announced: 'ggWheelAnnounced',
    lastApplied: 'ggWheelLastApplied'
  };

  let mapCache = readObjectValue(KEYS.mapCache, {});
  let currentCommandId = null;
  let lastResultId = null;
  let lastDetected = '';
  let heartbeatTimer = null;
  let manualEdit = false;
  let processedWinners = new Set();
  let winnersInitialized = false;
  let copyInProgress = false;
  let pendingDetected = [];
  let detectedBatchTimer = null;
  let applyQueue = Promise.resolve();
  const processedWinnerElements = new WeakMap();

  function getValue(key, fallback) {
    try {
      return typeof GM_getValue === 'function' ? GM_getValue(key, fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function setValue(key, value) {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(key, value);
    } catch {
      return;
    }
  }

  function readObjectValue(key, fallback) {
    const value = getValue(key, fallback);
    return value && typeof value === 'object' ? value : fallback;
  }

  function saveMapCache() {
    setValue(KEYS.mapCache, mapCache);
  }

  function readResults() {
    return readObjectValue(KEYS.results, {});
  }

  function pruneResults(results) {
    const cutoff = Date.now() - 120000;
    for (const [id, value] of Object.entries(results)) {
      if (!value || Number(value.createdAt || 0) < cutoff) delete results[id];
    }
    return results;
  }

  function writeResult(result) {
    const results = readResults();
    results[result.id] = result;
    setValue(KEYS.results, pruneResults(results));
  }

  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function normalizeWords(value) {
    const text = normalize(value);
    return text ? text.split(' ') : [];
  }

  function cleanText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function modeLabel(mode) {
    return MODE_LABELS[mode] || null;
  }

  function modeSuffixCandidates() {
    const list = [];
    for (const [mode, aliases] of Object.entries(MODE_ALIASES)) {
      for (const alias of aliases) {
        const words = normalizeWords(alias);
        if (words.length === 0) continue;
        list.push({ mode, alias, words, length: words.length });
      }
    }
    return list.sort((a, b) => b.length - a.length || b.alias.length - a.alias.length);
  }

  const SUFFIX_CANDIDATES = modeSuffixCandidates();

  function parseCommand(raw) {
    const normalized = normalize(raw);
    if (!normalized) {
      return { mapQuery: null, mode: null, normalized, error: 'The message is empty.' };
    }

    const tokens = normalized.split(' ');

    for (const candidate of SUFFIX_CANDIDATES) {
      if (tokens.length < candidate.length) continue;
      const suffix = tokens.slice(tokens.length - candidate.length).join(' ');
      if (suffix !== candidate.words.join(' ')) continue;

      const remaining = tokens.slice(0, tokens.length - candidate.length);
      const mapQuery = remaining.length > 0 ? remaining.join(' ') : null;
      return { mapQuery, mode: candidate.mode, normalized };
    }

    return { mapQuery: normalized, mode: null, normalized };
  }

  function buildMapIndex(maps) {
    const exact = new Map();
    const candidates = [];
    const conflicts = [];

    function add(map, text, priority, source) {
      const norm = normalize(text);
      if (!norm) return;

      candidates.push({ map, text, norm, priority, source });

      const existing = exact.get(norm);
      if (!existing) {
        exact.set(norm, { map, priority, text, source });
        return;
      }

      const sameTarget =
        existing.map.shorthand === map.shorthand ||
        (existing.map.mapId && existing.map.mapId === map.mapId) ||
        (existing.map.geoguessrName && existing.map.geoguessrName === map.geoguessrName);

      if (!sameTarget) {
        conflicts.push({
          alias: norm,
          kept: existing.map.shorthand,
          ignored: map.shorthand,
          source
        });
      }

      if (priority > existing.priority) {
        exact.set(norm, { map, priority, text, source });
      }
    }

    for (const map of maps) {
      add(map, map.shorthand, 4, 'shorthand');
      if (map.geoguessrName) add(map, map.geoguessrName, 3, 'geoguessrName');
      for (const alias of map.aliases || []) add(map, alias, 5, 'alias');
    }

    return { exact, candidates, conflicts };
  }

  function scoreCandidate(candidate, query) {
    const text = candidate.norm;
    if (!text || !query) return 0;
    if (text === query) return 1000;

    if (text.startsWith(`${query} `)) {
      return 900 - Math.min(50, text.length - query.length);
    }
    if (text.startsWith(query)) {
      return 880 - Math.min(50, text.length - query.length);
    }

    const words = text.split(' ');
    if (words.includes(query)) return 800;
    if (words.some((word) => word.startsWith(query))) {
      return 700 - Math.min(50, query.length);
    }
    if (text.includes(query)) return 600 - Math.min(50, query.length);

    return 0;
  }

  function resolveMap(query, index) {
    const q = normalize(query);
    if (!q) return { map: null, reason: 'empty' };

    const exact = index.exact.get(q);
    if (exact) return { map: exact.map, exact: true };

    const bestByMap = new Map();

    for (const candidate of index.candidates) {
      const score = scoreCandidate(candidate, q);
      if (score <= 0) continue;

      const current = bestByMap.get(candidate.map.shorthand);
      if (
        !current ||
        score > current.score ||
        (score === current.score && candidate.priority > current.priority)
      ) {
        bestByMap.set(candidate.map.shorthand, {
          map: candidate.map,
          score,
          priority: candidate.priority
        });
      }
    }

    const ranked = [...bestByMap.values()].sort(
      (a, b) =>
        b.score - a.score ||
        b.priority - a.priority ||
        (b.map.weight || 0) - (a.map.weight || 0) ||
        a.map.shorthand.localeCompare(b.map.shorthand)
    );

    if (ranked.length === 0) {
      return { map: null, reason: 'not-found', candidates: [] };
    }

    const top = ranked[0];
    const second = ranked[1];

    if (second && top.score - second.score < 50) {
      return {
        map: null,
        reason: 'ambiguous',
        candidates: ranked.slice(0, 5).map((entry) => entry.map)
      };
    }

    return { map: top.map };
  }

  function weightedRandomMap(maps, random = Math.random) {
    const pool = maps.filter((map) => Number(map.weight) > 0);
    if (pool.length === 0) return null;
    const total = pool.reduce((sum, map) => sum + Number(map.weight), 0);
    let roll = random() * total;
    for (const map of pool) {
      roll -= Number(map.weight);
      if (roll < 0) return map;
    }
    return pool[pool.length - 1];
  }

  function pickSearchResult(query, results) {
    const q = normalize(query);
    const list = (Array.isArray(results) ? results : [])
      .filter((item) => item && item.id && item.name)
      .slice()
      .sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0));

    if (list.length === 0) return { result: null, candidates: [] };

    const exact = list.find((item) => normalize(item.name) === q);
    if (exact) return { result: exact, exact: true };

    const starts = list.find((item) => normalize(item.name).startsWith(q));
    if (starts) return { result: starts };

    const includes = list.find((item) => normalize(item.name).includes(q));
    if (includes) return { result: includes };

    if (list.length === 1) return { result: list[0] };

    return { result: null, candidates: list.slice(0, 5) };
  }

  async function apiFetch(path, options = {}) {
    const response = await fetch(path, {
      credentials: 'include',
      cache: 'no-store',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      }
    });
    return response;
  }

  async function getActiveParty() {
    const response = await apiFetch(ACTIVE_PARTY_URL);
    if (response.status === 204) return null;
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Could not read the party (${response.status}). ${text.slice(0, 160)}`);
    }
    return response.json();
  }

  async function searchMaps(query) {
    const encoded = encodeURIComponent(query);
    const response = await apiFetch(`${SEARCH_URL}?q=${encoded}&page=0&count=20`);

    if (response.status === 401) {
      throw new Error('GeoGuessr says you are not logged in. Log in and try again.');
    }

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.items)) return data.items;
    }

    const fallback = await apiFetch(SEARCH_V4_URL, {
      method: 'POST',
      body: JSON.stringify({ page: 1, pageSize: 20, query })
    });

    if (!fallback.ok) {
      throw new Error(`Map search failed (${fallback.status}).`);
    }

    const data = await fallback.json();
    return Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  }

  async function resolveMapId(map) {
    if (map.mapId) return { id: map.mapId, name: map.name };

    if (mapCache[map.key]) return { id: mapCache[map.key], name: map.name };

    const query = map.name || map.shorthand;
    const results = await searchMaps(query);
    const picked = pickSearchResult(query, results);

    if (!picked.result) {
      const names = (picked.candidates || []).map((item) => item.name).join(', ');
      throw new Error(
        `Could not find "${query}" on GeoGuessr.${names ? ` Closest results: ${names}` : ''}`
      );
    }

    mapCache[map.key] = picked.result.id;
    saveMapCache();
    return { id: picked.result.id, name: picked.result.name };
  }

  const MAP_INDEX = buildMapIndex(MAPS);

  function describeCommand(text, options = {}) {
    const parsed = parseCommand(text);
    if (parsed.error) return { error: parsed.error };

    const wheelMode = parsed.mode ? modeLabel(parsed.mode) : null;
    const isBlink = parsed.mode === 'blink';
    const isForced = isForcedMode(parsed.mode);

    if (options.randomCountry && parsed.mapQuery) {
      const country = COUNTRIES.find(
        (entry) => normalize(entry.name) === normalize(parsed.mapQuery)
      );
      if (country) {
        let finalMode = wheelMode || 'unchanged';
        let reason = 'Random country selected from GeoGuessr Explorer';

        if (isBlink) {
          finalMode = 'Blink (0.1s + NMPZ)';
          reason = 'Random Explorer country + Blink 0.1s + NMPZ';
        } else if (wheelMode) {
          reason = isForced
            ? `Random Explorer country; forced ${wheelMode}`
            : `Random Explorer country; ${wheelMode} mode`;
        }

        return {
          map: country.name,
          full: country.name,
          defaultMode: null,
          wheelMode,
          finalMode,
          reason,
          aliases: [],
          listed: true,
          randomCountry: true
        };
      }
    }

    if (!parsed.mapQuery) {
      return {
        map: null,
        full: null,
        defaultMode: null,
        wheelMode,
        finalMode: isBlink ? 'Blink (0.1s + NMPZ)' : wheelMode || 'unchanged',
        reason: isBlink
          ? 'Blink mode: 0.1s for both players + NMPZ'
          : wheelMode
            ? 'Mode-only command'
            : 'Nothing to apply',
        aliases: []
      };
    }

    if (['random', 'random map', 'spin'].includes(normalize(parsed.mapQuery))) {
      return {
        map: 'random',
        full: 'Weighted random map',
        defaultMode: null,
        wheelMode,
        finalMode: isBlink ? 'Blink (0.1s + NMPZ)' : wheelMode || 'map default or unchanged',
        reason: isBlink
          ? 'Weighted random map + Blink 0.1s + NMPZ'
          : 'Weighted random map from the dashboard',
        aliases: []
      };
    }

    const resolved = resolveMap(parsed.mapQuery, MAP_INDEX);
    if (!resolved.map) {
      return {
        map: parsed.mapQuery,
        full: null,
        defaultMode: null,
        wheelMode,
        finalMode: isBlink ? 'Blink (0.1s + NMPZ)' : wheelMode || 'unchanged',
        reason: isBlink
          ? 'Not in the dashboard; search + Blink 0.1s + NMPZ'
          : 'Not in the dashboard; the GeoGuessr tab will search it',
        aliases: [],
        listed: false
      };
    }

    const map = resolved.map;
    const defaultMode = map.defaultMode ? modeLabel(map.defaultMode) : null;
    let finalMode = 'unchanged';
    let reason = 'No mode given; keep the current mode';

    if (defaultMode) {
      if (isForced) {
        finalMode = wheelMode;
        reason = `Forced ${wheelMode} overrides locked map default ${defaultMode}`;
      } else {
        finalMode = defaultMode;
        reason = wheelMode
          ? `Map default ${defaultMode} is locked; wheel ${wheelMode} ignored`
          : `Map default ${defaultMode} applied`;
      }
    } else if (isBlink) {
      finalMode = 'Blink (0.1s + NMPZ)';
      reason = 'Blink sets 0.1s for both players + NMPZ';
    } else if (wheelMode) {
      finalMode = wheelMode;
      reason = isForced ? `Forced ${wheelMode} from the wheel` : `Explicit ${wheelMode} from the wheel`;
    }

    return {
      map: map.shorthand,
      full: map.geoguessrName,
      defaultMode,
      wheelMode,
      finalMode,
      reason,
      aliases: map.aliases || [],
      listed: true
    };
  }

  async function applyCommandText(text, options = {}) {
    const parsed = parseCommand(text);
    if (parsed.error) throw new Error(parsed.error);

    let map = null;
    let mode = parsed.mode;

    if (parsed.mapQuery) {
      if (options.mapId) {
        map = {
          key: `@country:${options.mapId}`,
          shorthand: options.mapName || parsed.mapQuery,
          name: options.mapName || parsed.mapQuery,
          mapId: options.mapId
        };
      } else {
        const isRandom = ['random', 'random map', 'spin'].includes(parsed.mapQuery);
        let found = null;

        if (isRandom) {
          found = weightedRandomMap(MAPS);
          if (!found) throw new Error('No maps are available for the random command.');
        } else {
          const resolved = resolveMap(parsed.mapQuery, MAP_INDEX);
          if (resolved.reason === 'ambiguous') {
            const names = (resolved.candidates || []).map((entry) => entry.shorthand).join(', ');
            throw new Error(`"${parsed.mapQuery}" is ambiguous. Try one of: ${names}`);
          }
          if (resolved.map) {
            found = resolved.map;
          } else {
            const key = `@search:${normalize(parsed.mapQuery)}`;
            map = {
              key,
              shorthand: parsed.mapQuery,
              name: parsed.mapQuery,
              mapId: mapCache[key] || ''
            };
          }
        }

        if (found) {
          map = {
            key: found.shorthand,
            shorthand: found.shorthand,
            name: found.geoguessrName || found.shorthand,
            mapId: found.mapId || mapCache[found.shorthand] || '',
            defaultMode: found.defaultMode || ''
          };
          if (found.defaultMode && !isForcedMode(mode)) mode = found.defaultMode;
        }
      }
    }

    if (map && map.defaultMode && !isForcedMode(mode)) mode = map.defaultMode;

    if (!map && !mode) {
      throw new Error(`Could not understand "${text}".`);
    }

    if (!location.pathname.startsWith('/party/lobby')) {
      throw new Error('Open the GeoGuessr party lobby first.');
    }

    const party = await getActiveParty();
    if (!party) {
      throw new Error('No active party found. Join or create a party first.');
    }

    const settings = party.gameSettings;
    if (!settings || typeof settings !== 'object') {
      throw new Error('Could not read the current party game settings.');
    }

    const next = { ...settings };
    let appliedMapId = null;
    let appliedMapName = map ? map.name : null;

    if (map) {
      const resolved = await resolveMapId(map);
      appliedMapId = resolved.id;
      appliedMapName = resolved.name || map.name;
      next.mapSlug = appliedMapId;
    }

    if (mode && MODE_FLAGS[mode]) {
      Object.assign(next, MODE_FLAGS[mode]);
    }

    if (mode === 'blink') {
      next.blinkMode = true;
      next.blinkTimeTeamOne = 100;
      next.blinkTimeTeamTwo = 100;
    } else if (mode) {
      next.blinkMode = false;
    }

    const response = await apiFetch(GAME_SETTINGS_URL, {
      method: 'PUT',
      body: JSON.stringify(next)
    });

    if (!response.ok) {
      const responseText = await response.text().catch(() => '');
      let message = `GeoGuessr rejected the change (${response.status}).`;
      if (response.status === 403) {
        message = 'You are not the party host, so you cannot change the map.';
      }
      if (responseText) message += ` ${responseText.slice(0, 220)}`;
      throw new Error(message);
    }

    const announcedMapId = appliedMapId || next.mapSlug || '';
    const announcedMapName =
      appliedMapName || resolvePartyMapName(announcedMapId, null) || null;
    setValue(KEYS.lastApplied, {
      partyId: party.partyId || '',
      mapId: announcedMapId,
      mapName: announcedMapName,
      modeLabel: mode ? modeLabel(mode) : null,
      settings: next,
      at: Date.now()
    });
    applyPartySnapshot({
      partyId: party.partyId,
      owner: party.owner,
      gameSettings: next,
      partySettings: party.partySettings
    });

    const parts = [];
    parts.push(map ? `Map: ${appliedMapName}` : 'Map: unchanged');
    parts.push(mode ? `Mode: ${modeLabel(mode)}` : 'Mode: unchanged');

    return {
      ok: true,
      message: `${parts.join(' | ')}.`,
      mapName: appliedMapName,
      mapId: appliedMapId,
      modeLabel: mode ? modeLabel(mode) : null
    };
  }

  function handleWheelCommand(command) {
    if (!command || typeof command.text !== 'string' || !command.id) return;
    if (getValue(KEYS.applied, '') === command.id) return;

    setValue(KEYS.applied, command.id);
    applyQueue = applyQueue
      .then(() => processWheelCommand(command))
      .catch(() => {});
    return applyQueue;
  }

  async function processWheelCommand(command) {
    const age = Date.now() - Number(command.createdAt || 0);
    if (!Number.isFinite(age) || age > 120000) {
      writeResult({
        id: command.id,
        ok: false,
        message: 'This wheel command expired. Spin again.',
        createdAt: Date.now()
      });
      return;
    }

    let result;
    try {
      result = await applyCommandText(command.text, {
        mapId: command.mapId || '',
        mapName: command.mapName || ''
      });
    } catch (error) {
      result = { ok: false, message: error.message };
    }

    writeResult({
      id: command.id,
      ok: Boolean(result.ok),
      message: result.message,
      mapName: result.mapName || null,
      modeLabel: result.modeLabel || null,
      createdAt: Date.now()
    });

    showGeoStatus(result);
  }

  function startHeartbeat() {
    if (heartbeatTimer) return;
    const beat = () => setValue(KEYS.heartbeat, Date.now());
    beat();
    heartbeatTimer = setInterval(beat, 5000);
  }

  function buildGeoBadge() {
    if (document.getElementById('ggw-geo-root')) return;

    const root = document.createElement('div');
    root.id = 'ggw-geo-root';
    root.innerHTML = `
      <span id="ggw-geo-dot" class="ggw-dot"></span>
      <span id="ggw-geo-text">Wheel Autopick ready</span>
      <button id="ggw-announce-toggle" type="button">Chat: on</button>
      <button id="ggw-debug-toggle" type="button">Log: on</button>
    `;
    document.body.appendChild(root);
    document.getElementById('ggw-announce-toggle').addEventListener('click', () => {
      setAnnounceEnabled(!announceEnabled());
    });
    document.getElementById('ggw-debug-toggle').addEventListener('click', () => {
      setAnnounceDebugEnabled(!announceDebugEnabled());
    });
    updateAnnounceToggle();
    updateDebugToggle();
  }

  function showGeoStatus(result) {
    const text = document.getElementById('ggw-geo-text');
    const dot = document.getElementById('ggw-geo-dot');
    if (!text || !dot) return;
    text.textContent = result.ok
      ? `Applied: ${result.mapName || 'party updated'}`
      : `Failed: ${result.message}`;
    dot.className = `ggw-dot ${result.ok ? 'ggw-ok' : 'ggw-bad'}`;
  }

  // ---- Party chat announcer ------------------------------------------------
  const ANNOUNCE_SHARED_PREFIX = 'gg-party-announce:';
  const ANNOUNCE_TTL = 120000;
  const ANNOUNCE_DEDUPE_TTL = 15 * 60 * 1000;

  let announceSelfId = getValue(KEYS.selfId, '') || '';
  let announceParty = readObjectValue(KEYS.partyState, null);
  let announceChatToken = '';
  let announcePartyTopic = '';
  let announcePartySocket = null;
  let announceSendInFlight = false;
  let announceContextPromise = null;
  const announceChatTokens = new Map();

  function announceEnabled() {
    return getValue(KEYS.announceEnabled, true) !== false;
  }

  function announceDebugEnabled() {
    return getValue(KEYS.announceDebug, true) !== false;
  }

  function setAnnounceDebugEnabled(value) {
    setValue(KEYS.announceDebug, Boolean(value));
    updateDebugToggle();
  }

  function announceDebugState() {
    return {
      partyId: announceParty?.partyId || '',
      selfId: announceSelfId || '',
      ownerId: announceParty?.ownerId || '',
      host: isHostForParty(),
      enabled: announceEnabled()
    };
  }

  function postAnnounceDebug(payload) {
    if (!announceDebugEnabled()) return;

    const body = { ...payload, source: 'wheel', at: Date.now() };
    try {
      console.info('[GG Wheel] announce', body);
    } catch {
      /* ignore */
    }

    if (typeof GM_xmlhttpRequest !== 'function') return;

    try {
      GM_xmlhttpRequest({
        method: 'POST',
        url: 'http://127.0.0.1:8787/announce-debug',
        headers: {
          'Content-Type': 'application/json',
          'X-Announce-Source': 'gg-autopick'
        },
        data: JSON.stringify(body),
        timeout: 4000,
        onload: () => {},
        onerror: () => {},
        ontimeout: () => {}
      });
    } catch {
      /* diagnostics must never break the announcement */
    }
  }

  function setAnnounceEnabled(value) {
    setValue(KEYS.announceEnabled, Boolean(value));
    updateAnnounceToggle();
  }

  function updateAnnounceToggle() {
    const button = document.getElementById('ggw-announce-toggle');
    if (!button) return;
    const enabled = announceEnabled();
    button.textContent = enabled ? 'Chat: on' : 'Chat: off';
    button.title = enabled
      ? 'Map and mode are announced in GeoGuessr chat when a game starts'
      : 'Chat announcement is off';
  }

  function updateDebugToggle() {
    const button = document.getElementById('ggw-debug-toggle');
    if (!button) return;
    const enabled = announceDebugEnabled();
    button.textContent = enabled ? 'Log: on' : 'Log: off';
    button.title = enabled
      ? 'Announcement diagnostics go to the browser console and local bridge'
      : 'Announcement diagnostics are off';
  }

  function applyPartySnapshot(party) {
    if (!party || typeof party !== 'object') return;
    const owner = party.owner && typeof party.owner === 'object' ? party.owner : {};
    const snapshot = {
      partyId: String(party.partyId || ''),
      ownerId: String(party.ownerId || owner.userId || owner.id || ''),
      gameSettings:
        party.gameSettings && typeof party.gameSettings === 'object' ? party.gameSettings : {},
      partySettings:
        party.partySettings && typeof party.partySettings === 'object' ? party.partySettings : {},
      updatedAt: Date.now()
    };

    if (
      !snapshot.partyId &&
      !snapshot.ownerId &&
      Object.keys(snapshot.gameSettings).length === 0
    ) {
      return;
    }

    announceParty = snapshot;
    setValue(KEYS.partyState, snapshot);
  }

  function rememberSelfId(value) {
    const id = String(value || '').trim();
    if (!id) return;
    announceSelfId = id;
    setValue(KEYS.selfId, id);
  }

  function isHostForParty() {
    if (announceParty && announceParty.ownerId && announceSelfId) {
      return String(announceParty.ownerId) === String(announceSelfId);
    }

    // If the host identity is still unknown, a very recent applied spin is a
    // strong signal that this browser is the one hosting the party.
    const last = readObjectValue(KEYS.lastApplied, null);
    if (!last || Date.now() - Number(last.at || 0) >= ANNOUNCE_TTL) return false;
    if (last.partyId && announceParty && announceParty.partyId) {
      return String(last.partyId) === String(announceParty.partyId);
    }
    return true;
  }

  function ensureAnnounceContext() {
    if (announceContextPromise) return announceContextPromise;

    announceContextPromise = (async () => {
      if (!announceSelfId) {
        try {
          const response = await apiFetch('/api/v3/profiles');
          if (response.ok) {
            const data = await response.json();
            rememberSelfId(data?.user?.id || data?.id || '');
          }
        } catch {
          /* ignore */
        }
      }

      if (!announceParty || !announceParty.partyId) {
        try {
          const party = await getActiveParty();
          if (party) applyPartySnapshot(party);
        } catch {
          /* ignore */
        }
      }
    })().finally(() => {
      announceContextPromise = null;
    });

    return announceContextPromise;
  }

  function describeModeFromSettings(settings) {
    if (!settings || typeof settings !== 'object') return null;
    if (settings.blinkMode === true) return 'Blink (0.1s)';

    const moving = settings.forbidMoving === true;
    const zooming = settings.forbidZooming === true;
    const rotating = settings.forbidRotating === true;

    if (moving && zooming && rotating) return 'NMPZ';
    if (moving && !zooming && !rotating) return 'NM';
    if (!moving && !zooming && !rotating) return 'Move';

    const parts = [moving ? 'no move' : 'move'];
    if (zooming) parts.push('no zoom');
    if (rotating) parts.push('no rotate');
    return `Custom (${parts.join(', ')})`;
  }

  function resolvePartyMapName(mapSlug, lastApplied) {
    const slug = String(mapSlug || '').trim();
    if (!slug) return lastApplied?.mapName || null;

    if (
      lastApplied &&
      lastApplied.mapId &&
      String(lastApplied.mapId) === slug &&
      lastApplied.mapName
    ) {
      return lastApplied.mapName;
    }

    const country = COUNTRIES.find((entry) => entry.slug === slug);
    if (country) return country.name;

    const map = MAPS.find((entry) => entry.mapId === slug);
    if (map) return map.geoguessrName || map.shorthand;

    for (const [key, id] of Object.entries(mapCache)) {
      if (String(id) !== slug) continue;
      const cachedMap = MAPS.find((entry) => entry.shorthand === key);
      if (cachedMap) return cachedMap.geoguessrName || cachedMap.shorthand;
    }

    return slug;
  }

  function pickAnnouncementSettings() {
    const last = readObjectValue(KEYS.lastApplied, null);
    const partySettings = announceParty?.gameSettings;
    const partyAt = Number(announceParty?.updatedAt || 0);
    const lastAt = Number(last?.at || 0);

    if (last && last.settings && lastAt >= partyAt) return last.settings;
    if (
      partySettings &&
      typeof partySettings === 'object' &&
      Object.keys(partySettings).length > 0
    ) {
      return partySettings;
    }
    return last && last.settings ? last.settings : null;
  }

  function formatAnnouncement(settings, mapName, fallbackMode) {
    const mode = describeModeFromSettings(settings) || fallbackMode || '';
    if (!mapName && !mode) return null;
    return `Map: ${mapName || 'Unknown'} | Mode: ${mode || 'Unknown'}`;
  }

  function buildAnnouncementMessage() {
    const settings = pickAnnouncementSettings();
    if (!settings) return null;

    const last = readObjectValue(KEYS.lastApplied, null);
    const mapSlug = String(settings.mapSlug || last?.mapId || '').trim();
    const mapName = resolvePartyMapName(mapSlug, last);
    return formatAnnouncement(settings, mapName, last?.modeLabel);
  }

  function announceStorageKey(key) {
    return `${ANNOUNCE_SHARED_PREFIX}${String(key || '')}`;
  }

  function claimAnnouncement(key) {
    if (!key) return false;
    try {
      const storageKey = announceStorageKey(key);
      const existing = Number(localStorage.getItem(storageKey) || 0);
      if (existing && Date.now() - existing < ANNOUNCE_DEDUPE_TTL) return false;
      localStorage.setItem(storageKey, String(Date.now()));
      return true;
    } catch {
      return true;
    }
  }

  function releaseAnnouncement(key) {
    try {
      localStorage.removeItem(announceStorageKey(key));
    } catch {
      /* ignore */
    }
  }

  function alreadyAnnounced(key) {
    if (!key) return false;
    try {
      const value = Number(localStorage.getItem(announceStorageKey(key)) || 0);
      if (value && Date.now() - value < ANNOUNCE_DEDUPE_TTL) return true;
    } catch {
      /* ignore */
    }

    const announced = readObjectValue(KEYS.announced, {});
    const value = Number(announced[key] || 0);
    return Boolean(value && Date.now() - value < ANNOUNCE_DEDUPE_TTL);
  }

  function rememberAnnounced(key) {
    if (!key) return;
    const announced = readObjectValue(KEYS.announced, {});
    announced[key] = Date.now();
    for (const [id, at] of Object.entries(announced)) {
      if (!at || Date.now() - Number(at) > ANNOUNCE_DEDUPE_TTL) delete announced[id];
    }
    setValue(KEYS.announced, announced);
  }

  function sendChatMessage(info, text) {
    if (!info || !info.topic) return false;
    const socket = info.socket;
    if (!socket || socket.readyState !== 1) return false;

    try {
      socket.send(
        JSON.stringify({
          code: 'ChatMessage',
          topic: info.topic,
          payload: text,
          accessToken: info.accessToken || announceChatToken || '',
          client: 'web'
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  async function maybeSendPending(info) {
    if (announceSendInFlight) return;
    announceSendInFlight = true;

    try {
      const pending = readObjectValue(KEYS.announcePending, null);
      if (!pending || pending.sent) return;
      if (Date.now() - Number(pending.at || 0) > ANNOUNCE_TTL) {
        postAnnounceDebug({
          stage: 'skipped',
          reason: 'stale',
          key: pending.key,
          ...announceDebugState()
        });
        setValue(KEYS.announcePending, null);
        return;
      }
      if (!announceEnabled()) {
        postAnnounceDebug({
          stage: 'skipped',
          reason: 'disabled',
          key: pending.key,
          ...announceDebugState()
        });
        return;
      }

      if (!isHostForParty()) {
        await ensureAnnounceContext();
        if (!isHostForParty()) {
          postAnnounceDebug({
            stage: 'skipped',
            reason: 'not-host',
            key: pending.key,
            ...announceDebugState()
          });
          return;
        }
      }

      if (alreadyAnnounced(pending.key)) {
        postAnnounceDebug({
          stage: 'skipped',
          reason: 'already-announced',
          key: pending.key,
          ...announceDebugState()
        });
        setValue(KEYS.announcePending, null);
        return;
      }

      let message = pending.message;
      if (!message) {
        message = buildAnnouncementMessage();
        if (message) setValue(KEYS.announcePending, { ...pending, message });
      }
      if (!message) {
        postAnnounceDebug({
          stage: 'skipped',
          reason: 'no-message',
          key: pending.key,
          ...announceDebugState()
        });
        return;
      }

      if (!claimAnnouncement(pending.key)) {
        postAnnounceDebug({
          stage: 'skipped',
          reason: 'claimed-by-other',
          key: pending.key,
          ...announceDebugState()
        });
        setValue(KEYS.announcePending, null);
        return;
      }

      if (sendChatMessage(info, message)) {
        rememberAnnounced(pending.key);
        setValue(KEYS.announcePending, null);
        postAnnounceDebug({
          stage: 'sent',
          ok: true,
          key: pending.key,
          topic: info.topic,
          message,
          detail: info.fallback
            ? info.immediate
              ? 'party chat at game start'
              : 'party chat fallback'
            : 'in-game chat',
          ...announceDebugState()
        });
      } else {
        releaseAnnouncement(pending.key);
        postAnnounceDebug({
          stage: 'send-failed',
          ok: false,
          reason: 'socket-closed',
          key: pending.key,
          topic: info.topic,
          ...announceDebugState()
        });
      }
    } finally {
      announceSendInFlight = false;
    }
  }

  function schedulePartyFallback() {
    const topic = announcePartyTopic;
    const socket = announcePartySocket;
    if (!topic || !socket) return;

    setTimeout(() => {
      const pending = readObjectValue(KEYS.announcePending, null);
      if (!pending || pending.sent) return;
      maybeSendPending({
        topic,
        accessToken: chatTokenForTopic(topic),
        socket,
        fallback: true
      });
    }, 1500);
  }

  function handlePartyGameStarted(payload) {
    if (!announceEnabled()) return;

    const key =
      String(payload?.lobbyId || payload?.gameId || '').trim() ||
      String(announceParty?.partyId || '');
    if (!key) return;

    const existing = readObjectValue(KEYS.announcePending, null);
    if (existing && existing.key === key && Date.now() - Number(existing.at || 0) < ANNOUNCE_TTL) {
      return;
    }
    if (alreadyAnnounced(key)) {
      postAnnounceDebug({
        stage: 'skipped',
        reason: 'already-announced',
        key,
        ...announceDebugState()
      });
      return;
    }

    const message = buildAnnouncementMessage();
    const settings = announceParty?.gameSettings || {};
    setValue(KEYS.announcePending, {
      key,
      partyId: announceParty?.partyId || '',
      message,
      at: Date.now(),
      sent: false
    });

    postAnnounceDebug({
      stage: 'game-started',
      key,
      message: message || '',
      mapSlug: settings.mapSlug || '',
      mapName:
        resolvePartyMapName(settings.mapSlug || '', readObjectValue(KEYS.lastApplied, null)) || '',
      mode: describeModeFromSettings(settings) || '',
      ...announceDebugState()
    });

    schedulePartyFallback();

    // Send the party-chat copy immediately: everyone is already subscribed
    // there, so it does not need to wait for the game view to mount.
    if (announcePartyTopic && announcePartySocket) {
      maybeSendPending({
        topic: announcePartyTopic,
        accessToken: chatTokenForTopic(announcePartyTopic),
        socket: announcePartySocket,
        fallback: true,
        immediate: true
      });
    }
  }

  function parseSocketJson(data) {
    if (typeof data !== 'string' || !data) return null;
    try {
      return JSON.parse(data.replace(/\u001e+$/g, ''));
    } catch {
      return null;
    }
  }

  function parseSocketPayload(payload) {
    if (payload && typeof payload === 'object') return payload;
    if (typeof payload !== 'string' || !payload) return null;
    try {
      return JSON.parse(payload);
    } catch {
      return null;
    }
  }

  function chatTokenForTopic(topic) {
    if (announceChatTokens.has(topic)) {
      return announceChatTokens.get(topic) || announceChatToken;
    }

    const parts = String(topic || '').split(':');
    if (parts.length >= 4) {
      const base = parts.slice(0, 4).join(':');
      if (announceChatTokens.has(base)) {
        return announceChatTokens.get(base) || announceChatToken;
      }
    }

    return announceChatToken;
  }

  function handleOutgoingSocketFrame(socket, data) {
    const message = parseSocketJson(data);
    if (!message || typeof message !== 'object') return;

    const topic = typeof message.topic === 'string' ? message.topic : '';
    if (message.code !== 'Subscribe' || !topic) return;

    if (topic.startsWith('self:')) {
      rememberSelfId(topic.slice(5).split(':')[0]);
      return;
    }

    if (!topic.startsWith('chat:')) return;

    if (message.accessToken) {
      announceChatToken = message.accessToken;
      announceChatTokens.set(topic, message.accessToken);
    }

    if (topic.startsWith('chat:Party:')) {
      announcePartyTopic = topic;
      announcePartySocket = socket;
    }
  }

  function handleIncomingSocketFrame(socket, data) {
    const message = parseSocketJson(data);
    if (!message || typeof message !== 'object') return;

    if (message.code === 'Subscribed') {
      const topic = typeof message.topic === 'string' ? message.topic : '';

      if (topic.startsWith('chat:Party:')) {
        announcePartyTopic = topic;
        announcePartySocket = socket;
        setTimeout(() => {
          const pending = readObjectValue(KEYS.announcePending, null);
          if (!pending || pending.sent) return;
          maybeSendPending({
            topic,
            accessToken: chatTokenForTopic(topic),
            socket,
            fallback: true
          });
        }, 600);
        return;
      }

      if (topic.startsWith('chat:InGame:')) {
        const info = {
          topic,
          accessToken: chatTokenForTopic(topic),
          socket
        };
        postAnnounceDebug({
          stage: 'chat-subscribed',
          topic,
          detail: info.accessToken ? 'access token captured' : 'no access token',
          ...announceDebugState()
        });
        // Prefer the all-chat topic (no team suffix). A suffixed team topic
        // waits longer so the all-chat confirmation can win the race.
        const delay = topic.split(':').length > 4 ? 800 : 400;
        setTimeout(() => {
          maybeSendPending(info);
        }, delay);
      }
      return;
    }

    if (message.code === 'PartyUpdated') {
      const party = parseSocketPayload(message.payload);
      if (party) applyPartySnapshot(party);
    } else if (message.code === 'PartyGameStarted') {
      const payload = parseSocketPayload(message.payload);
      if (payload) handlePartyGameStarted(payload);
    }
  }

  function getPageWindow() {
    try {
      return typeof unsafeWindow !== 'undefined' && unsafeWindow ? unsafeWindow : window;
    } catch {
      return window;
    }
  }

  function installAnnouncerHooks() {
    if (!IS_GEO) return;

    const pageWindow = getPageWindow();
    const WebSocketCtor = pageWindow && pageWindow.WebSocket;
    if (!WebSocketCtor || !WebSocketCtor.prototype) return;

    const proto = WebSocketCtor.prototype;
    if (proto.__ggWheelAnnouncerHooked) return;
    proto.__ggWheelAnnouncerHooked = true;

    const originalSend = proto.send;
    proto.send = function (data) {
      const result = originalSend.apply(this, arguments);
      try {
        handleOutgoingSocketFrame(this, data);
      } catch {
        /* never break GeoGuessr */
      }
      return result;
    };

    const originalAddEventListener = proto.addEventListener;
    const messageWrappers = new WeakMap();
    proto.addEventListener = function (type, listener, options) {
      if (type === 'message' && typeof listener === 'function') {
        const wrapped = function (event) {
          try {
            if (event && event.data) handleIncomingSocketFrame(this, event.data);
          } catch {
            /* never break GeoGuessr */
          }
          return listener.apply(this, arguments);
        };
        messageWrappers.set(listener, wrapped);
        return originalAddEventListener.call(this, type, wrapped, options);
      }
      return originalAddEventListener.apply(this, arguments);
    };

    const originalRemoveEventListener = proto.removeEventListener;
    proto.removeEventListener = function (type, listener, options) {
      const wrapped = type === 'message' ? messageWrappers.get(listener) : null;
      if (wrapped) {
        return originalRemoveEventListener.call(this, type, wrapped, options);
      }
      return originalRemoveEventListener.apply(this, arguments);
    };
  }

  function shouldSeedAnnouncer() {
    return /^\/(party|duels|team-duels|battle-royale|live-challenge|bullseye)(\/|$)/.test(
      location.pathname
    );
  }

  function bootAnnouncer() {
    installAnnouncerHooks();
    if (shouldSeedAnnouncer()) {
      postAnnounceDebug({
        stage: 'boot',
        path: location.pathname,
        ...announceDebugState()
      });
      ensureAnnounceContext();
    }
  }

  function bootGeo() {
    startHeartbeat();
    buildGeoBadge();
    updateAnnounceToggle();
    updateDebugToggle();

    const pending = getValue(KEYS.command, null);
    if (pending) handleWheelCommand(pending);

    if (typeof GM_addValueChangeListener === 'function') {
      GM_addValueChangeListener(KEYS.command, (name, oldValue, newValue) => {
        if (newValue) handleWheelCommand(newValue);
      });
    }

    setInterval(() => {
      const command = getValue(KEYS.command, null);
      if (command) handleWheelCommand(command);
    }, 3000);
  }

  function setWheelMessage(text, ok) {
    const log = document.getElementById('ggw-wheel-log');
    if (!log) return;
    log.textContent = text;
    log.className = `ggw-log ${ok === true ? 'ggw-good' : ok === false ? 'ggw-bad' : ''}`;
  }

  function setWheelOnline(online) {
    const dot = document.getElementById('ggw-wheel-dot');
    const status = document.getElementById('ggw-wheel-status');
    if (!dot || !status) return;
    dot.className = `ggw-dot ${online ? 'ggw-ok' : 'ggw-bad'}`;
    status.textContent = online ? 'GeoGuessr tab connected' : 'Open the GeoGuessr party lobby';
  }

  function updateWheelHeartbeat() {
    const last = Number(getValue(KEYS.heartbeat, 0));
    setWheelOnline(Date.now() - last < 90000);
  }

  function setPanelCollapsed(collapsed) {
    const root = document.getElementById('ggw-wheel-root');
    const button = document.getElementById('ggw-wheel-collapse');
    if (!root || !button) return;
    root.classList.toggle('ggw-collapsed', Boolean(collapsed));
    button.textContent = collapsed ? '+' : '−';
    button.title = collapsed ? 'Show panel' : 'Hide panel';
  }

  function setApplyBusy(busy) {
    const button = document.getElementById('ggw-wheel-apply');
    if (!button) return;
    button.disabled = Boolean(busy);
    button.textContent = busy ? 'Applying...' : 'Retry';
  }

  function classifyWheelResult(text) {
    const value = cleanText(text);
    if (!value) return null;

    const parsed = parseCommand(value);
    if (parsed.error) return null;

    const randomQuery = ['random', 'random map', 'spin'].includes(normalize(parsed.mapQuery));

    if (randomQuery && parsed.mode) {
      return { mode: parsed.mode, ignoredRandom: true };
    }

    if (parsed.mapQuery && parsed.mode) {
      return {
        map: normalize(parsed.mapQuery) === 'random country' ? null : parsed.mapQuery,
        randomCountry: normalize(parsed.mapQuery) === 'random country',
        mode: parsed.mode
      };
    }

    if (!parsed.mapQuery && parsed.mode) {
      return { mode: parsed.mode };
    }

    if (parsed.mapQuery) {
      const randomCountry = normalize(parsed.mapQuery) === 'random country';
      return {
        map: randomCountry ? null : value,
        randomCountry,
        mode: null
      };
    }

    return null;
  }

  function pickRandomCountry() {
    if (COUNTRIES.length === 0) return null;
    const last = getValue(KEYS.lastRandom, '');
    let choice = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
    for (let attempt = 0; attempt < 8 && choice.slug === last && COUNTRIES.length > 1; attempt += 1) {
      choice = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
    }
    setValue(KEYS.lastRandom, choice.slug);
    return choice;
  }

  function readMapResult() {
    const value = getValue(KEYS.mapResult, null);
    return value && typeof value === 'object' && typeof value.text === 'string' ? value : null;
  }

  function readModeResult() {
    const value = getValue(KEYS.modeResult, null);
    return value && typeof value === 'object' && typeof value.mode === 'string' ? value : null;
  }

  function updatePickedLabels() {
    const map = readMapResult();
    const mode = readModeResult();
    const mapLabel = document.getElementById('ggw-wheel-map');
    const modeLabelEl = document.getElementById('ggw-wheel-mode');
    if (mapLabel) mapLabel.textContent = map ? map.text : 'none';

    let modeText = mode ? mode.text || modeLabel(mode.mode) : 'current';
    // Forced modes override any locked map default.
    if (!(mode && isForcedMode(mode.mode)) && map) {
      const resolved = resolveMap(map.text, MAP_INDEX);
      if (resolved.map && resolved.map.defaultMode) {
        modeText = `${modeLabel(resolved.map.defaultMode)} (locked)`;
      }
    }

    if (modeLabelEl) modeLabelEl.textContent = modeText;
  }

  function getCombinedCommand() {
    const map = readMapResult();
    const mode = readModeResult();
    const modeText = mode
      ? mode.command || (mode.mode === 'blink' ? 'Blink' : mode.text || modeLabel(mode.mode))
      : '';
    return [map ? map.text : '', modeText].filter(Boolean).join(' ');
  }

  function updateConditions(text, options = {}) {
    const element = document.getElementById('ggw-wheel-conditions');
    if (!element) return;

    const value = cleanText(text);
    if (!value) {
      element.textContent = 'Spin a wheel to see the map conditions.';
      return;
    }

    const details = describeCommand(value, options);
    if (details.error) {
      element.textContent = details.error;
      return;
    }

    const lines = [];
    if (details.map) {
      lines.push(`Map: ${details.map}${details.listed === false ? ' (not in dashboard)' : ''}`);
      if (details.full) lines.push(`Full: ${details.full}`);
      lines.push(`Default: ${details.defaultMode || 'none'} | Wheel: ${details.wheelMode || 'none'}`);
      lines.push(`Final: ${details.finalMode}`);
      lines.push(`Why: ${details.reason}`);
      if (details.aliases && details.aliases.length) {
        lines.push(`Aliases: ${details.aliases.join(', ')}`);
      }
    } else {
      lines.push('Map: unchanged');
      lines.push(`Mode: ${details.wheelMode || 'unchanged'}`);
      lines.push(`Why: ${details.reason}`);
    }

    element.textContent = lines.join('\n');
  }

  function refreshCombined(force) {
    updatePickedLabels();
    if (!force && manualEdit) return;
    const input = document.getElementById('ggw-wheel-input');
    if (input) input.value = getCombinedCommand();
    if (force) {
      const map = readMapResult();
      updateConditions(getCombinedCommand(), {
        randomCountry: Boolean(map && map.randomCountry)
      });
    }
  }

  function setDetected(text) {
    const value = cleanText(text);
    if (!value || value === lastDetected) return;
    if (!classifyWheelResult(value)) return;

    lastDetected = value;
    if (!pendingDetected.includes(value)) pendingDetected.push(value);
    clearTimeout(detectedBatchTimer);
    detectedBatchTimer = setTimeout(flushDetectedBatch, 350);
  }

  function flushDetectedBatch() {
    const batch = pendingDetected;
    pendingDetected = [];
    detectedBatchTimer = null;
    if (batch.length === 0) return;

    let changed = false;

    for (const value of batch) {
      const classified = classifyWheelResult(value);
      if (!classified) continue;
      changed = true;

      let mapText = classified.map || '';
      let mapId = '';
      let randomCountry = false;

      if (classified.randomCountry) {
        const picked = pickRandomCountry();
        mapText = picked ? picked.name : '';
        mapId = picked ? picked.slug : '';
        randomCountry = true;
      }

      if (mapText) {
        setValue(KEYS.mapResult, {
          text: mapText,
          mapId,
          randomCountry,
          createdAt: Date.now()
        });
      }
      if (classified.mode) {
        setValue(KEYS.modeResult, {
          mode: classified.mode,
          text: modeLabel(classified.mode),
          command: classified.mode === 'blink' ? 'Blink' : modeLabel(classified.mode),
          createdAt: Date.now()
        });
      }
    }

    if (!changed) return;

    manualEdit = false;
    refreshCombined(true);

    const map = readMapResult();
    const mode = readModeResult();
    const mapText = map ? map.text : '';
    const modeText = mode
      ? mode.command || (mode.mode === 'blink' ? 'Blink' : mode.text || modeLabel(mode.mode))
      : '';

    let commandText = '';
    if (mapText && modeText) {
      commandText = `${mapText} ${modeText}`;
    } else if (modeText) {
      commandText = modeText;
    } else if (mapText) {
      commandText = mapText;
    }

    if (commandText) {
      const mapOptions =
        map && map.randomCountry && map.mapId
          ? { mapId: map.mapId, mapName: map.text }
          : {};
      sendWheelCommand(commandText, mapOptions);
    } else {
      setWheelMessage(`Wheel result: ${batch.join(' / ')}`, null);
    }
  }

  function clearWheelSelection() {
    setValue(KEYS.mapResult, null);
    setValue(KEYS.modeResult, null);
    lastDetected = '';
    pendingDetected = [];
    clearTimeout(detectedBatchTimer);
    detectedBatchTimer = null;
    manualEdit = false;
    refreshCombined(true);
    updateConditions('');
    setWheelMessage('Cleared.', null);
  }

  function sendWheelCommand(value, options = {}) {
    const text = cleanText(value);
    if (!text) {
      setWheelMessage('Type or spin a command first.', false);
      return;
    }

    const command = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      text,
      mapId: options.mapId || null,
      mapName: options.mapName || null,
      createdAt: Date.now()
    };

    currentCommandId = command.id;
    lastResultId = null;
    setApplyBusy(true);
    setValue(KEYS.command, command);
    setWheelMessage(`Applying ${text}...`, null);

    setTimeout(() => {
      if (currentCommandId === command.id && !lastResultId) {
        setApplyBusy(false);
        setWheelMessage('No response. Open the GeoGuessr party lobby tab and try again.', false);
      }
    }, 15000);
  }

  function submitWheelCommand() {
    const input = document.getElementById('ggw-wheel-input');
    if (!input) return;
    const text = cleanText(input.value) || getCombinedCommand();
    const parsed = parseCommand(text);

    if (parsed.mapQuery && normalize(parsed.mapQuery) === 'random country') {
      lastDetected = '';
      pendingDetected = [];
      clearTimeout(detectedBatchTimer);
      detectedBatchTimer = null;
      setDetected(text);
      clearTimeout(detectedBatchTimer);
      detectedBatchTimer = null;
      flushDetectedBatch();
      return;
    }

    updateConditions(text);
    sendWheelCommand(text);
  }

  function showWheelResult(result) {
    if (!result) {
      const results = readResults();
      result = results[currentCommandId] || null;
    }
    if (!result || result.id !== currentCommandId || result.id === lastResultId) return;
    lastResultId = result.id;
    setApplyBusy(false);
    if (result.ok) {
      const mapPart = result.mapName ? `Map: ${result.mapName}` : 'Map: unchanged';
      const modePart = result.modeLabel ? `Mode: ${result.modeLabel}` : 'Mode: unchanged';
      setWheelMessage(`Auto-applied. ${mapPart} | ${modePart}`, true);
    } else {
      setWheelMessage(result.message || 'Apply failed.', false);
    }
  }

  function watchWheelResults() {
    if (typeof GM_addValueChangeListener === 'function') {
      GM_addValueChangeListener(KEYS.results, () => {
        showWheelResult();
      });

      for (const key of [KEYS.mapResult, KEYS.modeResult]) {
        GM_addValueChangeListener(key, () => {
          manualEdit = false;
          refreshCombined(true);
        });
      }
    }

    setInterval(() => showWheelResult(), 1000);
    setInterval(() => refreshCombined(false), 1000);
  }

  const IGNORED_RESULT_TEXTS = new Set([
    'winner',
    'we have a winner',
    'we have a winner!',
    'close',
    'remove',
    'remove all instances',
    'hide',
    'copy this wheel',
    'create your own',
    'spin',
    'ok'
  ]);

  function isPlausibleResult(text) {
    const value = cleanText(text);
    if (!value || value.length > 160) return false;
    return !IGNORED_RESULT_TEXTS.has(value.toLowerCase());
  }

  function collectDetectedResults() {
    const selectors = [
      '.winner-dialog .winner-text',
      '.winner-text',
      '.modal-card-body .title span',
      '.modal-card-body .title',
      '.modal-card-body h1',
      '.modal-card-body h2',
      '.modal-card .title span',
      '.modal-card .title',
      '[role="dialog"] .title span',
      '[role="dialog"] .title'
    ];

    const elements = [];
    const seenElements = new Set();
    const results = [];

    for (const selector of selectors) {
      for (const element of document.querySelectorAll(selector)) {
        if (seenElements.has(element)) continue;
        seenElements.add(element);
        elements.push(element);
      }
    }

    for (const element of elements) {
      const text = cleanText(element.textContent);
      if (!isPlausibleResult(text)) continue;
      if (processedWinnerElements.get(element) === text) continue;
      processedWinnerElements.set(element, text);
      if (!results.includes(text)) results.push(text);
    }

    return results;
  }

  function watchWheelDom() {
    let timer = null;

    const check = () => {
      for (const text of collectDetectedResults()) {
        setDetected(text);
      }
    };

    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(check, 200);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    window.addEventListener('message', (event) => {
      if (
        event.origin !== 'https://wheelofnames.com' &&
        event.origin !== 'https://www.wheelofnames.com'
      ) {
        return;
      }
      const text = cleanText(event.data?.spinResult?.text || '');
      if (text) setDetected(text);
    });
  }

  function buildWheelUi() {
    if (document.getElementById('ggw-wheel-root')) return;

    const root = document.createElement('div');
    root.id = 'ggw-wheel-root';
    root.innerHTML = `
      <div class="ggw-head">
        <span id="ggw-wheel-dot" class="ggw-dot ggw-bad"></span>
        <span id="ggw-wheel-status">Open the GeoGuessr party lobby</span>
        <button id="ggw-wheel-collapse" type="button" title="Hide panel">−</button>
      </div>
      <div class="ggw-body">
        <div id="ggw-wheel-linkmode" class="ggw-linkmode">Detecting wheels...</div>
        <div id="ggw-wheel-config" class="ggw-config"></div>
        <div class="ggw-picked"><span>Map</span><strong id="ggw-wheel-map">none</strong></div>
        <div class="ggw-picked"><span>Mode</span><strong id="ggw-wheel-mode">current</strong></div>
        <div class="ggw-conditions-label">Conditions</div>
        <div id="ggw-wheel-conditions" class="ggw-conditions">Spin a wheel to see the map conditions.</div>
        <input id="ggw-wheel-input" type="text" spellcheck="false" placeholder="ACW NM" autocomplete="off" />
        <div class="ggw-buttons">
          <button id="ggw-wheel-apply" type="button">Retry</button>
          <button id="ggw-wheel-clear" type="button">Clear</button>
          <button id="ggw-wheel-copy" type="button">Copy wheel</button>
        </div>
        <div id="ggw-wheel-log" class="ggw-log"></div>
      </div>
    `;
    document.body.appendChild(root);

    document.getElementById('ggw-wheel-apply').addEventListener('click', submitWheelCommand);
    document.getElementById('ggw-wheel-clear').addEventListener('click', clearWheelSelection);
    document.getElementById('ggw-wheel-copy').addEventListener('click', copyWheelToEditor);
    document.getElementById('ggw-wheel-collapse').addEventListener('click', () => {
      const isCollapsed = document.getElementById('ggw-wheel-root').classList.contains('ggw-collapsed');
      setPanelCollapsed(!isCollapsed);
    });
    document.getElementById('ggw-wheel-input').addEventListener('input', (event) => {
      manualEdit = true;
      updateConditions(event.target.value);
    });
    document.getElementById('ggw-wheel-input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') submitWheelCommand();
    });
  }

  function addWheelStyle() {
    const css = `
      #ggw-wheel-root, #ggw-geo-root {
        position: fixed;
        bottom: 16px;
        z-index: 2147483000;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 12px;
        color: #fff;
      }
      #ggw-wheel-root {
        left: 16px;
        right: auto;
        width: 300px;
        padding: 12px;
        border: 1px solid #374151;
        border-radius: 12px;
        background: #111827;
        box-shadow: 0 16px 48px rgba(0,0,0,.45);
      }
      #ggw-wheel-root.ggw-collapsed {
        left: 0;
        top: 50%;
        bottom: auto;
        width: 42px;
        max-width: 42px;
        padding: 6px;
        transform: translateY(-50%);
        border-radius: 0 10px 10px 0;
        overflow: hidden;
      }
      #ggw-wheel-root.ggw-collapsed .ggw-body {
        display: none;
      }
      #ggw-wheel-root.ggw-collapsed .ggw-head {
        flex-direction: column;
        gap: 4px;
        margin: 0;
      }
      #ggw-wheel-root.ggw-collapsed #ggw-wheel-status {
        display: none;
      }
      #ggw-wheel-root.ggw-collapsed #ggw-wheel-collapse {
        margin: 0;
      }
      #ggw-geo-root {
        right: 16px;
        left: auto;
        display: flex;
        align-items: center;
        gap: 8px;
        max-width: 460px;
        padding: 8px 12px;
        border-radius: 999px;
        background: #111827;
        box-shadow: 0 8px 24px rgba(0,0,0,.35);
        font-weight: 600;
      }
      #ggw-announce-toggle, #ggw-debug-toggle {
        margin-left: 2px;
        padding: 3px 7px;
        border: 0;
        border-radius: 999px;
        background: #374151;
        color: #e5e7eb;
        font: inherit;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      }
      #ggw-announce-toggle:hover, #ggw-debug-toggle:hover { background: #4b5563; }
      .ggw-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-weight: 700; }
      #ggw-wheel-collapse {
        margin-left: auto;
        border: 0;
        border-radius: 6px;
        background: #374151;
        color: #fff;
        width: 22px;
        height: 22px;
        padding: 0;
        font: inherit;
        font-weight: 800;
        cursor: pointer;
      }
      #ggw-wheel-collapse:hover { background: #4b5563; }
      .ggw-linkmode { margin: -4px 0 6px; color: #9ca3af; }
      .ggw-config { margin: 0 0 10px; color: #6b7280; font-size: 11px; }
      .ggw-picked { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 6px; color: #9ca3af; }
      .ggw-conditions-label {
        margin: 10px 0 4px;
        color: #9ca3af;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .04em;
        text-transform: uppercase;
      }
      .ggw-conditions {
        max-height: 150px;
        overflow: auto;
        margin-bottom: 8px;
        padding: 8px;
        border: 1px solid #374151;
        border-radius: 8px;
        background: #030712;
        color: #d1d5db;
        font-size: 11px;
        line-height: 1.4;
        white-space: pre-wrap;
      }
      .ggw-picked strong { color: #fff; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #ggw-wheel-input {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid #4b5563;
        border-radius: 8px;
        background: #030712;
        color: #fff;
        padding: 9px 10px;
        font: inherit;
        outline: none;
      }
      #ggw-wheel-input:focus { border-color: #60a5fa; }
      .ggw-buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
      #ggw-wheel-apply, #ggw-wheel-clear, #ggw-wheel-copy {
        border: 0;
        border-radius: 8px;
        background: #2563eb;
        color: #fff;
        padding: 9px 10px;
        font: inherit;
        font-weight: 800;
        cursor: pointer;
      }
      #ggw-wheel-apply { flex: 1; }
      #ggw-wheel-clear { background: #374151; }
      #ggw-wheel-copy { background: #0f766e; }
      #ggw-wheel-apply:hover { background: #1d4ed8; }
      #ggw-wheel-clear:hover { background: #4b5563; }
      #ggw-wheel-copy:hover { background: #115e59; }
      #ggw-wheel-apply:disabled, #ggw-wheel-copy:disabled { opacity: .65; cursor: default; }
      .ggw-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
        background: #ef4444;
        flex: 0 0 auto;
      }
      .ggw-dot.ggw-ok { background: #22c55e; box-shadow: 0 0 8px #22c55e; }
      .ggw-dot.ggw-bad { background: #ef4444; }
      .ggw-log { min-height: 18px; margin-top: 9px; color: #9ca3af; line-height: 1.35; white-space: pre-wrap; }
      .ggw-log.ggw-good { color: #86efac; }
      .ggw-log.ggw-bad { color: #fca5a5; }
    `;
    if (typeof GM_addStyle === 'function') GM_addStyle(css);
    else {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
    }
  }

  function getWheelStore() {
    const app = document.querySelector('#q-app')?.__vue_app__;
    const pinia = app?.config?.globalProperties?.$pinia;
    return pinia?._s?.get('wheel') || null;
  }

  function copyWheelToEditor() {
    if (copyInProgress) return;
    copyInProgress = true;

    const copyButton = document.getElementById('ggw-wheel-copy');
    if (copyButton) copyButton.disabled = true;
    setWheelMessage('Preparing copy...', null);

    const started = Date.now();
    let attempts = 0;

    const timer = setInterval(() => {
      attempts += 1;
      const store = getWheelStore();
      const configs = store && Array.isArray(store.wheelConfigs) ? store.wheelConfigs : [];
      const wheelCanvases = document.querySelectorAll('.wheel-container canvas').length;

      const fail = (message) => {
        clearInterval(timer);
        copyInProgress = false;
        if (copyButton) copyButton.disabled = false;
        setWheelMessage(message, false);
      };

      if (!store || configs.length === 0) {
        if (attempts > 40) fail('Could not read this wheel. Wait for it to load and try again.');
        return;
      }

      if (wheelCanvases > configs.length) {
        if (attempts > 40) {
          fail(`Only ${configs.length} of ${wheelCanvases} wheels loaded. Refresh and try again.`);
        }
        return;
      }

      if (Date.now() - started < 1000) return;

      clearInterval(timer);

      let data;
      try {
        data = JSON.parse(
          JSON.stringify({
            title: store.title || '',
            description: store.description || '',
            wheelConfigs: configs
          })
        );
      } catch (error) {
        fail(`Could not copy the wheel: ${error.message}`);
        return;
      }

      setValue(KEYS.copyData, { data, createdAt: Date.now() });

      if (typeof store.copyWheel === 'function') {
        try {
          store.copyWheel({
            title: store.title || '',
            description: store.description || '',
            wheelConfigs: configs,
            shareMode: store.shareMode
          });
        } catch {
          setWheelMessage('Using the extension copy fallback...', null);
        }
      }

      copyInProgress = false;
      if (copyButton) copyButton.disabled = false;
      setWheelMessage(`Copying ${configs.length} wheel${configs.length === 1 ? '' : 's'}...`, null);
      const opened = window.open('https://wheelofnames.com/', '_blank');
      if (!opened) location.href = 'https://wheelofnames.com/';
    }, 150);
  }

  function applyPendingWheelCopy() {
    const pending = getValue(KEYS.copyData, null);
    if (!pending || !pending.data || Date.now() - Number(pending.createdAt || 0) > 120000) {
      return;
    }

    let attempts = 0;
    let firstReady = 0;
    const timer = setInterval(() => {
      attempts += 1;
      const store = getWheelStore();
      if (!store || !Array.isArray(store.wheelConfigs)) {
        if (attempts > 60) clearInterval(timer);
        return;
      }

      if (!firstReady) firstReady = Date.now();
      if (Date.now() - firstReady < 1200) return;

      clearInterval(timer);
      const expected = pending.data.wheelConfigs.length;

      try {
        store.wheelConfigs = pending.data.wheelConfigs;
        store.title = pending.data.title;
        store.description = pending.data.description;
        store.path = '';
        store.shareMode = null;
        store.winnerEntry = null;
        store.winners = [];
        store.unsavedChanges = true;
      } catch (error) {
        setWheelMessage(`Could not copy the wheel: ${error.message}`, false);
        return;
      }

      setTimeout(() => {
        const current = getWheelStore();
        if (current && current.wheelConfigs.length !== expected) {
          current.wheelConfigs = pending.data.wheelConfigs;
          current.unsavedChanges = true;
        }

        const actual = current ? current.wheelConfigs.length : 0;
        setValue(KEYS.copyData, null);
        setWheelMessage(
          `Wheel copied: ${actual} wheel${actual === 1 ? '' : 's'}. Use Save or Share.`,
          actual === expected
        );
      }, 1000);
    }, 250);
  }

  function updateWheelPageMode() {
    const element = document.getElementById('ggw-wheel-linkmode');
    const configElement = document.getElementById('ggw-wheel-config');
    if (!element) return;

    if (configElement) {
      configElement.textContent = `v${SCRIPT_VERSION} | Maps: ${CONFIG_MAP_COUNT} | Countries: ${COUNTRY_COUNT} | cfg: ${CONFIG_FINGERPRINT}`;
    }

    const store = getWheelStore();
    const count = store && Array.isArray(store.wheelConfigs) ? store.wheelConfigs.length : 0;
    if (count > 1) {
      element.textContent = `Multi-wheel link: ${count} wheels`;
    } else if (count === 1) {
      element.textContent = 'Single-wheel link';
    } else {
      element.textContent = 'Detecting wheels...';
    }
  }

  function pollWheelWinners() {
    const store = getWheelStore();
    if (!store || !Array.isArray(store.winners)) return;

    if (!winnersInitialized) {
      for (const winner of store.winners) {
        if (winner && winner.id) processedWinners.add(winner.id);
      }
      winnersInitialized = true;
      return;
    }

    for (const winner of store.winners) {
      if (!winner || !winner.id || processedWinners.has(winner.id)) continue;
      processedWinners.add(winner.id);
      if (winner.text) setDetected(winner.text);
    }
  }

  function watchWheelWinners() {
    updateWheelPageMode();
    pollWheelWinners();
    setInterval(pollWheelWinners, 250);
    setInterval(updateWheelPageMode, 2000);
  }

  function bootWheel() {
    addWheelStyle();
    buildWheelUi();
    watchWheelDom();
    watchWheelResults();
    watchWheelWinners();
    refreshCombined(true);
    updateWheelHeartbeat();
    setInterval(updateWheelHeartbeat, 2000);

    if (location.pathname === '/' || location.pathname === '') {
      applyPendingWheelCopy();
    }
  }

  function boot() {
    if (IS_WHEEL) {
      bootWheel();
      return;
    }

    if (IS_GEO && location.pathname.startsWith('/party')) {
      addWheelStyle();
      bootGeo();
    }
  }

  // The announcer hooks must be in place before GeoGuessr creates its socket.
  if (IS_GEO) bootAnnouncer();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
