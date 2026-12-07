import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** Page object for the shop: every spec talks to the UI through this. */
export class ShopPage {
  readonly productCards: Locator;
  readonly searchBox: Locator;
  readonly cartButton: Locator;
  readonly cartCount: Locator;
  readonly drawer: Locator;
  readonly toasts: Locator;

  constructor(readonly page: Page) {
    this.productCards = page.getByTestId('product-card');
    this.searchBox = page.getByRole('searchbox', { name: 'Search products' });
    this.cartButton = page.getByTestId('cart-button');
    this.cartCount = page.getByTestId('cart-count');
    this.drawer = page.getByTestId('cart-drawer');
    this.toasts = page.getByTestId('toast');
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.productCards.first()).toBeVisible();
  }

  card(name: string): Locator {
    return this.productCards.filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  async addToCart(name: string, quantity = 1) {
    const card = this.card(name);
    if (quantity !== 1) {
      const input = card.getByTestId('card-quantity-input');
      await input.fill(String(quantity));
      await input.press('Enter');
    }
    await card.getByTestId('add-to-cart').click();
  }

  async search(text: string) {
    await this.searchBox.fill(text);
  }

  async expectCartCount(count: number) {
    if (count === 0) await expect(this.cartCount).toBeHidden();
    else await expect(this.cartCount).toHaveText(String(count));
    await expect(this.cartButton).toHaveAttribute('aria-label', new RegExp(`${count} items?$`));
  }

  async openCart() {
    await this.cartButton.click();
    await expect(this.drawer).toBeVisible();
  }

  cartItem(name: string): Locator {
    return this.drawer.getByTestId('cart-item').filter({ hasText: name });
  }

  dialog(testId: 'remove-dialog' | 'checkout-dialog'): Locator {
    return this.page.getByTestId(testId);
  }

  /** Add → open cart → checkout → place order → back to shopping. */
  async placeOrder(product: string) {
    await this.addToCart(product);
    await this.openCart();
    await this.drawer.getByTestId('checkout').click();
    await this.dialog('checkout-dialog').getByTestId('checkout-dialog-confirm').click();
    await expect(this.page.getByTestId('checkout-success')).toBeVisible();
    await this.page.getByTestId('continue-shopping').click();
    await expect(this.drawer).toBeHidden();
  }
}

export const test = base.extend<{ shop: ShopPage }>({
  shop: async ({ page }, use) => {
    await use(new ShopPage(page));
  },
});

export { expect };
