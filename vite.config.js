import { defineConfig } from 'vite';
import compression from 'vite-plugin-compression';

export default defineConfig({
    base: './',
    build: {
        target: 'es2020', // Compatibilité Chromebook & Safari
        assetsInlineLimit: 0,
        minify: 'esbuild',
        sourcemap: false
    },
    plugins: [
        // Génère les artefacts compressés Gzip et Brotli pour la mise en production
        compression({ algorithm: 'gzip', ext: '.gz' }),
        compression({ algorithm: 'brotliCompress', ext: '.br' })
    ]
});