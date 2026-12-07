import { expect, test } from './fixtures';

test.describe('product list', () => {
  test('shows a loading state, then the first page of products', async ({ page, shop }) => {
    await page.goto('/');
    await expect(page.getByTestId('products-loading')).toBeVisible();
    await expect(shop.productCards.first()).toBeVisible();
    expect(await shop.productCards.count()).toBeGreaterThanOrEqual(8);
    await expect(shop.card('Wireless Bluetooth Earphones')).toContainText('NT$2,999');
    await expect(page.getByTestId('result-count')).toHaveText('24 products');
  });

  test('loads more products when scrolling to the end (infinite scroll)', async ({ page, shop }) => {
    await shop.goto();
    await page.getByTestId('load-more-area').scrollIntoViewIfNeeded();
    await expect.poll(() => shop.productCards.count()).toBeGreaterThanOrEqual(16);
    await expect(async () => {
      await page.getByTestId('load-more-area').scrollIntoViewIfNeeded({ timeout: 500 }).catch(() => {});
      await expect(shop.productCards).toHaveCount(24, { timeout: 1000 });
    }).toPass();
    await expect(page.getByText('You’ve seen everything.')).toBeVisible();
  });
});

test.describe('search (feature 4)', () => {
  test('filters case-insensitively', async ({ shop }) => {
    await shop.goto();
    await shop.search('SPEAKER');
    await expect(shop.productCards).toHaveCount(2);
    await expect(shop.card('Desktop Speaker')).toBeVisible();
    await expect(shop.card('Bluetooth Speaker')).toBeVisible();
  });

  test('shows an empty state that can clear the search', async ({ page, shop }) => {
    await shop.goto();
    await shop.search('zzz');
    await expect(page.getByTestId('products-empty')).toContainText('No products match “zzz”');
    await page.getByTestId('clear-search').click();
    await expect(shop.searchBox).toHaveValue('');
    await expect(shop.productCards.first()).toBeVisible();
    await expect(page.getByTestId('result-count')).toHaveText('24 products');
  });
});

test.describe('add to cart (features 2 & 3)', () => {
  test('shows a notification and counts total quantity', async ({ shop }) => {
    await shop.goto();
    await shop.expectCartCount(0);

    await shop.addToCart('Smart Watch');
    await expect(shop.toasts.last()).toContainText('Added to cart');
    await expect(shop.toasts.last()).toContainText('1 × Smart Watch');
    await shop.expectCartCount(1);

    await shop.addToCart('Wireless Mouse', 3);
    await expect(shop.toasts.last()).toContainText('3 × Wireless Mouse');
    await shop.expectCartCount(4);

    await shop.openCart();
    await expect(shop.page.getByTestId('cart-title')).toHaveText('Your cart (4)');
    await expect(shop.page.getByTestId('cart-total-quantity')).toHaveText('4');
  });

  test('"View cart" in the notification opens the cart', async ({ shop }) => {
    await shop.goto();
    await shop.addToCart('Webcam');
    await shop.toasts.getByRole('button', { name: 'View cart' }).click();
    await expect(shop.drawer).toBeVisible();
    await expect(shop.cartItem('Webcam')).toBeVisible();
  });
});

test.describe('quantity (feature 5)', () => {
  test('can be increased several times in a row without the cart closing', async ({ shop }) => {
    await shop.goto();
    await shop.addToCart('Wireless Mouse');
    await shop.openCart();

    const row = shop.cartItem('Wireless Mouse');
    const plus = row.getByTestId('cart-quantity-increment');
    await plus.click();
    await plus.click();
    await plus.click();

    await expect(shop.drawer).toBeVisible();
    await expect(row.getByTestId('cart-quantity-input')).toHaveValue('4');
    await expect(row.getByTestId('line-total')).toHaveText('NT$3,596');
    await shop.expectCartCount(4);
  });

  test('can be typed directly', async ({ shop }) => {
    await shop.goto();
    await shop.addToCart('USB Flash Drive');
    await shop.addToCart('Wireless Mouse');
    await shop.openCart();

    const input = shop.cartItem('USB Flash Drive').getByTestId('cart-quantity-input');
    await input.fill('10');
    await input.press('Enter');

    await expect(shop.cartItem('USB Flash Drive').getByTestId('line-total')).toHaveText('NT$5,990');
    await expect(shop.page.getByTestId('cart-total-price')).toHaveText('NT$6,889');
    await shop.expectCartCount(11);
  });
});

test.describe('confirmation dialogs (feature 1)', () => {
  test('"−" at quantity 1 asks before removing; cancel keeps the item', async ({ shop }) => {
    await shop.goto();
    await shop.addToCart('Smart Watch');
    await shop.openCart();

    const row = shop.cartItem('Smart Watch');
    await row.getByTestId('cart-quantity-decrement').click();
    const dialog = shop.dialog('remove-dialog');
    await expect(dialog).toContainText('Remove Smart Watch (1×) from your cart?');
    await dialog.getByTestId('remove-dialog-cancel').click();
    await expect(dialog).toBeHidden();
    await expect(row).toBeVisible();

    await row.getByTestId('cart-quantity-decrement').click();
    await dialog.getByTestId('remove-dialog-confirm').click();
    await expect(shop.page.getByTestId('cart-empty')).toBeVisible();
    await shop.expectCartCount(0);
  });

  test('the trash button removes after confirmation', async ({ shop }) => {
    await shop.goto();
    await shop.addToCart('Mechanical Keyboard', 2);
    await shop.addToCart('Webcam');
    await shop.openCart();

    await shop.cartItem('Mechanical Keyboard').getByRole('button', { name: 'Remove Mechanical Keyboard' }).click();
    await shop.dialog('remove-dialog').getByTestId('remove-dialog-confirm').click();
    await expect(shop.cartItem('Mechanical Keyboard')).toHaveCount(0);
    await expect(shop.cartItem('Webcam')).toBeVisible();
    await shop.expectCartCount(1);
  });

  test('checkout asks for confirmation, then places the order (no payment step)', async ({ shop, page }) => {
    await shop.goto();
    await shop.addToCart('Smart Watch', 2);
    await shop.addToCart('Wireless Mouse');
    await shop.openCart();

    await shop.drawer.getByTestId('checkout').click();
    const dialog = shop.dialog('checkout-dialog');
    await expect(dialog).toContainText('You are ordering 3 items for a total of NT$18,897.');

    const confirm = dialog.getByTestId('checkout-dialog-confirm');
    await confirm.click();
    await expect(confirm).toHaveAttribute('aria-busy', 'true');

    await expect(page.getByTestId('checkout-success')).toBeVisible();
    await expect(page.getByTestId('order-id')).toHaveText(/^ORD-/);
    await expect(dialog).toBeHidden();
    await shop.expectCartCount(0);

    await page.getByTestId('continue-shopping').click();
    await expect(shop.drawer).toBeHidden();
  });

  test('Esc closes a dialog without acting; checkout is disabled for an empty cart', async ({ shop, page }) => {
    await shop.goto();
    await shop.openCart();
    await expect(shop.drawer.getByTestId('checkout')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(shop.drawer).toBeHidden();

    await shop.addToCart('Desktop Speaker');
    await shop.openCart();
    await shop.drawer.getByTestId('checkout').click();
    await expect(shop.dialog('checkout-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shop.dialog('checkout-dialog')).toBeHidden();
    await expect(shop.drawer).toBeVisible();
    await shop.expectCartCount(1);
  });
});

test.describe('lazy loading', () => {
  test('the cart code is only downloaded when the cart is used', async ({ page, shop }) => {
    const chunks: string[] = [];
    page.on('request', (request) => {
      if (/\/assets\/CartDrawer-[\w-]+\.js$/.test(request.url())) chunks.push(request.url());
    });
    await shop.goto();
    expect(chunks).toHaveLength(0);

    await shop.openCart();
    expect(chunks).toHaveLength(1);
  });

  test('images below the fold are not requested until scrolled into view', async ({ page, shop }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    const images = new Set<string>();
    page.on('request', (request) => {
      const match = /\/products\/([\w-]+)\.svg$/.exec(request.url());
      if (match?.[1] && match[1] !== 'placeholder') images.add(match[1]);
    });
    await shop.goto();
    await page.waitForTimeout(300);
    expect(images.size).toBeLessThan(8);
    expect(images.has('usb')).toBe(false);

    await shop.card('USB Flash Drive').scrollIntoViewIfNeeded();
    await expect.poll(() => images.has('usb')).toBe(true);
  });
});

test.describe('rate limiting', () => {
  test('spamming "Add to cart" is throttled', async ({ shop }) => {
    await shop.goto();
    const add = shop.card('Wireless Mouse').getByTestId('add-to-cart');
    for (let i = 0; i < 9; i++) await add.click();

    await expect(shop.toasts.filter({ hasText: 'Slow down' })).toBeVisible();
    await shop.expectCartCount(8);
  });

  test('repeated checkouts show a countdown and block the confirm button', async ({ shop }) => {
    test.slow();
    await shop.goto();
    for (let i = 0; i < 3; i++) await shop.placeOrder('USB Flash Drive');

    await shop.addToCart('USB Flash Drive');
    await shop.openCart();
    await shop.drawer.getByTestId('checkout').click();
    const dialog = shop.dialog('checkout-dialog');
    await dialog.getByTestId('checkout-dialog-confirm').click();

    await expect(dialog.getByTestId('checkout-dialog-notice')).toContainText(/Too many checkout attempts\. Try again in \d+s\./);
    await expect(dialog.getByTestId('checkout-dialog-confirm')).toBeDisabled();
    await shop.expectCartCount(1);
  });
});
