import { test as base } from '@playwright/test';
import { TodoPage } from '@pages/todomvc/TodoPage';

export const test = base.extend<{ todoPage: TodoPage }>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.open(); // todos live in per-context localStorage, so every test starts empty
    await use(todoPage);
  },
});

export { expect } from '@playwright/test';
