// Devvit Journeys: one journey per search, from the first buoy to Contact or the sixth buoy.
// Every event follows a committed tap, never a page view (Journeys guidelines).
// Reddit drops these events until it approves the app's journey map, so they never block play.
import { telemetry } from '@devvit/analytics/client/reddit';
import { LOCAL } from './api';

const send = (fire: () => Promise<unknown>): void => {
  if (LOCAL) return;
  try {
    fire().catch((error: unknown) =>
      console.warn('Gone Dark: journey event failed', error)
    );
  } catch (error) {
    console.warn('Gone Dark: journey event failed', error);
  }
};

export const journeys = {
  /** The chart is on screen and can be tapped. */
  ready: () => send(() => telemetry.appReady()),
  /** The first buoy of the day went in the water: the search has begun. */
  start: () => send(() => telemetry.startJourney()),
  /** A buoy reported back; `used` of `max` buoys are in the water. */
  buoy: (used: number, max: number) =>
    send(() =>
      telemetry.progress({ progress: Math.min(1, used / max), action: 'buoy' })
    ),
  /** Contact, or the last buoy heard nothing. Score: 7 minus buoys used, 0 when lost. */
  end: (won: boolean, score: number) =>
    send(() =>
      telemetry.endJourney({ complete: true, game: { win: won, score } })
    ),
  /** Taps after the search: comment, flair, join, the crowd heatmap. */
  action: (action: 'comment' | 'flair' | 'join' | 'heatmap') =>
    send(() => telemetry.interaction({ action })),
};
