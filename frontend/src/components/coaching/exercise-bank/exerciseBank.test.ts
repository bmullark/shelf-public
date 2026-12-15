import type { Task } from '@indy-kitty/shared';
import { filterExercises, EMPTY_FILTER } from './filterExercises';
import { videoEmbedUrl } from './videoEmbed';

const ex = (title: string, workout: Record<string, unknown> = {}, description = ''): Task =>
  ({ _id: title, title, description, metadata: { workout } } as unknown as Task);

const bank = [
  ex('Squat', { muscleGroups: ['quads', 'glutes'], equipment: 'barbell' }),
  ex('DB Row', { muscleGroups: ['back'] }, 'Equipment: dumbbell.'),
  ex('Bench Press', { muscleGroups: ['chest'], equipment: 'barbell' }),
];

describe('filterExercises', () => {
  it('returns everything sorted by title with an empty filter', () => {
    expect(filterExercises(bank, EMPTY_FILTER).map((t) => t.title)).toEqual(['Bench Press', 'DB Row', 'Squat']);
  });

  it('searches title, equipment and muscle group', () => {
    expect(filterExercises(bank, { ...EMPTY_FILTER, query: 'glute' }).map((t) => t.title)).toEqual(['Squat']);
    expect(filterExercises(bank, { ...EMPTY_FILTER, query: 'dumbbell' }).map((t) => t.title)).toEqual(['DB Row']);
  });

  it('combines equipment and muscle filters', () => {
    const result = filterExercises(bank, { query: '', equipment: 'barbell', muscle: 'chest' });
    expect(result.map((t) => t.title)).toEqual(['Bench Press']);
  });
});

describe('videoEmbedUrl', () => {
  it.each([
    ['https://youtu.be/ow_chj-m7J8?si=abc', 'https://www.youtube.com/embed/ow_chj-m7J8'],
    ['https://www.youtube.com/watch?v=gZIbf2uNrWU', 'https://www.youtube.com/embed/gZIbf2uNrWU'],
    ['https://youtube.com/shorts/i8UZPNoEs2w?si=x', 'https://www.youtube.com/embed/i8UZPNoEs2w'],
    [
      'https://drive.google.com/file/d/1l9DvCNVs1MhyoUtFdElKdLUWCy4keJo7/view?usp=drive_link',
      'https://drive.google.com/file/d/1l9DvCNVs1MhyoUtFdElKdLUWCy4keJo7/preview',
    ],
  ])('embeds %s', (input, expected) => {
    expect(videoEmbedUrl(input)).toBe(expected);
  });

  it('rejects unknown or malformed links', () => {
    expect(videoEmbedUrl('https://vimeo.com/123')).toBeNull();
    expect(videoEmbedUrl('not a url')).toBeNull();
    expect(videoEmbedUrl(undefined)).toBeNull();
  });
});
