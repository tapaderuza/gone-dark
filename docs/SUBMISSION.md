# Gone Dark — Devpost submission (English)

Paste these sections into the Devpost project page. Edit anything you want in your own words.

## Links

- App listing: https://developers.reddit.com/apps/gone-dark-daily
- Demo post: https://www.reddit.com/r/gone_dark_daily_dev/comments/1y4sy1s/
- Code: https://github.com/tapaderuza/gone-dark
- Video (optional, under 1 minute): YouTube link

## Tagline

Every day a boat goes dark off a real coastline with people aboard. Six sonar buoys. The whole subreddit searches to bring them home.

## Inspiration

Picture a small fishing boat at night. The battery dies: no lights, and the radio fades in the middle of a sentence. The engine still runs, and the skipper's last words were "Engine is fine, three aboard, all well." Somewhere a lifeboat crew is looking at a chart and asking one question: where can they be by now?

I love deduction puzzles where every clue shrinks the map, and I wanted one where real geography does the work and where the puzzle has someone at the end of it. So every day's boat has a name and a crew, and finding it means bringing them home. The crews are fictional and every story ends with everyone safe. The search is a two-minute daily puzzle with real coastlines and real distances, plus one rule that makes the map matter: land blocks sound.

On Reddit the search is something a community does together. The first person to reach the boat is named in the recap, everyone sees where the others dropped their buoys, and the subreddit keeps count of how many crews it has brought home.

## What it does

- Every day at 00:02 UTC a new post appears, like `Gone Dark #N · The Hebrides · the Kittiwake has gone dark, 3 aboard and a dog`. The place is one of 45 real straits, sounds and archipelagos.
- Each day's boat has a name, a skipper and a crew (fishing and leisure craft only, all fictional), and the skipper's last radio call opens the search.
- The boat's last radio call and how long ago it was light up the water it could have reached, by sea only.
- Tap a square and drop a buoy. The buoy hears the engine as Loud, Clear, Faint or Silent, with the distances in km for that map. Squares that no longer fit the readings are ruled out on the chart.
- Land blocks sound, so a buoy behind an island hears Silent. That puts the straits and islands into the logic.
- You get six buoys. Drop one right on the boat for Contact: its lights come back on and the crew heads home. Run out of buoys and a lifeboat finds them at first light, so nobody is ever lost.
- When you finish, you see where the whole subreddit dropped its buoys as a heatmap. You also get a histogram of how many buoys people needed, your streak, the weekly leaderboard and the expert solver's count for the day.
- Each post has one pinned results comment from the app. "Post my result" adds a spoiler-free reply (`🔈 🔉 🔊 🎯`) under it, only when you press it, and sets your flair to the crews you have brought home and your streak (`🛟 12 crews home · 🔊 streak 4 · best 9`). The rest of the comments stay free for talking about how people read the buoys.
- Every night the app posts a recap on yesterday's post: how many searched, how many found the boat, where it was, who reached the crew first, and how many crews the subreddit has brought home so far.
- A Join button subscribes you, so tomorrow's boat shows up in your feed.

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

## Challenges

- Making geography matter without making it unfair. Line of sight plus reach by sea gave the coastlines a real role, and the solver check keeps every day solvable.
- Real data is messy: open polygon rings, tiny islets and lakes. The grid builder keeps only the largest connected stretch of sea as playable water.

## Why the crew matters

A daily puzzle needs a reason to come back. In Gone Dark that reason is a small story: a new boat, a new skipper and a crew waiting in the dark every day. The numbers that follow (first to reach them, crews brought home) turn a solo puzzle into something the subreddit does together.

## What's next

- Harder weekend modes: a boat that keeps drifting with the current, and fog that shortens buoy range.
- Devvit Journeys, so completions and streaks show in Reddit's Games tab.

## Testing instructions for judges

The demo community is private and has devvit-dev-bot installed. Open the demo post and press "Start the search". The first search shows a hint on the chart. Tap any lit square, then "Drop buoy". The panel tells you what the buoy heard and how many squares still fit. Finish a search to see the heatmap, the histogram and the leaderboard on the result card.

## Video script (under 60 s)

1. 0–6 s: black screen, the skipper's last call as text, typed out: "Lights are out and the radio is going. Engine is fine. 3 aboard, all well." Then the feed card with its sonar pulse: "The Kittiwake has gone dark."
2. 6–14 s: open the search. The lit water and the last call. "They can only be where they could sail to."
3. 14–32 s: drop three buoys: Faint, Loud, then Silent behind an island. The ruled-out squares fade. "Land blocks sound."
4. 32–42 s: Contact. The boat's lights come back on. "The Kittiwake is safe. Callum and the crew are heading home."
5. 42–54 s: the result card: first to reach them, crews brought home, then "Everyone's buoys": the subreddit's heatmap. "A new crew every day. Bring them home together."
6. 54–58 s: title card, "Gone Dark · daily on Reddit".

Record the skipper's name and boat from the real day you film, so the video matches the demo post.
