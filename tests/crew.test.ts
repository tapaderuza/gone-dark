import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aboardText,
  crewForDay,
  dawnText,
  ordinal,
  rescueText,
} from '../src/shared/crew.ts';
import { shareText } from '../src/shared/engine.ts';
import { recapText } from '../src/shared/recap.ts';

test('the crew of a day is always the same', () => {
  assert.deepEqual(crewForDay('gibraltar', 12), crewForDay('gibraltar', 12));
});

test('every crew has two to five people and a last call that counts them', () => {
  for (let day = 1; day <= 400; day++) {
    const c = crewForDay(`r${day % 45}`, day);
    assert.ok(c.aboard >= 2 && c.aboard <= 5, `day ${day}: ${c.aboard}`);
    assert.ok(c.boat.length > 0 && c.skipper.length > 0);
    assert.ok(c.lastCall.includes(`${c.aboard} aboard`), c.lastCall);
    assert.ok(!c.lastCall.includes('{n}'));
  }
});

test('the boat name does not repeat on consecutive days', () => {
  for (let day = 1; day <= 100; day++)
    assert.notEqual(crewForDay('a', day).boat, crewForDay('a', day + 1).boat);
});

test('only fishing and leisure craft, and nobody is ever lost', () => {
  for (let day = 1; day <= 200; day++) {
    const c = crewForDay('x', day);
    assert.match(c.kind, /fishing|yacht|lobster|cruiser|ketch/);
    assert.match(rescueText(c), /is safe/);
    assert.match(dawnText(c), /safe/);
    assert.doesNotMatch(
      `${rescueText(c)} ${dawnText(c)} ${c.lastCall}`,
      /dead|drown|lost at sea|missing|sank|sink/i
    );
  }
});

test('aboard text mentions the dog only when there is one', () => {
  const withDog = { ...crewForDay('a', 1), aboard: 3, dog: true };
  const noDog = { ...withDog, dog: false };
  assert.equal(aboardText(withDog), '3 aboard and a dog');
  assert.equal(aboardText(noDog), '3 aboard');
});

test('share text names the boat without giving away the square', () => {
  const won = shareText(4, 'The Minch', [{ cell: 30, band: 0 }], true, 'Wren');
  assert.match(won, /Brought the crew of the Wren home/);
  assert.doesNotMatch(won, /[A-L]\d{1,2}\b/);
  const lost = shareText(
    4,
    'The Minch',
    Array.from({ length: 6 }, (_, i) => ({ cell: i, band: 4 as const })),
    false,
    'Wren'
  );
  assert.match(lost, /found by a lifeboat at dawn/);
  // Without a boat the text is exactly as before.
  assert.doesNotMatch(
    shareText(4, 'The Minch', [{ cell: 30, band: 0 }], true),
    /🛟/
  );
});

const stats = {
  players: 40,
  won: 31,
  lost: 9,
  wins: [0, 0, 3, 12, 10, 6, 0],
  bestStreak: 5,
};
const crew = {
  boat: 'Kittiwake',
  aboard: '3 aboard and a dog',
  firstFinder: 'harbour_owl',
  crewsHome: 17,
  subreddit: 'GoneDarkDaily',
};

test('recap tells who brought the crew home', () => {
  const t = recapText(9, 'The Hebrides', 'C4', 3, stats, 6, crew)!;
  assert.match(t, /The Kittiwake \(3 aboard and a dog\) is home safe\./);
  assert.match(t, /First to reach them: u\/harbour_owl\./);
  assert.match(t, /r\/GoneDarkDaily has now brought 17 crews home\./);
});

test('recap without winners still ends with everyone safe', () => {
  const t = recapText(
    9,
    'The Hebrides',
    'C4',
    3,
    { ...stats, won: 0, lost: 40, wins: [0, 0, 0, 0, 0, 0, 0] },
    6,
    crew
  )!;
  assert.match(t, /lifeboat found them at first light\. All safe\./);
  assert.doesNotMatch(t, /First to reach them/);
});

test('recap without crew data is unchanged', () => {
  const t = recapText(9, 'The Hebrides', 'C4', 3, stats)!;
  assert.doesNotMatch(t, /Kittiwake|crews home/);
});

test('ordinals', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111, 112].map(ordinal),
    ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th', '112th']
  );
});
