/**
 * Генерує data/data.js (резервну копію data/data.json для відкриття сайту через file://).
 * Запуск: npm run build:data
 */
import { readFileSync, writeFileSync } from 'node:fs';

const json = JSON.parse(readFileSync(new URL('../data/data.json', import.meta.url), 'utf8'));
const banner = '// Автоматично згенеровано з data/data.json (npm run build:data). Не редагуйте вручну.\n';

writeFileSync(new URL('../data/data.js', import.meta.url), `${banner}window.MDP_DATA = ${JSON.stringify(json, null, 2)};\n`);
console.log('data/data.js оновлено');
