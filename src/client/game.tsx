import './index.css';

import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameState } from '../shared/api';
import {
  BAND_LIMITS,
  BAND_NAMES,
  BAND_SYMBOLS,
  SEA_STATE_NAMES,
  bandRangeKm,
  candidates,
  isSea,
  reachable,
  type Band,
  type Drop,
} from '../shared/engine';
import {
  askLogin,
  dropAt,
  isError,
  joinSubreddit,
  loadState,
  shareResult,
  toast,
  wearFlair,
} from './api';
import { BAND_COLORS, Chart, cellLabel } from './chart';
import { journeys } from './journeys';
import {
  buzz,
  isMuted,
  playLost,
  playReading,
  playSplash,
  primeAudio,
  setMuted,
} from './sound';

const INTRO_KEY = 'gd:intro-seen';
const introSeen = (): boolean => {
  try {
    return window.localStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
};
const markIntroSeen = (): void => {
  try {
    window.localStorage.setItem(INTRO_KEY, '1');
  } catch {
    // ignore
  }
};

const km = (cells: number, cellKm: number) => Math.round(cells * cellKm);

const reading = (
  band: Band,
  cellKm: number
): { title: string; detail: string } => {
  if (band === 0) return { title: 'Contact', detail: 'Right under the buoy.' };
  if (band === 4)
    return {
      title: 'Silent',
      detail: `Farther than ${km(BAND_LIMITS[2], cellKm)} km, or land is in the way.`,
    };
  if (band === 1)
    return {
      title: 'Loud',
      detail: `Within ${km(BAND_LIMITS[0], cellKm)} km.`,
    };
  const r = bandRangeKm(band, cellKm)!;
  return { title: BAND_NAMES[band], detail: `${r[0]}–${r[1]} km away.` };
};

const useCountdown = (iso: string): string => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(iso).getTime() - now);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const Dot = ({
  color,
  hollow = false,
}: {
  color: string;
  hollow?: boolean;
}) => (
  <span
    aria-hidden
    className="inline-block h-3 w-3 shrink-0 rounded-full align-[-1px]"
    style={hollow ? { border: `2px solid ${color}` } : { background: color }}
  />
);

const BuoyTally = ({ drops, max }: { drops: readonly Drop[]; max: number }) => (
  <div
    className="flex items-center gap-1.5"
    aria-label={`${max - drops.length} of ${max} buoys left`}
  >
    {Array.from({ length: max }, (_, i) => {
      const d = drops[i];
      return d ? (
        <Dot key={i} color={BAND_COLORS[d.band]} />
      ) : (
        <Dot key={i} color="#5b7180" hollow />
      );
    })}
  </div>
);

const Help = ({
  cellKm,
  first,
  onClose,
}: {
  cellKm: number;
  first: boolean;
  onClose: () => void;
}) => (
  <div
    className="absolute inset-0 z-20 flex items-end bg-ink/75 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="help-title"
  >
    <div className="w-full rounded-t-2xl border-t border-white/10 bg-panel px-5 pb-5 pt-4">
      <h2 id="help-title" className="text-[19px] font-semibold">
        A boat has gone dark
      </h2>
      <p className="mt-1 text-[14px] leading-snug text-muted">
        Its lights and radio failed after its last call{' '}
        <span className="text-amber">⊕</span>, but the engine still runs. You
        have six sonar buoys to find the crew.
      </p>
      <table className="mt-3 w-full text-[14px]">
        <tbody>
          <tr>
            <td className="w-6 py-1">
              <span className="inline-block h-3 w-3 rounded-[3px] bg-lit" />
            </td>
            <td>Lit water: where it can be by now.</td>
          </tr>
          <tr>
            <td className="py-1">
              <Dot color={BAND_COLORS[1]} />
            </td>
            <td>
              <b>Loud</b> · within {km(BAND_LIMITS[0], cellKm)} km
            </td>
          </tr>
          <tr>
            <td className="py-1">
              <Dot color={BAND_COLORS[2]} />
            </td>
            <td>
              <b>Clear</b> · {km(BAND_LIMITS[0], cellKm)}–
              {km(BAND_LIMITS[1], cellKm)} km
            </td>
          </tr>
          <tr>
            <td className="py-1">
              <Dot color={BAND_COLORS[3]} />
            </td>
            <td>
              <b>Faint</b> · {km(BAND_LIMITS[1], cellKm)}–
              {km(BAND_LIMITS[2], cellKm)} km
            </td>
          </tr>
          <tr>
            <td className="py-1">
              <Dot color={BAND_COLORS[4]} />
            </td>
            <td>
              <b>Silent</b> · farther,{' '}
              <span className="text-amber">or land blocks the sound</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-[13px] text-muted">
        Drop a buoy right on the boat for <b className="text-text">Contact</b>.
        One square ≈ {Math.round(cellKm)} km.
      </p>
      <p className="mt-1 text-[11px] text-muted/80">
        Real coastlines from Natural Earth (public domain). New boat every day
        at 00:02 UTC.
      </p>
      <button
        onClick={onClose}
        className="mt-4 h-12 w-full rounded-xl bg-amber text-[16px] font-semibold text-ink active:scale-[0.99]"
      >
        {first ? 'Start the search' : 'Back to the chart'}
      </button>
    </div>
  </div>
);

const Result = ({
  gs,
  showHeat,
  onToggleHeat,
  onShare,
  sharing,
  onFlair,
  flairing,
  onJoin,
  joining,
}: {
  gs: GameState;
  showHeat: boolean;
  onToggleHeat: () => void;
  onShare: () => void;
  sharing: boolean;
  onFlair: () => void;
  flairing: boolean;
  onJoin: () => void;
  joining: boolean;
}) => {
  const [tab, setTab] = useState<'today' | 'week'>('today');
  const won = gs.status === 'won';
  const n = gs.drops.length;
  const c = gs.community;
  const finished = c.won + c.lost;
  const bars = [
    ...[1, 2, 3, 4, 5, 6].map((k) => ({
      label: String(k),
      count: c.wins[k] ?? 0,
      mine: won && k === n,
    })),
    { label: '✕', count: c.lost, mine: !won },
  ];
  const max = Math.max(1, ...bars.map((b) => b.count));
  const needMore = c.lost + c.wins.slice(n + 1).reduce((a, b) => a + b, 0);
  const pct =
    won && finished > 1 ? Math.round((100 * needMore) / finished) : null;
  const countdown = useCountdown(gs.nextAt);
  const ship = gs.ship === null ? '' : cellLabel(gs.ship);
  const symbols = gs.drops.map((d) => BAND_SYMBOLS[d.band]).join(' ');
  const who = gs.username ? `u/${gs.username}` : 'you';
  const board = gs.leaderboard;
  const myRank = board
    ? board.top.findIndex((r) => r.name === gs.username) + 1
    : 0;

  return (
    <section
      className="border-t border-white/10 bg-panel px-4 pb-3 pt-2.5 landscape:md:flex landscape:md:w-[24rem] landscape:md:shrink-0 landscape:md:flex-col landscape:md:justify-center landscape:md:overflow-y-auto landscape:md:border-l landscape:md:border-t-0"
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          className={`text-[20px] font-bold uppercase tracking-[0.12em] ${won ? 'text-text' : 'text-loud'}`}
        >
          {won ? 'Contact' : 'Lost contact'}
        </h2>
        <span className="label">
          Streak {gs.streak.current} · best {gs.streak.best}
        </span>
      </div>
      <p className="text-[13px] leading-snug text-muted">
        {won
          ? `Found at ${ship} with ${n} buoy${n > 1 ? 's' : ''}.`
          : `It was drifting at ${ship}.`}{' '}
        The expert needed {gs.par}.
        {pct !== null && ` ${pct}% of searchers needed more.`}
      </p>

      <div className="mt-2 flex gap-1 text-[12px] font-semibold" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'today'}
          onClick={() => setTab('today')}
          className={`rounded-full px-3 py-1 ${tab === 'today' ? 'bg-white/15 text-text' : 'text-muted'}`}
        >
          Today · {c.players.toLocaleString('en-US')} searched
        </button>
        {board && (
          <button
            role="tab"
            aria-selected={tab === 'week'}
            onClick={() => setTab('week')}
            className={`rounded-full px-3 py-1 ${tab === 'week' ? 'bg-white/15 text-text' : 'text-muted'}`}
          >
            This week{myRank ? ` · you #${myRank}` : ''}
          </button>
        )}
      </div>
      <div className="mt-1 h-[4.5rem]" role="tabpanel">
        {tab === 'week' && board ? (
          <ol className="grid h-full grid-cols-1 content-start gap-y-0.5 overflow-hidden text-[13px]">
            {board.top.slice(0, 3).map((r, i) => (
              <li key={r.name} className="flex justify-between">
                <span
                  className={`truncate ${r.name === gs.username ? 'text-amber' : ''}`}
                >
                  {i + 1}. u/{r.name}
                </span>
                <span className="font-mono text-muted">{r.points}</span>
              </li>
            ))}
            {!myRank && (
              <li className="flex justify-between text-amber">
                <span>you</span>
                <span className="font-mono">{board.mine}</span>
              </li>
            )}
          </ol>
        ) : (
          <div
            className="flex h-full items-end gap-1.5"
            role="img"
            aria-label="How everyone did today, by buoys used"
          >
            {bars.map((b) => (
              <div
                key={b.label}
                className="flex h-full flex-1 flex-col items-center justify-end gap-0.5"
              >
                <span className="font-mono text-[10px] text-muted">
                  {b.count || ''}
                </span>
                <div
                  className="w-full rounded-t-[4px]"
                  style={{
                    height: `${Math.max(6, (60 * b.count) / max)}%`,
                    background: b.mine ? '#ffb547' : 'rgba(157,179,191,0.35)',
                  }}
                />
                <span
                  className={`font-mono text-[11px] leading-none ${b.mine ? 'text-amber' : 'text-muted'}`}
                >
                  {b.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          onClick={onShare}
          disabled={gs.shared || sharing}
          aria-describedby="share-note"
          className="h-10 rounded-xl bg-amber text-[14px] font-semibold text-ink disabled:bg-white/10 disabled:text-muted"
        >
          {gs.shared
            ? 'Result commented'
            : sharing
              ? 'Commenting…'
              : 'Comment my result'}
        </button>
        <button
          onClick={onToggleHeat}
          aria-pressed={showHeat}
          className="h-10 rounded-xl border border-white/20 text-[14px] font-semibold"
        >
          {showHeat ? 'Hide the crowd' : "Everyone's buoys"}
        </button>
      </div>
      <p
        id="share-note"
        className="mt-1 line-clamp-2 text-center text-[11px] leading-snug text-muted"
      >
        {gs.shared
          ? `Posted as ${who}, under the pinned results comment.`
          : `Comments “${symbols}” as ${who}, as a reply to the pinned results`}
      </p>

      <div className="mt-1.5 flex gap-2">
        {gs.subreddit && (
          <button
            onClick={onJoin}
            disabled={gs.joined || joining}
            className="h-9 flex-1 truncate rounded-xl border border-amber/60 px-2 text-[13px] font-semibold text-amber disabled:border-white/10 disabled:text-muted"
          >
            {gs.joined
              ? `Joined r/${gs.subreddit}`
              : joining
                ? 'Joining…'
                : `Join r/${gs.subreddit}`}
          </button>
        )}
        {gs.streak.current > 0 && (
          <button
            onClick={onFlair}
            disabled={gs.flair || flairing}
            className="h-9 flex-1 truncate rounded-xl border border-white/20 px-2 text-[13px] font-semibold disabled:text-muted"
          >
            {gs.flair
              ? `Flair: streak ${gs.streak.current}`
              : flairing
                ? 'Setting flair…'
                : `Streak flair 🔊 ${gs.streak.current}`}
          </button>
        )}
      </div>
      <p className="mt-1.5 truncate text-center text-[12px] text-muted">
        Next boat in <span className="font-mono text-text">{countdown}</span> ·{' '}
        {gs.tomorrow.regionName},{' '}
        {SEA_STATE_NAMES[gs.tomorrow.seaState].toLowerCase()} sea
      </p>
    </section>
  );
};

export const App = () => {
  const [gs, setGs] = useState<GameState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [joining, setJoining] = useState(false);
  const [flairing, setFlairing] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [notice, setNotice] = useState<string | null>(null);
  // First visit: no rules sheet up front. A short hint on the chart teaches by doing, for the first two buoys.
  const [help, setHelp] = useState<'intro' | 'help' | null>(null);
  const [coach, setCoach] = useState(() => !introSeen());
  const [showHeat, setShowHeat] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    void loadState().then((r) => {
      if (!alive) return;
      if (isError(r)) setLoadError(r.message);
      else setGs(r);
    });
    return () => {
      alive = false;
    };
  }, [attempt]);
  const load = () => {
    setLoadError(null);
    setAttempt((n) => n + 1);
  };

  const playing = gs?.status === 'playing';

  const readySent = useRef(false);
  useEffect(() => {
    if (gs && !readySent.current) {
      readySent.current = true;
      journeys.ready();
    }
  }, [gs]);

  const { lit, ruledOut } = useMemo(() => {
    if (!gs || gs.status !== 'playing')
      return { lit: new Set<number>(), ruledOut: new Set<number>() };
    const still = new Set(candidates(gs.region.mask, gs.clue, gs.drops));
    const all = reachable(gs.region.mask, gs.clue.cell, gs.clue.reach);
    return { lit: still, ruledOut: new Set(all.filter((c) => !still.has(c))) };
  }, [gs]);

  if (!gs) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-ink px-6 text-center">
        <span className="label">Gone Dark</span>
        {loadError ? (
          <>
            <p className="text-muted">{loadError}</p>
            <button
              onClick={load}
              className="h-11 rounded-xl bg-amber px-6 font-semibold text-ink"
            >
              Try again
            </button>
          </>
        ) : (
          <p className="text-muted">Listening for engines…</p>
        )}
      </div>
    );
  }

  const cellKm = gs.region.cellKm;

  const onSelect = (cell: number) => {
    if (!playing || pending) return;
    primeAudio();
    if (!isSea(gs.region.mask, cell)) {
      setNotice('Buoys only float on open water.');
      setSelected(null);
      return;
    }
    if (gs.drops.some((d) => d.cell === cell)) {
      setNotice('You already have a buoy there.');
      return;
    }
    setNotice(
      lit.has(cell) || gs.drops.length === 0
        ? null
        : 'The boat cannot be here, but a buoy here can still listen.'
    );
    setSelected(cell);
  };

  const onConfirm = async () => {
    if (selected === null || pending) return;
    if (!gs.loggedIn) {
      askLogin();
      return;
    }
    setPending(true);
    if (gs.drops.length === 0) journeys.start();
    playSplash();
    buzz(12);
    const r = await dropAt(selected);
    setPending(false);
    if (isError(r)) {
      if (r.code === 'login') askLogin();
      setNotice(r.message);
      return;
    }
    setSelected(null);
    setNotice(null);
    setGs(r);
    const heard = r.drops.at(-1);
    if (heard) playReading(heard.band);
    journeys.buoy(r.drops.length, r.maxDrops);
    if (r.status !== 'playing')
      journeys.end(
        r.status === 'won',
        r.status === 'won' ? r.maxDrops + 1 - r.drops.length : 0
      );
    if (r.status === 'won') buzz([40, 60, 40, 60, 120]);
    if (r.status === 'lost') window.setTimeout(playLost, 900);
    if (coach && (r.drops.length >= 2 || r.status !== 'playing')) {
      markIntroSeen();
      setCoach(false);
    }
  };

  const onShare = async () => {
    setSharing(true);
    const r = await shareResult();
    setSharing(false);
    if (isError(r)) {
      if (r.code === 'login') askLogin();
      else toast(r.message);
    } else {
      setGs(r);
      journeys.action('comment');
      toast('Result commented');
    }
  };

  const onFlair = async () => {
    setFlairing(true);
    const r = await wearFlair();
    setFlairing(false);
    if (isError(r)) {
      if (r.code === 'login') askLogin();
      else toast(r.message);
    } else {
      setGs(r);
      journeys.action('flair');
      toast('Streak flair set');
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) primeAudio();
  };

  const onJoin = async () => {
    setJoining(true);
    const r = await joinSubreddit();
    setJoining(false);
    if (isError(r)) {
      if (r.code === 'login') askLogin();
      else toast(r.message);
    } else {
      setGs(r);
      journeys.action('join');
      toast(`Joined r/${r.subreddit}`);
    }
  };

  const last = gs.drops.at(-1);
  const status = (() => {
    if (!last) {
      return {
        color: '#ffb547',
        title: `Last call ${gs.clue.hoursDark} h ago · up to ${gs.clue.knots} knots`,
        detail: `It is somewhere in the lit water: ${lit.size} squares.`,
      };
    }
    const r = reading(last.band, cellKm);
    const left =
      lit.size === 1
        ? 'Only one square fits. Drop on it!'
        : `${lit.size} squares still fit.`;
    return {
      color: BAND_COLORS[last.band],
      title: `Buoy ${gs.drops.length}: ${r.title}`,
      detail: `${r.detail} ${left}`,
    };
  })();

  return (
    <div className="relative flex h-full flex-col bg-ink text-text">
      <header className="flex items-start justify-between gap-3 px-4 pb-1 pt-3">
        <div className="min-w-0">
          <div className="label">
            Gone Dark #{gs.day} · {SEA_STATE_NAMES[gs.seaState]} sea
          </div>
          <h1 className="text-[18px] font-semibold leading-tight">
            {gs.region.name}
          </h1>
          <div className="truncate text-[12px] text-muted">
            {gs.region.where}
          </div>
        </div>
        <div className="mt-1 flex shrink-0 gap-2">
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            aria-pressed={!muted}
            className="h-9 w-9 rounded-full border border-white/20 text-[15px] text-muted"
          >
            <span aria-hidden>{muted ? '🔇' : '🔊'}</span>
          </button>
          <button
            onClick={() => setHelp('help')}
            aria-label="How to play"
            className="h-9 w-9 rounded-full border border-white/20 text-[15px] font-semibold text-muted"
          >
            ?
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col landscape:md:flex-row">
        <main className="relative min-h-0 flex-1 px-3 py-2">
          {coach && playing && (
            <p
              aria-live="polite"
              className="pointer-events-none absolute inset-x-6 bottom-4 z-10 rounded-xl border border-amber/40 bg-ink/90 px-3 py-2 text-center text-[13px] leading-snug text-text shadow-lg"
            >
              {gs.drops.length === 0 ? (
                <>
                  The boat is somewhere in the <b>lit blue water</b>. Tap a
                  square, then drop a sonar buoy.
                </>
              ) : (
                <>
                  The ring is how far your buoy heard the engine. Squares that
                  no longer fit are hatched out.{' '}
                  <b className="text-amber">Land blocks sound.</b>
                </>
              )}
            </p>
          )}
          <Chart
            label={`Chart of ${gs.region.name}. Arrow keys move the marker, Enter drops a buoy.`}
            mask={gs.region.mask}
            coast={gs.region.coast}
            clue={gs.clue}
            drops={gs.drops}
            lit={lit}
            ruledOut={ruledOut}
            selected={selected}
            ship={gs.ship}
            found={gs.status === 'won'}
            heat={showHeat ? gs.community.heat : null}
            interactive={playing && !pending}
            onSelect={onSelect}
            onConfirm={() => void onConfirm()}
          />
        </main>

        {playing ? (
          <footer
            className="border-t border-white/10 bg-panel px-4 pb-4 pt-3 landscape:md:flex landscape:md:w-[24rem] landscape:md:shrink-0 landscape:md:flex-col landscape:md:justify-center landscape:md:border-l landscape:md:border-t-0"
            aria-live="polite"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="flex min-h-[2.4em] min-w-0 items-center gap-2 text-[16px] font-semibold">
                <Dot color={status.color} />
                <span className="line-clamp-2 leading-tight">
                  {status.title}
                </span>
              </p>
              <BuoyTally drops={gs.drops} max={gs.maxDrops} />
            </div>
            <p
              className={`mt-0.5 min-h-[2.5em] text-[14px] leading-snug ${notice ? 'text-amber' : 'text-muted'}`}
            >
              {notice ?? status.detail}
            </p>
            {!gs.loggedIn ? (
              <button
                onClick={askLogin}
                className="mt-2 h-12 w-full rounded-xl bg-amber text-[16px] font-semibold text-ink"
              >
                Log in to drop buoys
              </button>
            ) : (
              <button
                onClick={() => void onConfirm()}
                disabled={selected === null || pending}
                className={`mt-2 h-12 w-full rounded-xl text-[16px] font-semibold transition-colors ${
                  selected === null
                    ? 'border border-dashed border-white/25 bg-transparent text-muted'
                    : 'bg-amber text-ink'
                }`}
              >
                {pending
                  ? 'Listening…'
                  : selected === null
                    ? `Tap the water to place buoy ${gs.drops.length + 1}`
                    : `Drop buoy ${gs.drops.length + 1} at ${cellLabel(selected)}`}
              </button>
            )}
          </footer>
        ) : (
          <Result
            gs={gs}
            showHeat={showHeat}
            onToggleHeat={() => {
              if (!showHeat) journeys.action('heatmap');
              setShowHeat((v) => !v);
            }}
            onShare={() => void onShare()}
            sharing={sharing}
            onFlair={() => void onFlair()}
            flairing={flairing}
            onJoin={() => void onJoin()}
            joining={joining}
          />
        )}
      </div>

      {help && (
        <Help
          cellKm={cellKm}
          first={help === 'intro'}
          onClose={() => {
            markIntroSeen();
            setHelp(null);
          }}
        />
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
