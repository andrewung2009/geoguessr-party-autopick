# Wheel of Names standalone version

This folder is the **friend / wheel host** version. It does not use Discord, Node.js, the local bridge, or `.env`.

Everything runs in one browser on the friend's PC with Tampermonkey.

## What it does

It works with all three layouts:

- one wheel containing full commands such as `ACW NM`
- two separate wheel links in separate tabs
- one multi-wheel link with both wheels on the same page

The two separate-link flow is unchanged. On a multi-wheel page the panel shows `Multi-wheel link: 2 wheels`, and the script reads both wheels' results.

Your wheels:

- Maps only: `https://wheelofnames.com/mdj-r8h`
- Modes only: `https://wheelofnames.com/hru-dqk`
- Maps + Modes + Blink in one link: `https://wheelofnames.com/csj-xvn`

The script keeps the last map result and last mode result, then combines them.

Example:

1. Spin the **GeoGuessr maps** wheel. It lands on `ACW`.
2. Spin the **GeoGuessr Modes** wheel. It lands on `NM`.
3. The panel shows `Map: ACW` and `Mode: NM`.
4. Both results apply automatically.

No right-clicking in Discord. No relay. No port forwarding.

If the maps wheel lands on **Random country**, the script picks from the **117 GeoGuessr Explorer country maps** in `config/countries.json`, uses the official Explorer slug, and applies it automatically. Normal map entries such as ACW, AARW, comp, and ASW are not part of this list.

Refresh the Explorer list with:

```powershell
npm run build:countries
```

Then rebuild the userscript with `npm run build:wheel`.

Press **Clear** between rounds if you want to drop the previous map and mode.

### Chat announcement

When the host starts the game, the script sends one message to the GeoGuessr in-game chat:

```
Map: A Community World | Mode: NMPZ
```

It reads the party's final game settings at start time, so locked defaults and Blink are reported correctly. The message is posted to the party chat immediately when the game starts; if the party chat is unavailable, it uses the in-game chat as soon as GeoGuessr confirms that topic. Only the party owner's browser sends the message, so the other players' copies of the script do not duplicate it.

The small status badge in the party lobby has a **Chat: on/off** button. Click it to disable or re-enable the announcement. It is on by default.

### Announcement diagnostics

The badge also has a **Log: on/off** button. When it is on, the script writes `[GG Wheel] announce ...` lines to the browser console. If the local bridge happens to be running on `127.0.0.1:8787`, the same entries are posted to it and appear in `logs/bridge.log` as `[announce] ... source="wheel"`. If no bridge is running, the post is ignored silently.

The useful stages are:

- `boot` — the userscript loaded on the party/game page
- `game-started` — the host started a game and the message was built
- `chat-subscribed` — GeoGuessr confirmed the in-game chat topic
- `sent` — the message went out
- `skipped` with `reason="not-host"`, `reason="no-message"`, `reason="claimed-by-other"`, or `reason="socket-closed"`

## Files

```
wheel-standalone/
  geoguessr-wheel.user.js          <- install this in Tampermonkey
  geoguessr-wheel.template.js      <- source template, do not install
  README.md
```

The user's own PC version stays in the repository root:

```
src/                               Discord bot + local bridge
config/                            maps and cache
userscript/                        bridge userscript for the host
setup.bat / register.bat / start.bat
install-autostart.bat
```

The two versions are separate. The friend only needs `wheel-standalone/geoguessr-wheel.user.js`.

## One link with both wheels

Wheel of Names supports multiple wheels on one page, and the script works with that too.

1. Open `https://wheelofnames.com/mdj-r8h`.
2. Click **Copy this wheel** to make an editable copy.
3. Click **Add wheel**.
4. Select **Wheel 2** and replace its entries with:
   ```
   Move
   NM
   NMPZ
   Blink
   MOVEbarr
   NMbarr
   NMPZbarr
   ```
5. Rename Wheel 2 to `GeoGuessr Modes`.
6. Click **Save**, then **Share**, and send the new single link.

The friend then opens one Wheel of Names tab instead of two. Spin the map wheel and the mode wheel one at a time; each result applies automatically.

On a multi-wheel page the Autopick panel sits at the bottom-left, so it does not cover **Spin all wheels** or the right-side editor controls. It can be collapsed with **−** and expanded with **+**.

**Spin all wheels** is supported: the script reads every winner shown in the dialog and processes the map and mode separately. Spinning the wheels individually also works.

### Conditions block

The panel shows exactly what the wheel result means:

```
Map: 50/50
Full: A 50/50 World (NMPZ)
Default: NMPZ | Wheel: NM
Final: NMPZ
Why: Map default NMPZ is locked; wheel NM ignored
Aliases: 50 50, 5050, fifty fifty
```

So `50/50 NM` still applies **NMPZ**. The map's locked default wins.

Forced entries override the lock:

```
Map: 50/50
Full: A 50/50 World (NMPZ)
Default: NMPZ | Wheel: MOVEbarr
Final: MOVEbarr
Why: Forced MOVEbarr overrides locked map default NMPZ
Aliases: 50 50, 5050, fifty fifty
```

Blink shows:

```
Map: 50/50
Full: A 50/50 World (NMPZ)
Default: NMPZ | Wheel: Blink (0.1s)
Final: NMPZ
Why: Map default NMPZ is locked; wheel Blink (0.1s) ignored
Aliases: 50 50, 5050, fifty fifty
```

Blink sets both players’ blink timer to **0.1 seconds** and forces NMPZ. Selecting `Move`, `NM`, or `NMPZ` turns blink mode off.

### Copying a shared multi-wheel link

Wheel of Names does not show its own **Copy this wheel** button on multi-wheel shared pages. The script adds **Copy wheel** to the Autopick panel.

1. Open the shared multi-wheel link.
2. If the panel is collapsed, expand it with **+**.
3. Check the panel shows `Maps: 47 | cfg: ...`.
4. Click **Copy wheel**.
5. The panel verifies how many wheels are loaded. If it says `Only 1 of 2 wheels loaded`, refresh and try again.
6. A new editor tab opens with both wheels copied.
7. Use **Save** or **Share** in that editor tab.

The editor panel reports `Wheel copied: 2 wheels` when both are present.

The original shared link stays open and unchanged.

## Friend setup

1. Install Tampermonkey in Chrome, Edge, or Firefox.
2. Open `wheel-standalone/geoguessr-wheel.user.js`.
3. Tampermonkey opens the install page. Click **Install**.
4. Open the GeoGuessr party lobby in one tab:
   `https://www.geoguessr.com/party/lobby/...`
5. Open both wheel tabs in the same browser:
   - `https://wheelofnames.com/mdj-r8h`
   - `https://wheelofnames.com/hru-dqk`
6. Spin the maps wheel, then the modes wheel.
7. The **Wheel Autopick** panel shows the selected Map and Mode.
8. Each result applies to GeoGuessr automatically.

The friend must be the party host. The map and mode wheels can be in either order; the panel combines the latest result from each.

## Commands

The wheel entries use the same format as the Discord commands:

```
<map> [mode]
```

Examples:

- `ACW NM`
- `Malaysia Move`
- `ER NMPZ`
- `Malaysia Blink`
- `comp NM`
- `AMW` (uses the map's default mode)
- `random NM` (weighted random map from the embedded map list)

Modes:

- `move` / `moving`
- `nm` / `no move`
- `nmpz`
- `blink` / `blink mode` → 0.1s blink for both players + NMPZ; Move/NM/NMPZ turn it off
- `MOVEbarr` → Move, always, even over a locked map default
- `NMbarr` → NM, always, even over a locked map default
- `NMPZbarr` → NMPZ, always, even over a locked map default

Map shorthands and aliases come from the user's dashboard (`config/maps.json`). If a wheel entry is not configured, the script searches GeoGuessr by that name.

Use **Clear** in the panel to reset the selected map and mode before a new round.

## Updating the map list

The wheel script contains embedded copies of `config/maps.json` and `config/countries.json`.

After changing maps in the dashboard, the repository owner runs:

```powershell
npm run build:wheel
```

After refreshing the Explorer country list, runs:

```powershell
npm run build:countries
npm run build:wheel
```

Then sends the new `wheel-standalone/geoguessr-wheel.user.js` to the friend, who reinstalls or updates it in Tampermonkey.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Panel says **Open the GeoGuessr party lobby** | Open the party lobby tab in the same browser. |
| Auto-apply says **No response** | The party tab is closed, not on `/party/lobby`, or the script is not installed there. |
| **You are not the party host** | Only the host can change party settings. |
| Wrong map chosen | Add the correct `mapId` in `config/maps.json`, rebuild, and reinstall. |
| Wheel result not detected | Type the command into the panel manually. |
| Command expired | Spin the wheel again. |
| Both Autopick panels appear | Uninstall the root `userscript/geoguessr-party-autopick.user.js` in the friend's browser. Use only this standalone script. |

## Security

- The script runs only on `geoguessr.com` and `wheelofnames.com`.
- It uses the friend's existing GeoGuessr browser session.
- No passwords or cookies are stored.
- No local bridge is exposed.
- No third-party relay is used.
