const fs = require('node:fs');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const icons = {
  GRID: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  CLIENTS: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  TASKS: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 9 1 1 2-2m-3 7 1 1 2-2m3-5h3m-3 6h3"/>',
  CHAT: '<path d="M20 11.5a7.5 7.5 0 0 1-11.3 6.5L4 20l1.5-4.7A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 12h.01m3 0h.01m3 0h.01"/>',
  CONNECTIONS: '<path d="M12.5 15.5 11 17a4.2 4.2 0 0 1-6-6l3-3a4.2 4.2 0 0 1 6 0m-2.5.5L13 7a4.2 4.2 0 0 1 6 6l-3 3a4.2 4.2 0 0 1-6 0"/>',
  ADS: '<path d="M3 20h18M6 16v-5m6 5V7m6 9V4"/>',
  ALERT: '<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8M10 20h4"/>',
  REPORT: '<path d="M4 20h16M7 16v-5m5 5V6m5 10V9"/>',
};
const logoPath = path.resolve(__dirname, '../../../site-v1/assets/brand/logo-color.svg');
const svg = `data:image/svg+xml;base64,${fs.readFileSync(logoPath).toString('base64')}`;
let html = source('shell.html')
  .replace('/* CSS */', () => source('style.css'))
  .replace('/* MODEL */', () => source('model.js'))
  .replace('/* SCHEDULE */', () => source('schedule.js'))
  .replace('/* ADS */', () => source('ads.js'))
  .replace('/* COCKPIT */', () => source('cockpit.js'))
  .replace('/* APP */', () => source('app.js'))
  .replace('__LOGO__', svg);
for (const [key, drawing] of Object.entries(icons)) {
  html = html.replace(`__${key}__`, `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`);
}
const output = path.resolve(__dirname, '../../output/dashboard');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'Dashboard Customer Success Engrena.html'), html);
