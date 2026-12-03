import { getAssetUrl } from './assetUrl';

const CORE_GAME_IMAGES = [
  'orchard-bg.jpg',
  'apple-tree.png',
  'wicker-basket.png',
  'apple-fruit.png',
  'letter-i.png',
  'letter-t.png',
  'letter-c.png',
  'flower-sen.png',
  'flower-hong.png',
  'flower-cuc.png',
];

let preloaded = false;

/**
 * Tải trước & giải mã sẵn toàn bộ ảnh sprite vào RAM trình duyệt ngay khi mở màn hình đầu tiên,
 * giúp chuyển sang Vườn Táo trên cả PC của cô và iPad của bé mượt tức thì, không chớp trắng.
 */
export function preloadGameAssets(): void {
  if (preloaded || typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  preloaded = true;

  for (const filename of CORE_GAME_IMAGES) {
    const img = new Image();
    img.decoding = 'async';
    img.src = getAssetUrl(filename);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}
