import { build } from 'esbuild';
import { copyFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';

// Main bundle
await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'es2020',
  format: 'esm',
  outfile: 'dist/index.js',
  external: [
    // Исключаем Node.js встроенные модули
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
  metafile: true,
  keepNames: true,
});

// Bundle for ConexaSDK
await build({
  entryPoints: ['src/conexa/ConexaSDK.ts'],
  bundle: true,
  platform: 'node',
  target: 'es2020',
  format: 'esm',
  outfile: 'dist/ConexaSDK.js',
  external: [
    'fs', 'path', 'crypto', 'stream', 'util', 'events', 'buffer'
  ],
  sourcemap: true,
  minify: false,
  treeShaking: false,
  keepNames: true,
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

// Copy deployment folder to dist
const deploymentSource = './deployment';
const deploymentDest = './dist/deployment';

if (existsSync(deploymentSource)) {
  // Create destination directory if it doesn't exist
  if (!existsSync(deploymentDest)) {
    mkdirSync(deploymentDest, { recursive: true });
  }
  
  // Copy deployment.json
  const sourceFile = join(deploymentSource, 'deployment.json');
  const destFile = join(deploymentDest, 'deployment.json');
  
  if (existsSync(sourceFile)) {
    copyFileSync(sourceFile, destFile);
    console.log('Deployment folder copied to dist/');
  }
}

console.log('All bundles created successfully!');
