# Gone Dark

A daily deduction game for Reddit. Every day a boat loses its lights and radio somewhere off a real coastline. Its engine still runs, and you get six sonar buoys to find it.

Each buoy hears the boat's engine as **Loud**, **Clear**, **Faint** or **Silent**, depending on how far away it is. Land blocks sound, so a buoy behind an island hears nothing. When you drop a buoy right on top of the boat, you get **Contact**.

Built on [Devvit Web](https://developers.reddit.com/) for Reddit's Game of the Day Hackathon (2026).

App page: [developers.reddit.com/apps/gone-dark-daily](https://developers.reddit.com/apps/gone-dark-daily)

## How to play

1. Open today's post (`Gone Dark #N · <place>`) and press **Start the search**.
2. The lit water on the chart is everywhere the boat could have reached since its last radio call.
3. Tap a lit square, then **Drop buoy**. The buoy reports what it hears:
   - **Contact**: the boat is right there. You found it.
   - **Loud**, **Clear** or **Faint**: the boat is near, middling or far (the distances in km are shown for that map).
   - **Silent**: the boat is far away, or an island blocks the sound.
4. Squares that no longer fit every reading go dark. Use the six buoys to narrow it down to one square and drop on it.
5. When you finish, see where everyone else dropped their buoys, how many buoys people needed, and this week's leaderboard. **Comment my result** replies to the pinned results comment from your account. **Streak flair** shows your streak next to your name in the subreddit.

A new boat goes dark every day at 00:02 UTC. Every puzzle can be solved in five buoys or fewer.

## How a day works

- At 00:02 UTC the app posts that day's search to the subreddit, as `Gone Dark #N · <place>`. Moderators can also post it from the subreddit menu.
- The place comes from 45 real straits, sounds and archipelagos, among them Gibraltar, Hormuz, the Øresund, Lombok, the Cook Strait and the Hebrides.
- The boat's last radio call and how long ago it was mark the water it could have reached, travelling by sea and never over land.
- Difficulty follows the week: calm seas on Monday and Tuesday, rough seas at the weekend.
- Every puzzle is checked before it is posted. A solver must be able to find the boat in five buoys wherever it is, so a search is never left to luck. The buoys the solver needed are shown at the end as the "expert" score.

## The community side

- Once you finish, you can see **everyone's buoys** on the chart: a heatmap of how the subreddit searched that day.
- A histogram shows how many buoys people needed, and where you stand.
- Each post has one pinned **results comment** from the app. **Comment my result** adds your spoiler-free line (`🔈 🔉 🔊 🎯`) as a reply to it, and only when you press it, so the comments stay a conversation instead of a wall of scores.
- Streaks count the days in a row you find the boat. **Streak flair** is its own button: it sets your streak as user flair in the subreddit, and nothing else does.
- A **weekly leaderboard** for the subreddit (Redis sorted set): each boat found scores 7 minus the buoys used.
- Every night the app comments a **recap** of yesterday's search on yesterday's post: how many searched, how many found it, and where the expert's buoys went.
- A **Join** button subscribes you to the subreddit, so tomorrow's boat lands in your feed. The result card also names tomorrow's place and sea state.

## Feel

- Every buoy pings. The echo comes back sooner and louder the nearer the engine, a Silent buoy pings into nothing, and Contact plays a short chime. The sounds are synthesised with Web Audio, so there is nothing extra to download. The speaker button mutes them on this device.
- A ring sweeps out from each new buoy to the edge of what it heard, ruled-out water fades to hatching, and Contact bursts around the boat. Phones that support it buzz on Contact. Reduced-motion settings turn the animation off.

## Devvit Journeys

Each search is one journey: `Journey.Start` when the first buoy goes in the water, `Journey.Progress` after every buoy, and `Journey.End` with `win` and `score` (7 minus the buoys used, 0 when lost). `App.Ready` fires when the chart is on screen, and taps after the search (comment, flair, join, heatmap) are interactions. Express serves the `@devvit/analytics` router at `/api/telemetry`; Hono serves the rest. Reddit drops the events until it approves the journey map.

## Data

Per-player keys (plays, streaks, the Join flag) expire 30 days after the player's last visit, and weekly leaderboards after two weeks, as the Devvit Rules recommend.

## Develop

Requires Node 24.18 or newer.

```bash
npm install
npm run test:unit      # game rules
npm run dev:local      # play in a plain browser against a local mock: http://localhost:5199/game.html?day=3&crowd=1
npm run dev            # playtest on Reddit (needs `npm run login` first)
npm run deploy         # type check, lint, upload
```

`npm run build:regions` rebuilds `src/server/data/regions.json` from Natural Earth. Download `ne_10m_land.geojson` and `ne_10m_minor_islands.geojson` into `.geodata/` first.

## Layout

```
src/shared/engine.ts     rules: bands, line of sight, reach by sea, solver, daily puzzle
src/server/core/game.ts  Redis state, daily posts, streaks, comments
src/client/game.tsx      the search (expanded view)
src/client/splash.tsx    the card in the feed (inline view)
src/client/chart.tsx     the SVG chart
scripts/                 region list and grid builder
tests/                   node:test suite
```

## Credits

Coastlines: [Natural Earth](https://www.naturalearthdata.com/), public domain.
