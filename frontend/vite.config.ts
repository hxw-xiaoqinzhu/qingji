import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';

const APP_VERSION = process.env.BUILD_VERSION || String(Date.now());

function versionJsonPlugin() {
  return {
    name: 'write-version-json',
    generateBundle(this: any) {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: APP_VERSION, builtAt: new Date().toISOString() }),
      });
    },
  };
}

export default defineConfig({
  plugins: [vue(), versionJsonPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('echarts') || id.includes('zrender')) return 'echarts-vendor';
          if (id.includes('lunar-javascript')) return 'lunar-vendor';
          if (id.includes('html2canvas')) return 'html2canvas-vendor';
          if (id.includes('firebase') || id.includes('@firebase')) return 'firebase-vendor';
          if (id.includes('vant')) return 'vant-vendor';
          if (
            id.includes('/vue/') ||
            id.includes('/@vue/') ||
            id.includes('/vue-router/') ||
            id.includes('/pinia/')
          ) {
            return 'vue-vendor';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/profile.mobileconfig': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
