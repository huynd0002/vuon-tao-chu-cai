export function getAssetUrl(filename: string): string {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    // Nếu đang mở index.html ở thư mục gốc thì trỏ vào ./dist/assets/..., nếu mở dist/index.html thì ./assets/...
    const isDistHtml = window.location.pathname.replace(/\\/g, '/').includes('/dist/');
    return isDistHtml ? `./assets/${filename}` : `./dist/assets/${filename}`;
  }
  return `./assets/${filename}`;
}
