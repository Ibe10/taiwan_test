import type { Product } from './types';

/**
 * Mock catalogue standing in for a product service. The first eight items are
 * the products from the original page, translated; the rest exist so that
 * pagination and lazy image loading have something real to do.
 */
const RAW: ReadonlyArray<[name: string, price: number, slug: string]> = [
  ['Wireless Bluetooth Earphones', 2999, 'earphones'],
  ['Smart Watch', 8999, 'smartwatch'],
  ['Portable Power Bank', 1299, 'powerbank'],
  ['Wireless Mouse', 899, 'mouse'],
  ['Mechanical Keyboard', 3999, 'keyboard'],
  ['Webcam', 2199, 'webcam'],
  ['USB Flash Drive', 599, 'usb'],
  ['Desktop Speaker', 1599, 'speaker'],
  ['Noise-Cancelling Headphones', 6499, 'headphones'],
  ['65W USB-C Charger', 1190, 'charger'],
  ['Phone Stand', 399, 'phone-stand'],
  ['Laptop Sleeve', 790, 'laptop-sleeve'],
  ['Fitness Band', 1890, 'fitness-band'],
  ['Bluetooth Speaker', 2490, 'bt-speaker'],
  ['HDMI Cable 2m', 350, 'hdmi'],
  ['Wireless Charging Pad', 990, 'charging-pad'],
  ['Gaming Headset', 3290, 'gaming-headset'],
  ['Tablet Stylus', 1490, 'stylus'],
  ['Portable SSD 1TB', 3690, 'ssd'],
  ['Smart Bulb', 690, 'smart-bulb'],
  ['Action Camera', 7990, 'action-camera'],
  ['Selfie Stick Tripod', 590, 'tripod'],
  ['Mini Projector', 9990, 'projector'],
  ['USB-C Hub', 1290, 'usb-hub'],
];

export const CATALOG: readonly Product[] = RAW.map(([name, price, slug], index) => ({
  id: index + 1,
  name,
  price,
  image: `/products/${slug}.svg`,
}));
