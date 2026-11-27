import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';

export type TodoFilter = 'All' | 'Active' | 'Completed';

export class TodoPage extends BasePage {
  private readonly newTodo: Locator = this.page.getByPlaceholder('What needs to be done?');
  private readonly items: Locator = this.page.getByTestId('todo-item');
  private readonly titles: Locator = this.page.getByTestId('todo-title');
  private readonly remaining: Locator = this.page.getByTestId('todo-count');

  async open(): Promise<void> {
    await this.goto('');
  }

  private item(title: string): Locator {
    return this.items.filter({ has: this.titles.getByText(title, { exact: true }) });
  }

  async add(title: string): Promise<void> {
    await this.newTodo.fill(title);
    await this.newTodo.press('Enter');
  }

  async complete(title: string): Promise<void> {
    await this.item(title).getByRole('checkbox').check();
  }

  async rename(title: string, newTitle: string): Promise<void> {
    await this.item(title).getByTestId('todo-title').dblclick();
    const editor = this.items.getByRole('textbox', { name: 'Edit' });
    await editor.fill(newTitle);
    await editor.press('Enter');
  }

  async remove(title: string): Promise<void> {
    const item = this.item(title);
    await item.hover(); // the delete button only appears on hover
    await item.getByRole('button', { name: 'Delete' }).click();
  }

  async filterBy(filter: TodoFilter): Promise<void> {
    await this.page.getByRole('link', { name: filter, exact: true }).click();
  }

  async expectTitles(expected: string[]): Promise<void> {
    await expect(this.titles).toHaveText(expected);
  }

  async expectRemaining(count: number): Promise<void> {
    await expect(this.remaining).toContainText(String(count));
  }

  async expectCompleted(title: string, completed: boolean): Promise<void> {
    const checkbox = this.item(title).getByRole('checkbox');
    if (completed) await expect(checkbox).toBeChecked();
    else await expect(checkbox).not.toBeChecked();
  }
}
