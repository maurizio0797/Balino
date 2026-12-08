import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // www/ is the folder the Android app is packed from
  build: { outDir: 'www' },
});
