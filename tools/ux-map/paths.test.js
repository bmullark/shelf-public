const test = require('node:test');
const assert = require('node:assert');
const { normalisePath, matchesPattern, bestMatch, joinPath } = require('./lib/paths');
const { parseClientEndpoints } = require('./lib/api');

test('normalisePath collapses params, templates and query strings', () => {
  assert.strictEqual(normalisePath('/lists/:id/tasks'), '/lists/:/tasks');
  assert.strictEqual(normalisePath('/tasks/${task._id}?tab=1'), '/tasks/:');
  assert.strictEqual(normalisePath('/workouts/summary/\' + sessionId'), '/workouts/summary/:');
  assert.strictEqual(normalisePath('lists/'), '/lists');
});

test('matchesPattern compares segment by segment', () => {
  assert.ok(matchesPattern('/lists/:', '/lists/:'));
  assert.ok(matchesPattern('/lists/abc', '/lists/:'));
  assert.ok(!matchesPattern('/lists/:/tasks', '/lists/:'));
});

test('bestMatch prefers a param route for a templated id, and a literal route for a literal', () => {
  const patterns = ['/tasks/new', '/tasks/:'];
  assert.strictEqual(bestMatch('/tasks/:', patterns), '/tasks/:');
  assert.strictEqual(bestMatch('/tasks/new', patterns), '/tasks/new');
  assert.strictEqual(bestMatch('/nowhere', patterns), null);
});

test('joinPath joins mount prefixes', () => {
  assert.strictEqual(joinPath('/integrations', '/tickets', '/:id/claim'), '/integrations/tickets/:/claim');
});

test('parseClientEndpoints reads name, method, path and hook names', () => {
  const src = [
    '    getTask: builder.query<{ task: Task }, string>({',
    '      query: (id) => `/tasks/${id}`,',
    '    }),',
    '    getTasks: builder.query<X, Y>({',
    '      query: (p) => `/tasks${p ? `?${p}` : \'\'}`,',
    '    }),',
    '    deleteList: builder.mutation<void, string>({',
    "      query: (id) => ({ url: `/lists/${id}`, method: 'DELETE' }),",
    '    }),',
  ].join('\n');
  const [one, many, del] = parseClientEndpoints(src);
  assert.deepStrictEqual([one.method, one.path], ['GET', '/tasks/:']);
  assert.deepStrictEqual(one.hooks, ['useGetTaskQuery', 'useLazyGetTaskQuery']);
  assert.strictEqual(many.path, '/tasks');
  assert.deepStrictEqual([del.method, del.path, del.hooks[0]], ['DELETE', '/lists/:', 'useDeleteListMutation']);
});
