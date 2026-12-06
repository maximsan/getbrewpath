import { describe, expect, it } from 'vitest';

import { buildCourse } from './build-course';

/** Example entries based on the app's generated content, with shortened metadata. */
const coffeeCherry = {
  title: 'The Coffee Cherry',
  summary: 'The fruit of the coffee plant. Two seeds inside each one.',
  fact: 'Cherries ripen unevenly on the same branch — pickers return three or four times.',
  meta: [['FAMILY', 'Rubiaceae']],
};
const beanBelt = {
  title: 'The Bean Belt',
  summary: 'The equatorial band where coffee grows — and why place ends up in the cup.',
  fact: 'The same variety planted in two countries can taste completely different. Origin does the talking.',
  meta: [['LATITUDE', '25°N – 25°S']],
};
const beansGuide = {
  title: 'Beans Field Guide',
  summary: 'Arabica or Robusta, where it grew, how it was processed.',
  fact: 'That coffee bag isn’t just labels anymore — you know what they mean.',
  badge: 'BEANS · COMPLETE',
};

const banks = {
  lessons: {
    items: [
      { id: 'm1l1', title: 'What coffee actually is', reward: coffeeCherry },
      { id: 'm1l3', title: 'What origin means', reward: beanBelt },
    ],
  },
  modules: {
    items: [
      {
        id: 'm1',
        n: 1,
        title: 'Beans',
        lessons: [{ id: 'm1l1' }, { id: 'm1l2' }, { id: 'm1l3' }],
        reward: beansGuide,
      },
    ],
  },
  collectibles: {
    items: [
      { id: 'c1', kind: 'botanical', unlock: { lesson: 'm1l1' } },
      { id: 'c2', kind: 'map', unlock: { lesson: 'm1l3' } },
      { id: 'cM1', kind: 'fieldGuideBeans', unlock: { module: 'm1' } },
    ],
  },
  freeTier: { freeLessonIds: ['m1l1', 'm1l2'], freeDailyActivities: 2 },
};

describe('buildCourse', () => {
  it('preserves each card illustration kind instead of dropping it from the export', () => {
    expect(buildCourse(banks).cards.map((card) => card.kind)).toEqual([
      'botanical',
      'map',
      'fieldGuideBeans',
    ]);
  });
  it('counts the lessons of each module, and the free ones among them', () => {
    expect(buildCourse(banks).modules).toEqual([
      { id: 'm1', number: 1, title: 'Beans', lessonCount: 3, freeLessonCount: 2 },
    ]);
  });

  it('carries the free daily limit', () => {
    expect(buildCourse(banks).freeDailyActivities).toBe(2);
  });

  it('places a lesson card inside its module', () => {
    expect(buildCourse(banks).cards[1]).toEqual({
      id: 'c2',
      kind: 'map',
      source: 'lesson',
      reward: beanBelt,
      moduleNumber: 1,
      moduleTitle: 'Beans',
      lessonTitle: 'What origin means',
      lessonNumber: 3,
    });
  });

  it('assigns the module reward to its Coffee Card', () => {
    expect(buildCourse(banks).cards[2]).toEqual({
      id: 'cM1',
      kind: 'fieldGuideBeans',
      source: 'module',
      reward: beansGuide,
      moduleNumber: 1,
      moduleTitle: 'Beans',
    });
  });

  it('fails when a card unlocks from a lesson that does not exist', () => {
    const broken = {
      ...banks,
      collectibles: { items: [{ id: 'c9', kind: 'botanical', unlock: { lesson: 'm9l9' } }] },
    };

    expect(() => buildCourse(broken)).toThrow('Card c9');
  });

  it('fails when the free lessons are not the first lessons of the course', () => {
    const skipsOne = {
      ...banks,
      freeTier: { freeLessonIds: ['m1l1', 'm1l3'], freeDailyActivities: 2 },
    };
    const unknown = { ...banks, freeTier: { freeLessonIds: ['m9l9'], freeDailyActivities: 2 } };

    expect(() => buildCourse(skipsOne)).toThrow('must be the first lessons');
    expect(() => buildCourse(unknown)).toThrow('must be the first lessons');
  });
});
