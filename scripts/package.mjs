import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const extensionDir = join(root, 'TgFixer_Chrome_Desktop');
const manifest = JSON.parse(readFileSync(join(extensionDir, 'manifest.json'), 'utf8'));

const files = ['manifest.json', 'rules.json', 'icon16.png', 'icon48.png', 'icon128.png'];
const entries = {};

for (const file of files) {
  entries[file] = new Uint8Array(readFileSync(join(extensionDir, file)));
}

const archive = zipSync(entries, { level: 9 });
const distDir = join(root, 'dist');
const archiveName = `TgFixer_Desktop_v${manifest.version}.zip`;
const archivePath = join(distDir, archiveName);

mkdirSync(distDir, { recursive: true });
writeFileSync(archivePath, archive);

const sha256 = createHash('sha256').update(archive).digest('hex');
writeFileSync(`${archivePath}.sha256`, `${sha256}  ${archiveName}\n`);

console.log(`Собрано: ${archivePath}`);
console.log(`Размер: ${archive.length} байт`);
console.log(`SHA256: ${sha256}`);
