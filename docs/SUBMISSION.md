# Gone Dark — Devpost submission (English)

Paste these sections into the Devpost project page. Edit anything you want in your own words.

## Links

- App listing: https://developers.reddit.com/apps/gone-dark-daily
- Demo post: https://www.reddit.com/r/gone_dark_daily_dev/comments/1y4sy1s/
- Code: https://github.com/tapaderuza/gone-dark
- Video (optional, under 1 minute): YouTube link

## Tagline

A boat went dark off a real coastline. Six sonar buoys. One search a day, together.

## Inspiration

I love deduction puzzles where every clue shrinks the map, and I wanted one where real geography does the work. Picture a fishing boat whose lights and radio fail at night. Its engine still runs, so you can hear it, but nobody can see it. You know where its last call came from and how fast it can go. Now find it. I wanted that feeling as a two-minute daily puzzle with real coastlines and real distances, plus one rule that makes the map matter: land blocks sound.

## What it does

- Every day at 00:02 UTC a new post appears, like `Gone Dark #N · Strait of Gibraltar`. The place is one of 45 real straits, sounds and archipelagos.
- The boat's last radio call and how long ago it was light up the water it could have reached, by sea only.
- Tap a square and drop a buoy. The buoy hears the engine as Loud, Clear, Faint or Silent, with the distances in km for that map. Squares that no longer fit the readings are ruled out on the chart.
- Land blocks sound, so a buoy behind an island hears Silent. That puts the straits and islands into the logic.
- You get six buoys. Drop one right on the boat for Contact.
- When you finish, you see where the whole subreddit dropped its buoys as a heatmap. You also get a histogram of how many buoys people needed, your streak, the weekly leaderboard and the expert solver's count for the day.
- Each post has one pinned results comment from the app. "Comment my result" adds a spoiler-free reply (`🔈 🔉 🔊 🎯`) under it from your account, only when you press it, and the button says so. The rest of the comments stay free for talking about how people read the buoys.
- "Streak flair" is a separate button that shows your streak next to your name in the subreddit.
- Every night the app posts a recap on yesterday's post: how many searched, how many found the boat and where it was.
- A Join button subscribes you, so tomorrow's boat shows up in your feed, and the result card names tomorrow's place and sea state.
- Every buoy pings, and the echo comes back sooner and louder the nearer the engine. Contact plays a chime and, on phones, a short buzz. A ring sweeps out from each buoy and the ruled-out water fades away. A speaker button mutes it all.

## How I built it

- Devvit Web with React 19 and Tailwind in two entry points. One is an inline card in the feed and the other is the expanded search. The server runs on Hono, with Redis for state and the scheduler for the daily post.
- A build script turns Natural Earth 1:10m coastlines (public domain) into 12×16 sea grids: polygon clipping, point-in-polygon sampling and Douglas–Peucker simplification.
- The rules live in one pure TypeScript module that the server and the client share:
  - distance bands;
  - line of sight across the grid;
  - reach by sea, with Dijkstra and no squeezing between land cells;
  - a greedy expert solver that picks the buoy leaving the fewest possible squares.
- Puzzles are deterministic per day and checked before posting: the solver must find the boat in five buoys wherever it is, so no day comes down to luck.
- The boat's position never reaches the client until you finish, and the server judges every buoy.
- Sounds are synthesised with Web Audio, so there are no audio files to download.
- Devvit Journeys: one journey per search, from the first buoy to Contact, with progress per buoy and the score at the end.
- Per-player data expires 30 days after the last visit, following the Devvit Rules.

## Challenges

- Making geography matter without making it unfair. Line of sight plus reach by sea gave the coastlines a real role, and the solver check keeps every day solvable.
- Real data is messy: open polygon rings, tiny islets and lakes. The grid builder keeps only the largest connected stretch of sea as playable water.

## What's next

- Harder weekend modes: a boat that keeps drifting with the current, and fog that shortens buoy range.
- Get the journey map approved, so completions and streaks show in Reddit's Games tab.

## Testing instructions for judges

The demo community is private and has devvit-dev-bot installed. Open the demo post and press "Start the search". The first search shows a hint on the chart. Tap any lit square, then "Drop buoy". The panel tells you what the buoy heard and how many squares still fit. Finish a search to see the heatmap ("Everyone's buoys"), the histogram and the weekly leaderboard on the result card. Sound is on by default; the speaker button in the header mutes it.

## Video script (under 60 s)

1. 0–5 s: the feed card with its sonar pulse. On screen: "A boat just went dark."
2. 5–15 s: open the search. The lit water and the last call. "It can only be where it could sail to."
3. 15–35 s: drop three buoys: Faint, Loud, then Silent behind an island. The ruled-out squares fade. "Land blocks sound."
4. 35–45 s: Contact. The boat appears.
5. 45–55 s: the result card, then "Everyone's buoys": the subreddit's heatmap. "A new boat every day. Search it together."
6. 55–58 s: title card, "Gone Dark · daily on Reddit".
