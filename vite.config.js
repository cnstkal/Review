import { defineConfig } from 'vite';

// GitHub Pages(cnstkal.github.io/<저장소 이름>/)에서는 하위 경로를 붙여야 빌드 파일이 제대로 열림
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
export default defineConfig({
  base: process.env.GITHUB_ACTIONS && repo ? `/${repo}/` : '/',
});
