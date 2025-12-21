import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// 读取版本号
function getVersion() {
  try {
    const versionPath = resolve(__dirname, '../VERSION');
    const version = readFileSync(versionPath, 'utf-8').trim();
    return version;
  } catch (error) {
    console.warn('无法读取 VERSION 文件，使用默认版本号');
    return '1.0.0';
  }
}

export default defineConfig({
  plugins: [vue()],
  define: {
    __APP_VERSION__: JSON.stringify(getVersion())
  },
  server: {
    host: '0.0.0.0', // 允许从网络访问，Android 模拟器可以通过 10.0.2.2 访问
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});


