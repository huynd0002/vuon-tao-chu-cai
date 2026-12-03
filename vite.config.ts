import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  attachRoomWebSocketServer,
  createApiMiddleware,
  globalRoomStore,
} from './server/localRoomServer';

function localOrchardSyncPlugin(): Plugin {
  return {
    name: 'local-orchard-sync-server',
    configureServer(server) {
      server.middlewares.use(createApiMiddleware(globalRoomStore));
      if (server.httpServer) {
        attachRoomWebSocketServer(server.httpServer, globalRoomStore);
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(createApiMiddleware(globalRoomStore));
      if (server.httpServer) {
        attachRoomWebSocketServer(server.httpServer, globalRoomStore);
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const buildTag = Date.now().toString(36);
        return html
          .replace(/<script>[\s\S]*?document\.write[\s\S]*?<\/script>/g, '')
          .replace(/type="module"\s+crossorigin/g, 'defer')
          .replace(/crossorigin\s+href=/g, 'href=')
          .replace(/src="\.\/assets\/app\.js"/g, `src="./assets/app.js?v=${buildTag}"`)
          .replace(/href="\.\/assets\/style\.css"/g, `href="./assets/style.css?v=${buildTag}"`);
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localOrchardSyncPlugin()],
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
