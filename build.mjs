import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const file of ['index.html', 'styles.css', 'app.js', 'manus-routes.json']) {
  const src = path.join(__dirname, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, file));
  }
}

const assetsDir = path.join(__dirname, 'assets');
if (fs.existsSync(assetsDir)) {
  fs.cpSync(assetsDir, path.join(distDir, 'assets'), { recursive: true });
}

const publicAssetsDir = path.join(__dirname, 'public', 'assets');
if (fs.existsSync(publicAssetsDir)) {
  fs.cpSync(publicAssetsDir, path.join(distDir, 'public', 'assets'), { recursive: true });
  fs.cpSync(publicAssetsDir, path.join(distDir, 'assets'), { recursive: true });
}

console.log('Static build generated in dist/');
