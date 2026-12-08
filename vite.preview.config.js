import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [preact(), viteSingleFile()],
  base: './',
  define: { __APP_VERSION__: JSON.stringify('preview') },
  build: { outDir: '/home/claude/preview', emptyOutDir: true, assetsInlineLimit: 100000000, cssCodeSplit: false, target: 'es2019' },
});
