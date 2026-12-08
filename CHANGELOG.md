# Changelog

Все заметные изменения проекта. Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [Semantic Versioning](https://semver.org/lang/ru/).

## [1.0.0] — 2026-12-08

Первый публичный релиз.

### Возможности

- Прямые ссылки `t.me`, `telegram.me`, `telegram.dog` открываются в Telegram Desktop через `tg://`.
- Каналы, посты, комментарии (`.../<post>/<comment>` и `?comment=`), приватные каналы (`/c/`), превью (`/s/`) и приглашения (`+`, `joinchat`).
- Payload ботов: `?start=`, `?startgroup=`, `?startapp=`.
- Разворачивание ссылок `youtube.com/redirect?q=...` и `m.youtube.com`, включая комментарии и ботов.
- Служебные страницы Telegram (`share`, `login`, `proxy`, `addstickers` и другие) остаются в браузере.

### Технические детали

- Manifest V3, только декларативные правила `declarativeNetRequest`, без JavaScript и сетевых запросов.
- 19 правил, приоритеты 5000–10000; YouTube-ссылки идут цепочкой `youtube.com` → `https://t.me` → `tg://`.
- `host_permissions` ограничены `t.me`, `telegram.me`, `telegram.dog`, `youtube.com`: без них Chrome не применяет редирект на `tg://`.
- Проверка `npm run validate` (19 правил, 29 URL) и сборка `npm run package`.
- GitHub Actions: CI на push/PR и Release по тегу `v*`.

### Ограничения

- Нужен установленный Telegram Desktop с обработчиком `tg://`.
- Перехватываются только переходы верхнего уровня (`main_frame`).
- Обёртки `vk.com/away.php`, `google.com/url?q=`, `l.facebook.com/l.php?u=` и `web.telegram.org` пока не поддерживаются.
