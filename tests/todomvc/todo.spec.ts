import { test } from '@fixtures/todomvc';

test.describe('TodoMVC', () => {
  test(
    'user can add todos and see the remaining count',
    { tag: ['@smoke'] },
    async ({ todoPage }) => {
      await todoPage.add('Write framework');
      await todoPage.add('Review pull request');

      await todoPage.expectTitles(['Write framework', 'Review pull request']);
      await todoPage.expectRemaining(2);
    },
  );

  test(
    'completed todos are filtered correctly and the count updates',
    { tag: ['@regression'] },
    async ({ todoPage }) => {
      await todoPage.add('Done item');
      await todoPage.add('Open item');
      await todoPage.complete('Done item');

      await todoPage.expectRemaining(1);
      await todoPage.expectCompleted('Done item', true);

      await todoPage.filterBy('Active');
      await todoPage.expectTitles(['Open item']);

      await todoPage.filterBy('Completed');
      await todoPage.expectTitles(['Done item']);
    },
  );

  test('a todo can be renamed', { tag: ['@regression'] }, async ({ todoPage }) => {
    await todoPage.add('Old title');
    await todoPage.rename('Old title', 'New title');
    await todoPage.expectTitles(['New title']);
  });

  test('a todo can be deleted', { tag: ['@regression'] }, async ({ todoPage }) => {
    await todoPage.add('Keep me');
    await todoPage.add('Delete me');
    await todoPage.remove('Delete me');

    await todoPage.expectTitles(['Keep me']);
    await todoPage.expectRemaining(1);
  });
});
