import { build } from 'esbuild';

// Main bundle
await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  outfile: 'dist/index.js',
  external: [
    // Исключаем Node.js встроенные модули
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
  metafile: true,
});

// Bundle for ConexaSDK
await build({
  entryPoints: ['src/ConexaSDK.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  outfile: 'dist/ConexaSDK.js',
  external: [
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
});

// Bundle for protocols
await build({
  entryPoints: ['src/protocols/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  outfile: 'dist/protocols/index.js',
  external: [
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
});

// Bundle for types
await build({
  entryPoints: ['src/types/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  outfile: 'dist/types/index.js',
  external: [
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
});

// Bundle for utils
await build({
  entryPoints: ['src/utils/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  outfile: 'dist/utils/index.js',
  external: [
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
});

console.log('All bundles created successfully!');
