/// <reference types="vitest" />
import { execSync } from 'node:child_process';
import { defineConfig, type Plugin, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';

/**
 * The identity of one build.
 *
 * CI has the commit it is building; a local build asks git; a checkout without
 * git falls back to the clock, which is still distinct per build. The value
 * only has to differ between deploys, so any of the three will do.
 */
function resolveBuildId(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 12);
  try {
    return execSync('git rev-parse --short=12 HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return `t${Date.now()}`;
  }
}

/**
 * Write the build id where the running app can read it back.
 *
 * The app compares the id baked into its bundle against `/version.json`, which
 * is fetched fresh, and reloads itself when the two differ. Vite hashes the
 * asset filenames, so a deploy already invalidates them; what goes stale is
 * `index.html`, which names those files, and a client that keeps its own copy
 * of that (an iOS home-screen app does) never sees the new bundle at all.
 * See web-client/src/utils/appVersion.ts.
 */
function versionStamp(buildId: string): Plugin {
  return {
    name: 'hanlearn-version-stamp',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId }),
      });
    },
  };
}

export default defineConfig(async () => {
  const buildId = resolveBuildId();
  const plugins: PluginOption[] = [react(), versionStamp(buildId)];

  // Only the production deploy sets SENTRY_AUTH_TOKEN, so local, PR and
  // staging builds make no source maps and upload nothing. Staging also keeps
  // no Sentry DSN (deploy-staging.yml), so it sends no events (#646).
  const uploadSourceMaps = Boolean(process.env.SENTRY_AUTH_TOKEN);
  if (uploadSourceMaps) {
    plugins.push(
      sentryVitePlugin({
        org: 'hanlearn',
        project: 'hanlearn',
        authToken: process.env.SENTRY_AUTH_TOKEN,
        telemetry: false,
        // The release is the build id, as in version.json, sentry.ts and the
        // SENTRY_RELEASE of the Cloud Functions: one id names one deploy.
        release: { name: buildId, setCommits: { auto: true, ignoreMissing: true } },
        // The maps stay off Hosting: the public must not read the full source.
        // `delete` removes every map from dist/, also when the upload fails.
        // firebase.json also ignores **/*.map.
        sourcemaps: { delete: true },
        // A failed upload costs readable stack traces, never the deploy.
        errorHandler: (err) => {
          console.warn('[sentry-vite-plugin]', err);
        },
      }),
    );
  }

  if (process.env.ANALYZE === 'true') {
    const { visualizer } = await import('rollup-plugin-visualizer');
    plugins.push(
      visualizer({
        filename: 'dist/stats.html',
        open: true,
        gzipSize: true,
      }),
    );
  }

  return {
    plugins,
    define: {
      __BUILD_ID__: JSON.stringify(buildId),
    },
    build: {
      outDir: 'dist',
      sourcemap: uploadSourceMaps ? 'hidden' : false,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-mui': ['@mui/material', '@mui/icons-material'],
            'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore/lite'],
            'vendor-redux': ['redux', 'react-redux', 'redux-thunk'],
            'vendor-sentry': ['@sentry/react'],
          },
        },
      },
    },
    server: {
      port: 3000,
      // The word bank runs the dictionary search of the Cloud Functions. Only
      // that one file is open to the dev server outside web-client/.
      fs: { allow: ['.', '../functions/src/dictionarySearch.ts'] },
    },
    test: {
      testTimeout: 15000,
      projects: [
        {
          extends: true,
          test: {
            name: 'web-client',
            globals: true,
            environment: 'jsdom',
            setupFiles: ['./src/setupTests.ts'],
            exclude: ['**/node_modules/**', '**/e2e/**'],
          },
        },
        {
          // The catalogue resolver of build:dict lives in migration/, which has
          // no test run of its own, so CI runs its tests here. Its own root
          // keeps the dev server's file access inside web-client/.
          test: {
            name: 'migration',
            root: '../migration',
            environment: 'node',
            include: ['*.test.js'],
          },
        },
        {
          // The same for the pure modules of the Cloud Functions, which have no
          // test run of their own either.
          test: {
            name: 'functions',
            root: '../functions',
            environment: 'node',
            include: ['src/**/*.test.ts'],
          },
        },
      ],
    },
  };
});
