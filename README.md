<div align="center">

<img src="TgFixer_Chrome_Desktop/icon128.png" width="96" height="96" alt="TgFixer Desktop">

# TgFixer Desktop

**Ссылки Telegram открываются сразу в Telegram Desktop — без загрузки сайта t.me.**

[![Версия](https://img.shields.io/badge/версия-1.0.0-3b82f6?style=flat-square)](CHANGELOG.md) [![Chrome](https://img.shields.io/badge/Chrome-101%2B-fbbc05?style=flat-square&logo=googlechrome&logoColor=white)](https://www.google.com/chrome/) [![Лицензия](https://img.shields.io/badge/лицензия-GPL--3.0-22c55e?style=flat-square)](LICENSE) [![Данные](https://img.shields.io/badge/данные-не%20собираются-brightgreen?style=flat-square)](#приватность) [![NetFix](https://img.shields.io/badge/совместимо%20с-NetFix-8b5cf6?style=flat-square)](https://github.com/rupleide/NetFix)

</div>

---

## Что это

TgFixer Desktop — маленькое расширение для Chrome и других десктопных Chromium-браузеров. Оно перехватывает переходы по ссылкам `t.me`, `telegram.me` и `telegram.dog` и сразу передаёт их в **Telegram Desktop** через протокол `tg://`. Страница `t.me` при этом не загружается.

Расширение также разворачивает ссылки вида `youtube.com/redirect?q=https%3A%2F%2Ft.me%2F...`, которые YouTube подставляет в описаниях видео.

Внутри нет JavaScript, фонового процесса и сетевых запросов: только декларативные правила Chrome (`declarativeNetRequest`).

## Поддерживаемые ссылки

| Ссылка | Что откроется |
|---|---|
| `t.me/<name>` | канал или чат |
| `t.me/<name>/<post>` | конкретный пост |
| `t.me/<name>/<post>/<comment>` | комментарий к посту |
| `t.me/<name>/<post>?comment=<id>` | комментарий к посту |
| `t.me/c/<channel>/<post>` | пост в приватном канале |
| `t.me/s/<name>` | превью канала |
| `t.me/s/<name>/<post>` | пост в превью |
| `t.me/+<invite>` | приглашение в чат |
| `t.me/joinchat/<invite>` | приглашение в чат |
| `t.me/<bot>?start=<payload>` | бот с payload |
| `t.me/<bot>?startgroup=<payload>` | бот с payload для группы |
| `t.me/<bot>?startapp=<payload>` | мини-приложение с payload |
| `youtube.com/redirect?q=...` | то же самое, что и ссылка внутри `q` |
| `m.youtube.com/redirect?q=...` | то же самое |

Служебные страницы Telegram (`t.me/share`, `t.me/login`, `t.me/proxy`, `t.me/addstickers` и подобные) **специально не перенаправляются** — их должен открывать браузер.

## Установка

### Из магазина

Публикация в Chrome Web Store готовится. После публикации ссылка появится здесь и в [Releases](https://github.com/Lernerer/tgfixer/releases/latest).

### Вручную из GitHub

1. Скачай `TgFixer_Desktop_v1.0.0.zip` со страницы [Releases](https://github.com/Lernerer/tgfixer/releases/latest).
2. Распакуй архив в любую постоянную папку.
3. Открой `chrome://extensions`.
4. Включи **Режим разработчика**.
5. Нажми **Загрузить распакованное расширение** и выбери папку, в которой лежит `manifest.json`.
6. Убедись, что расширение включено и в нём нет ошибок.

Для Edge: `edge://extensions` → **Разрешить расширения из других магазинов** (если нужно) → **Загрузить распакованное**. В Brave, Vivaldi, Opera и Yandex Browser путь аналогичный.

После установки ничего настраивать не нужно. Проверь переход по `https://t.me/durov/1`: должна открыться страница Telegram Desktop, а не сайт. Chrome может спросить подтверждение открытия внешнего приложения — разреши переход.

## Если не работает

- **Открывается сайт t.me.** Проверь, что расширение включено, в `chrome://extensions` нет ошибок, а в разрешениях есть доступ к `t.me`. Без `host_permissions` Chrome не применяет редирект на `tg://`. Также проверь, что Telegram Desktop установлен и открывает `tg://`.
- **`about:blank#blocked`.** Chrome заблокировал переход на внешний протокол. Проверь политики безопасности браузера.
- **Не открываются ссылки из YouTube.** Скопируй ссылку правой кнопкой («Копировать адрес ссылки») и проверь, что она начинается с `https://www.youtube.com/redirect?` или `https://m.youtube.com/redirect?`.
- **Ничего не происходит.** Открой `chrome://extensions`, нажми «Ошибки» на карточке расширения и приложи текст к issue.

## Как это работает

- Manifest V3, разрешение `declarativeNetRequest`, одно статическое правило-ресурс `rules.json`.
- Правила срабатывают только на навигацию верхнего уровня (`main_frame`).
- Прямые ссылки `t.me` → `tg://resolve`, `tg://join`, `tg://privatepost` и т.д.
- Ссылки YouTube сначала переводятся в `https://t.me/...`, а затем правилами для `t.me` — в `tg://...`. Это двухшаговая цепочка: Chrome перепроверяет правила для нового URL, но не делает сетевой запрос к `t.me`. Такой обход нужен, потому что прямой редирект с чужого домена на кастомную схему `tg://` Chrome может заблокировать (`about:blank#blocked`).
- Приоритеты правил — 5000–10000. Это выше типичных правил других расширений; служебные страницы Telegram имеют приоритет 10000 и не перехватываются.
- Доступ к сайтам ограничен только `t.me`, `telegram.me`, `telegram.dog` и `youtube.com` (`host_permissions`). Без него Chrome 158 не применяет редирект на кастомную схему `tg://` — страница просто загружается как обычно.

## Совместимость

| Браузер | Поддержка |
|---|---|
| Chrome, Edge, Brave, Vivaldi, Opera, Yandex Browser, Arc, Chromium | ✅ десктопные версии |
| Chrome для Android, Edge для Android | ❌ мобильные браузеры не поддерживают расширения |
| Firefox | ❌ отдельный порт не делался |
| Safari | ❌ не поддерживается |

Требования: Chrome 101+ (или совместимый Chromium), установленный Telegram Desktop, который зарегистрировал обработчик `tg://`.

## Приватность

- Расширение не собирает и не передаёт данные.
- Нет аналитики, трекеров, удалённого кода и сетевых запросов.
- Нет доступа к содержимому страниц: расширение не читает и не изменяет текст, историю или аккаунты.
- Разрешения: `declarativeNetRequest` и доступ только к `t.me`, `telegram.me`, `telegram.dog`, `youtube.com`.
- Когда браузер открывает `tg://`, дальнейшую обработку выполняет операционная система и Telegram Desktop; данные внутри Telegram регулируются [политикой приватности Telegram](https://telegram.org/privacy).

## Ограничения

- Нужен установленный Telegram Desktop с обработчиком `tg://`. Без него ссылка может не открыться.
- Обрабатываются только переходы верхнего уровня. Ссылки внутри iframe и подгрузка через JavaScript не перехватываются.
- Пока не поддерживаются обёртки `vk.com/away.php`, `google.com/url?q=`, `l.facebook.com/l.php?u=` и `web.telegram.org`. Это кандидаты на следующие версии.
- Некоторые ссылки могут не существовать (например, `t.me/durov/1/2`) — тогда Telegram покажет ошибку, но это не ошибка расширения.

## Лицензия

GPL-3.0. См. [LICENSE](LICENSE).

Проект не связан с Telegram Messenger Inc. и не является официальным клиентом Telegram.

---

<details>
<summary>English</summary>

**TgFixer Desktop** is a tiny Manifest V3 extension that opens `t.me`, `telegram.me` and `telegram.dog` links in Telegram Desktop without loading the website. It also unwraps `youtube.com/redirect?q=...` links.

- No JavaScript, no background worker, no network requests.
- No data collection. Permissions: `declarativeNetRequest` and host access only to `t.me`, `telegram.me`, `telegram.dog`, `youtube.com`.
- Chrome 101+ and other desktop Chromium browsers.
- Works alongside [NetFix](https://github.com/rupleide/NetFix).
- Licensed under GPL-3.0.

</details>
