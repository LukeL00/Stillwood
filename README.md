# Stillwood

Grow a quiet forest, one focus session at a time.

Stillwood is a focus timer. Plant a seed, put your phone down, and a tree grows while you work. Finish the session and the tree joins your forest and you earn coins. Give up and the tree withers. Switching apps or locking your screen is fine: the timer keeps going.

**Open and install:** https://lukel00.github.io/Stillwood/

## Install it as an app

- **iPhone (Safari):** open the link, tap the Share button, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap the ⋮ menu, then **Install app** (or **Add to Home screen**).
- **Desktop (Chrome / Edge):** click the install icon in the address bar.

Once it's installed, Stillwood opens full screen and works offline.

## Features

- Focus timer with a draggable ring (10–120 min), preset lengths, and custom lengths from 1 to 180 minutes
- Stopwatch mode: count up from zero, tap Stop whenever you're done, and that time is saved (1 min minimum, stops itself at 3 hours)
- Pause and resume, and a 10-second cancel window. Switching apps or locking your screen never kills the tree; the timer keeps running
- 12 tree species, each growing through five stages (seed → mature), plus a withered state
- Coins: 1 per minute you complete, plus a 20% bonus for sessions of 60 minutes or more
- Shop for trees and forest decorations, with a full coin history
- 3D-style forest by day, week, month or year; tap a tree to see its session
- Compare: today vs yesterday, this week vs last week, or this month vs last month, at the same point in time, running-total chart, last 8 weeks or months, filterable by tag such as Study
- Tap any bar (or the running-total chart) to see the exact time for that hour, day, week or month, with a breakdown by tag
- Daily goal ring and streaks (pick the goal, from 5 minutes in 5-minute steps, and which tag counts), streak freezes from the Shop (changing the goal or its tag counts from today, so past days keep the goal they had), and a "streak at risk" banner in the evening
- Rewards: rare Golden and Aurora trees, a daily chest on your first session, and 1.5× coins for starting another session within 10 minutes
- 19 awards with coin rewards, a tree album with silhouettes for species you haven't grown, and two trees you can only earn (Ancient Oak, Starlight Pine)
- Forest levels by total hours, unlocking new scenery: Meadow, Lakeside, Rolling Hills, Mountain Valley, Northern Lights
- Personal-best alerts, a weekly recap (pops up on Sunday evening or next time you open it), and shareable forest and weekly images
- Monthly Wrapped (Stats → Monthly Wrapped): a swipeable story of any month, with its trees, total time, best day, top tags, time of day and a shareable image. It's worked out on your phone, and last month's is announced on the timer screen
- Edit any session (tap its tree, then Edit): change its tag, shorten it if you forgot to stop, or delete it
- Add a session by hand (Forest → Add session) for things done away from your phone, such as swimming. It earns normal coins, but no chest, rare tree or combo
- Switch tags while the timer runs: tap the tag at the top to turn one off or swap it for another. Each tag only gets the time it was on
- Two tags at once, for things like listening to a language while exercising: each tag gets the full time, totals, coins and streaks count it once
- Daily and weekly goals for individual tags, shown on the timer screen, with a 7-day and 5-week record in Stats. Changing a goal never re-judges past days
- Screen-free tags: lock your phone or stay in Stillwood, but using another app for more than 15 seconds withers the tree. Uses Chrome's idle detection to tell a locked phone from another app, and asks you when it can't tell
- Export time per skill or every session as a CSV spreadsheet for any period, or copy a text summary (Stats → Export)
- Statistics: period totals and trends, bar charts, tag and tree breakdowns, calendar history, all-time records
- Tags with colours you choose (16 swatches or any custom colour); new tags pick an unused colour
- Christmas theme: falling snow, decorated trees, presents, snowy forest and festive colours. Auto mode turns it on through December and off after 6 January (Settings → Appearance)
- Seasonal shop items: Christmas Fir tree, Snowman and Gift Pile decorations
- Transitions throughout, which switch off when your phone asks for reduced motion
- Ambient sounds (rain, stream, wind), haptics, light/dark theme, backup and restore
- Restoring a backup can merge it with what's on the phone or replace everything
- Warns you if the device stops saving, and keeps a copy of the last good save
- Sessions with more than one tag show the time for each tag when they end

## Your data and GitHub backup

Your data is saved on your device. To keep it safe and sync it between devices, turn on **Settings → Backup and sync → Connect GitHub backup**:

1. Create a **private** repo, e.g. `stillwood-data`.
2. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new). Under **Repository access**, choose *Only select repositories* and pick that repo. Under **Repository permissions**, set **Contents** to *Read and write*.
3. Paste the repo name and token into Stillwood.

After that, Stillwood writes `stillwood-backup.json` to the repo about 15 seconds after any change, when you leave the app, and when you open it. Each device you connect merges its sessions with the backup, so your forest is the same everywhere. **Reset all data** clears the backup too. The token is stored only on the device you enter it on and is never written into the backup. Stillwood refuses to use a public repo.

## Project layout

```
src/            source files (edit these)
  shell.html    page skeleton
  style.css     styles
  fx.js, fx.css shared motion layer (sheets, rolling numbers, coin arcs, tab slides)
  trees.js      original SVG tree and decoration art
  app.js        app logic
  icon.svg      app icon source
index.html      built single-file app (generated by build.sh)
manifest.webmanifest, sw.js, icons/   install and offline support
```

## Development

```bash
./build.sh                      # rebuild index.html from src/
python3 -m http.server 8000     # then open http://localhost:8000
```

`build.sh` also stamps a new `VERSION` into `sw.js`, so installed copies pick up each release by themselves: the app fetches it when opened and switches over next time it's in the background.
