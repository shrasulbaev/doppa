// Собирает публичную страницу политики конфиденциальности для GitHub Pages из того же текста, что в приложении.
// Запуск: npm run privacy-page (почта берётся из EXPO_PUBLIC_SUPPORT_EMAIL в .env)
import { writeFileSync } from 'node:fs';

import { PRIVACY_UPDATED, privacyPolicy } from '../src/lib/legal.ts';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const email = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';
const linkify = (t: string) => (email ? esc(t).replace(esc(email), `<a href="mailto:${esc(email)}">${esc(email)}</a>`) : esc(t));

const body = privacyPolicy(email)
  .map((s) => `<h2>${esc(s.title)}</h2>\n${s.paragraphs.map((p) => `<p>${linkify(p)}</p>`).join('\n')}`)
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Doppa — политика конфиденциальности</title>
<style>
  body { font: 17px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1d2733; background: #f4f8fc; margin: 0; }
  main { max-width: 680px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 30px; line-height: 1.2; margin: 0 0 4px; }
  h2 { font-size: 21px; margin: 28px 0 8px; }
  p { margin: 0 0 12px; }
  .muted { color: #5d6b7a; font-size: 15px; }
  a { color: #1872b8; }
</style>
</head>
<body>
<main>
<h1>Doppa — политика конфиденциальности</h1>
<p class="muted">Приложение для изучения уйгурского языка. Обновлено ${esc(PRIVACY_UPDATED)}.</p>
${body}
</main>
</body>
</html>
`;

writeFileSync(new URL('../docs/privacy/index.html', import.meta.url), html);
console.log('docs/privacy/index.html');
