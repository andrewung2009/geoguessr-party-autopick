# GeoGuessr Party Autopick

Apply a GeoGuessr party map and movement setting from a Discord message, without clicking through the map picker.

Example: your friend sends `comp NM` in a Discord DM. You right-click that message, choose **Apps -> Apply to GeoGuessr**, and the party lobby switches to **A Competitive World** with **No Move**.

## Two separate setups

This repository now contains two independent versions:

### 1. Your PC: Discord + local bridge

Everything in the repository root:

```
src/                               Discord bot + local bridge
config/                            maps and cache
userscript/geoguessr-party-autopick.user.js
setup.bat / register.bat / start.bat
install-autostart.bat / uninstall-autostart.bat / autostart-status.bat
```

Use this when you host the party and control it from Discord.

### 2. Friend's PC: Wheel of Names, no Discord

Everything is inside `wheel-standalone/`:

```
wheel-standalone/
  geoguessr-wheel.user.js          install this in Tampermonkey
  geoguessr-wheel.template.js      source template, do not install
  README.md
```

The friend hosts the party, installs one Tampermonkey script, opens the GeoGuessr party lobby plus the map and mode wheels in the same browser, then spins. The script combines the latest map and mode and applies them automatically. The two wheels can also be saved as one multi-wheel link in Wheel of Names. No Node.js, no bridge, no `.env`, no Discord.

See `wheel-standalone/README.md` for the friend setup.

## Quick start

1. Double-click `setup.bat`. It creates `.env` and asks for your Discord token, user ID, and the full name of any map that still needs one.
2. Edit `config/maps.json` if the wizard left any `geoguessrName` blank.
3. Double-click `register.bat` and open the install link it prints. Enable **User Install** in the Discord Developer Portal first.
4. Install `userscript/geoguessr-party-autopick.user.js` in Tampermonkey.
5. Double-click `install-autostart.bat` once. The bridge now starts automatically when you log in to Windows.
6. Open a GeoGuessr party lobby, click **GG Autopick**, and paste the bridge secret from `.env`.
7. Right-click a message in the Discord DM -> **Apps** -> **Apply to GeoGuessr**.

You can still double-click `start.bat` when you want to watch the console manually.

See `FILL-ME-IN.md` for the checklist with screenshots-in-words.

## Auto-start on Windows

Run `install-autostart.bat` once. It creates a Task Scheduler task that starts the bridge at login, hidden, and restarts it if it crashes. No admin rights are required.

- `autostart-status.bat` shows whether the task and bridge are running.
- `uninstall-autostart.bat` removes the task.
- Logs are written to `logs/bridge.log`.
- If Task Scheduler is blocked on your PC, the installer prints a Startup-folder fallback.

The GeoGuessr tab still has to be open for commands to reach the userscript.

## Why the right-click step?

A Discord bot cannot read normal DMs between two users. Reading them would require a self-bot, which violates Discord's Terms of Service. A message context-menu command is the official workaround: the bot receives the message you right-clicked, and your friend does not have to change anything.

## How it works

```
Friend's DM: "comp NM"
        |
        v
You right-click -> Apps -> Apply to GeoGuessr
        |
        v
Discord app (user-install message command)
        |
        v
Local bridge on 127.0.0.1:8787
        |
        v
Tampermonkey userscript on geoguessr.com/party
        |
        v
PUT /api/v4/parties/v2/game-settings
```

The userscript uses your existing GeoGuessr browser session. No cookies or passwords are stored. Only the map and movement flags are changed; timers, health, power-ups, and party settings stay as they are.

### GeoGuessr endpoints used

| Purpose | Endpoint |
|---|---|
| Read the current party | `GET /api/v4/parties/v2/active` |
| Change only game settings | `PUT /api/v4/parties/v2/game-settings` |
| Search for a map by name | `GET /api/v3/search/map?q=...` |
| Current user profile | `GET /api/v3/profiles` (optional diagnostics) |

These are GeoGuessr's internal web endpoints. They can change without notice. The script reports failures in the overlay and in Discord instead of failing silently.

### Automatic map + mode chat message

When the host starts a party game, the host's userscript sends one message to the GeoGuessr chat:

```
Map: A Community World | Mode: NMPZ
```

The message is posted to the party chat immediately when the host starts the game, because everyone is already subscribed there. If the party chat is unavailable, it uses the in-game chat as soon as GeoGuessr confirms that topic. It is sent by the party owner's browser only, so other players running the wheel script do not duplicate it. The game's final settings are read at start time, so locked defaults are reflected (`AMW` always shows `Move`, `ASW` always shows `NMPZ`) and Blink shows `Blink (0.1s)`.

The toggle is in **GG Autopick -> Settings -> Announce the map and mode in GeoGuessr chat when a game starts** (on by default).

### Chat announcement diagnostics

The bridge userscript also posts each announcement step to the local bridge. Watch `logs/bridge.log` for lines beginning with `[announce]`:

```
[announce] ... stage="boot" path="/party/lobby/..." host=true enabled=true
[announce] ... stage="game-started" key="..." message="Map: ... | Mode: ..."
[announce] ... stage="chat-subscribed" topic="chat:InGame:TextMessages:..."
[announce] ... stage="sent" key="..." topic="..." message="Map: ... | Mode: ..."
```

If no message appears in game, the last line usually says why: `reason="not-host"`, `reason="no-message"`, `reason="claimed-by-other"`, or `reason="socket-closed"`.

The diagnostics toggle is in **GG Autopick -> Settings -> Log chat-announcement diagnostics to the bridge**. It is on by default. Diagnostics are only sent to the local bridge; they never include the GeoGuessr access token.

The standalone wheel script has the same reporting under its **Log: on/off** badge button. It prints `[GG Wheel] announce ...` in the browser console and, when the local bridge is running, also posts to `logs/bridge.log` with `source="wheel"`.

## Command format

```
<map> [mode]
```

| Message | Result |
|---|---|
| `comp NM` | A Competitive World + No Move |
| `comp` | map only, movement unchanged |
| `NM` | movement only, map unchanged |
| `aarw move` | An Arbitrary Rural World + Move |
| `world nmpz` | World + NMPZ |
| `ASW MOVEbarr` | A Skewed World + Move, forced over the locked NMPZ default |
| `AMW NMbarr` | A Moving World + NM, forced over the locked Move default |
| `comp NMPZbarr` | A Competitive World + NMPZ, forced |
| `Malaysia blink` | Malaysia + 0.1s blink + NMPZ |
| `random NM` | map unchanged; NM applied and remembered |
| `Portugal` (after `random NM`) | Portugal searched on GeoGuessr + remembered NM |
| `Random country` | random country from GeoGuessr Explorer |
| `Random country NM` | random Explorer country + NM |
| `Random country Blink` | random Explorer country + Blink |
| `random` | weighted random map from your wheel |

Modes:

- `move` / `moving` -> moving, zooming, rotating allowed
- `nm` / `no move` -> no moving, zooming and rotating allowed
- `nmpz` -> no moving, no panning, no zooming
- `blink` / `blink mode` -> 0.1s blink for both players + NMPZ; other modes turn blink off
- `movebarr` / `MOVEbarr` -> Move, always, even over a locked map default
- `nmbarr` / `NMbarr` -> NM, always, even over a locked map default
- `nmpzbarr` / `NMPZbarr` -> NMPZ, always, even over a locked map default

If a single token is a mode word, it is treated as movement-only.

### Random country

`Random country` selects only from the **117 valid country/territory maps on GeoGuessr Explorer** in `config/countries.json`. It uses the official Explorer slug directly.

Normal maps such as ACW, AARW, comp, ASW, AMW, ARPZW, and 50/50 are not part of Random Country. The separate typed `random` command still uses your configured map weights.

Refresh the Explorer list with:

```powershell
npm run build:countries
```

Then rebuild the standalone wheel userscript with `npm run build:wheel`.

### Random mode + country

When a command starts with `random` and includes a mode, the word `random` is ignored. Only the mode is applied and remembered:

1. Friend sends `Random NM` (or `Random Move` / `Random NMPZ`).
2. Right-click that message -> **Apps** -> **Apply to GeoGuessr**. The map stays unchanged.
3. Friend sends any country, for example `Portugal`.
4. Right-click that message. The bridge searches GeoGuessr for `Portugal`, applies it, and reuses the remembered mode.

Right-click both messages separately. A Discord app cannot read earlier DM messages on its own.

The remembered mode stays active until another mode is set or the bridge restarts. Maps with a configured default mode are locked to that mode. Maps without a default use the explicit mode first, then the remembered mode. Resolved country IDs are cached in `config/map-cache.json`.

### Default mode

Each map can have a default mode used when the message only names the map:

- `AMW` -> A Moving World + Move
- `AMMW` -> A Modified Moving World + Move
- `ASW` -> A Skewed World + NMPZ
- `ARPZW` -> A Random Pan & Zoom World + NMPZ
- `50/50` -> 50/50 world + NMPZ

Default modes are locked. `AMW NM` still applies Move, and `ASW Blink` still applies NMPZ. The regular mode wheel entries cannot override these maps. Use the forced entries `MOVEbarr`, `NMbarr`, or `NMPZbarr` when you want to override a locked default no matter what. In the Discord flow, a forced mode is remembered, so a later map-only command keeps overriding map defaults until another mode is set. Maps with no default mode keep the current movement setting or use an explicit/remembered mode.

To select **A Moving World** by name, use `amw`, `YB`, or `A Moving World NM`; a bare `moving` is treated as the mode.

## Map configuration

Everything editable lives in `config/maps.json`:

```json
{
  "shorthand": "comp world",
  "geoguessrName": "A Competitive World",
  "mapId": "668ea3252973190af74233b5",
  "weight": 10,
  "aliases": ["comp", "comp world"]
}
```

- `shorthand` is the map's unique key.
- `geoguessrName` is the exact GeoGuessr name used for searching.
- `mapId` is optional. If present, no search is needed.
- `aliases` are extra words that select this map.
- `weight` is only used by `random`.

Unknown names are searched automatically the first time. The resolved ID is saved in `config/map-cache.json`, so later commands are instant. You can delete that file or use **Clear cached IDs** in the overlay to force a fresh search.

### Wheel of Names map sync

The friend version embeds a copy of `config/maps.json` inside `wheel-standalone/geoguessr-wheel.user.js`.

After changing maps in your dashboard, rebuild it:

```powershell
npm run build:wheel
```

Then send the updated `wheel-standalone/geoguessr-wheel.user.js` to your friend and reinstall/update it in Tampermonkey.

## Files

```
config/maps.json                 <- edit this
config/map-cache.json            <- generated automatically
src/bridge.js                    <- local HTTP bridge + command queue
src/discord.js                   <- Discord bot + interaction handler
src/register.js                  <- registers the context-menu command
src/config.js                    <- .env + maps.json loading
src/parser.js                    <- command parsing and alias resolution
scripts/verify-maps.js           <- checks map names/IDs against GeoGuessr
scripts/lookup-map-ids.js        <- fills missing IDs from the community map directory
scripts/build-wheel-userscript.js <- rebuilds the standalone wheel script
wheel-standalone/                <- friend's no-bridge Tampermonkey version
editor/editor.html               <- browser Map Editor
userscript/geoguessr-party-autopick.user.js
setup.js                         <- interactive setup wizard
setup.bat / register.bat / start.bat
scripts/run-bridge.cmd           <- auto-start supervisor
scripts/start-hidden.vbs         <- hidden launcher
scripts/autostart.ps1            <- Task Scheduler install/remove/status
install-autostart.bat / uninstall-autostart.bat / autostart-status.bat
test/parser.test.js
test/bridge.test.js
test/wheel-standalone.test.js
```

## Map Editor

Start the bridge, then open:

```
http://127.0.0.1:8787/editor
```

You can also click **Maps** in the Tampermonkey overlay; it opens the editor with the bridge secret already filled in.

The editor lets you:

- edit the **shorthand**, **keywords/aliases**, **GeoGuessr search name**, **map ID/slug**, **default mode**, and weight
- click **Search** to search GeoGuessr using your open session, then **Use this** on the correct result
- click **Verify** for one map or **Verify all** for every map
- click **Test keywords** to check that every shorthand and alias resolves to the intended map
- see keyword conflicts at the top
- preview a command like `comp NM`
- click **Save changes** to write `config/maps.json`

Search needs the GeoGuessr party page open with the Tampermonkey script connected. Editing, saving, ID verification, and command preview work without it.

You can also pre-fill IDs from the community map directory:

```powershell
node scripts/lookup-map-ids.js --write
npm run verify-maps
```

The lookup only fills maps that do not already have an ID, and `verify-maps` confirms the IDs against GeoGuessr.

## How to check the map mapping

Run:

```powershell
npm run verify-maps
```

This checks every configured map:

- **OK** — the ID/slug was fetched from GeoGuessr and the name matches.
- **WILL SEARCH** — no ID yet; the first use will search by name.
- **MISSING** — no `geoguessrName` and no `mapId`; fill one in.
- **NAME MISMATCH** — the ID points to a different map; fix it.
- **FETCH ERROR** — the ID/slug is invalid or GeoGuessr is unreachable.

Preview exactly what one command will do:

```powershell
npm run verify-maps -- "comp NM"
```

It prints the matched shorthand, GeoGuessr name, configured ID, cached ID, and the actual GeoGuessr name.

In the overlay:

- **Resolve all maps** searches every map that has no ID yet and reports failures.
- Every apply shows `Map: ... | Mode: ...` in the overlay log.
- The Discord reply shows the same result.
- `config/map-cache.json` stores shorthand -> ID. Open `https://www.geoguessr.com/maps/<id>` to confirm a cached map.

## Manual testing

You can test the whole bridge without Discord:

Stop the auto-start task first if it is running (`uninstall-autostart.bat`), otherwise the port is already in use.

```powershell
# 1. Start the bridge
npm start

# 2. In another terminal, send a test command
$secret = (Get-Content .env | Select-String '^BRIDGE_SECRET=').ToString().Split('=')[1]
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8787/command `
  -Headers @{ 'X-Bridge-Secret' = $secret } `
  -ContentType 'application/json' `
  -Body '{"text":"comp NM","wait":true}'
```

Or use the input box in the **GG Autopick** overlay; it does not require Discord.

## Security notes

- `.env` contains your bot token and bridge secret. It is excluded by `.gitignore`. Do not share it.
- The bridge listens on `127.0.0.1` only and requires the shared secret.
- The Discord command only accepts your Discord user ID(s).
- The script never stores your GeoGuessr password or session cookie.
- No self-bot / user-account automation is used.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `BRIDGE_SECRET is missing` | Run `setup.bat`. |
| Port 8787 already in use | Another bridge copy is running. Run `autostart-status.bat`, or stop the other terminal. |
| `DISCORD_TOKEN is missing` | Run `setup.bat` and paste the bot token. |
| Command not in Discord Apps menu | Run `register.bat`, make sure **User Install** is enabled, and restart Discord. Global commands can take a few minutes to appear. |
| `GeoGuessr tab is not connected` | Run `autostart-status.bat`; if it is not running, run `install-autostart.bat` or `start.bat`. Check the overlay secret matches `.env`. |
| `You are not the party host` | Only the party host can change settings. |
| `Could not find "..."` | Put the exact GeoGuessr name in `geoguessrName`, or the map ID in `mapId`. |
| Chrome blocks localhost | Site settings for geoguessr.com -> Local network access -> Allow, then reload. |
| Wrong map chosen by search | Add the correct `mapId` to `config/maps.json` and clear the cache. |
| Changed `maps.json` but nothing changed | Click **Reload bridge config**, or restart the bridge (`uninstall-autostart.bat`, then `install-autostart.bat`, or use `start.bat`). |
| Need to see why the bot is crashing | Open `logs/bridge.log`. |

## License

MIT. Use at your own risk. GeoGuessr's internal API is unofficial and may change.
