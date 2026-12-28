import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { mockServer } from './mock/server.js';

// 화면과 API를 같은 주소로 보이게 해서 로그인 쿠키가 그대로 오간다. 포트를 바꾸려면 .env에 FRONTEND_PORT와 SERVER_PORT를 적는다
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    // mock 모드에서는 백엔드 없이 가짜 데이터로 응답
    plugins: [react(), tailwindcss(), mode === 'mock' && mockServer()],
    server: {
      port: Number(env.FRONTEND_PORT || 5174),
      strictPort: true,
      // changeOrigin을 켜면 서버가 다른 주소에서 온 요청으로 보고 403으로 막는다
      proxy: { '/api': { target: `http://127.0.0.1:${env.SERVER_PORT || 8090}`, changeOrigin: false } },
    },
  };
});
