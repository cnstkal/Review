import { defineConfig } from 'vite';

// GitHub Pages(cnstkal.github.io/Review/)에서는 하위 경로를 붙여야 빌드 파일이 제대로 열림
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/Review/' : '/',
});
