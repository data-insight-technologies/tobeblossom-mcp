# MCP-сервер TO BE BLOSSOM: каталог женской одежды для ИИ-ассистентов

[English](README.md) | Русский

TO BE BLOSSOM — московский бренд женской одежды, основан в 2016 году; официальный магазин — [tobeblossom.ru](https://tobeblossom.ru).

Здесь описан открытый MCP-сервер (Model Context Protocol) каталога TO BE BLOSSOM и как к нему подключиться. Кода сервера в репозитории нет: только описание, запись реестра и короткие примеры клиента.

## Сервер

| | |
|---|---|
| Адрес | `https://backend.platform.tobeblossom.ru/api/mcp` |
| Транспорт | Streamable HTTP без сессий: на каждый POST — обычный JSON, GET и DELETE отвечают 405 |
| Вход | не нужен, ключа нет |
| Версии протокола | от `2024-11-05` до `2025-11-25`, версия выбирается в `initialize`; `server/discover` сервер тоже понимает |
| Реестр | `ru.tobeblossom/shop` в [официальном реестре MCP](https://registry.modelcontextprotocol.io/v0.1/servers?search=ru.tobeblossom), запись с 15.12.2026 |
| Рынок | российский магазин: цены в рублях, карточки по-русски, доставка СДЭК по России и курьер TO BE BLOSSOM по Москве и Подмосковью |
| Страница для покупательниц | [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp) |

У сервера есть пределы частоты запросов: автотесты гоняйте понемногу.

## Инструменты

Список — ответ `tools/list` на проде 17.12.2026.

| Инструмент | Что делает | Главные параметры |
|---|---|---|
| `search_products` | ищет вещи в наличии, до 10 на странице: название, цвет, цена (со скидкой — вместе с прежней), размеры в наличии, ссылки на карточку и фото | `query` (обязательно), `color`, `category`, `size`, `price_min`, `price_max`, `only_discounted`, `page` |
| `get_product` | карточка вещи: описание, состав, цена, размеры в наличии, другие цвета, фото | `product` — slug из ссылки (`061441-gray`) или артикул |
| `delivery_quote` | способы и цена доставки в город: курьер, ПВЗ, постамат, срок, есть ли примерка и оплата при получении | `city`, `items` |
| `store_info` | справка о бренде, доставке, оплате, возврате, примерке, контактах со ссылкой на страницу сайта | `topic`: `about`, `delivery`, `payment`, `returns`, `fitting`, `contacts` |
| `place_order_one_click` | оформляет настоящий заказ одной вещи без оплаты в чате | `product`, `size`, `phone`, `confirmed`; по желанию `quantity`, `name`, `city`, `comment` |

Первые четыре только читают. Точных остатков сервер не отдаёт: по размеру — «есть» или «нет».

### `place_order_one_click` — настоящий заказ

Вызов с `confirmed: true` создаёт заказ в системе магазина.

- Оплаты в чате нет. Менеджер магазина звонит по номеру из заказа, подтверждает вещь и размер, договаривается о доставке и оплате.
- Оплата при получении (наличными, картой, СБП) и примерка — только у курьера TO BE BLOSSOM по Москве и Подмосковью. СДЭК и другие города — оплата онлайн заранее.
- Цена — каталожная, акция сайта учитывается. Накопительная скидка и сертификат работают только в корзине на сайте.
- Номер кодом не подтверждается. `confirmed: true` модель передаёт, только когда покупательница сама назвала телефон и подтвердила вещь, размер и цену.
- В ответе только номер заказа.
- Для Алисы AI инструкция плагина на tobeblossom.ru/mcp велит заказ в чате не оформлять, а дать ссылку на карточку: заказ оформляют на сайте.

Разработчикам: не вызывайте `place_order_one_click` в тестах, демонстрациях и замерах и никогда — с выдуманным номером. Примеры в репозитории зовут только чтение.

## Пример

Просьба к ассистенту: «Найди в TO BE BLOSSOM свитер размера M до 5 000 ₽ и посчитай доставку в Казань». Ассистент вызывает `search_products` {"query": "свитер", "size": "M", "price_max": 5000}, затем `get_product` и `delivery_quote`. Ответы прода 17.12.2026, сокращено:

```text
Найдено вещей: 6. Показаны 6.
1. Серый свитер, Серый — 3 590 ₽ (было 11 990 ₽), размеры: M, S, XS — https://tobeblossom.ru/products/061441-gray
2. Свитер с высоким горлом, Коричневый — 4 790 ₽ (было 15 990 ₽), размеры: L, M, S, XS — https://tobeblossom.ru/products/061521-brown
...
Серый свитер, Серый — 3 590 ₽ (было 11 990 ₽).
Размеры в наличии: M, S, XS.
Состав: 15% мериноса шерсть, 30% нейлон, 55% акрил.
...
Доставка в «Казань» (1 шт.):
• ПВЗ СДЭК без примерки: 300 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
• Постамат СДЭК: 300 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
• Курьер СДЭК без примерки: 550 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
Оплаты при получении на этот адрес нет: заказ оплачивается онлайн заранее (картой, СБП, SberPay или T-Pay). Наложенного платежа нет. Оплата при получении и примерка есть только у курьера TO BE BLOSSOM по Москве и Подмосковью.
```

Цены и наличие меняются каждый день. Полный пример с `structuredContent` — в [README.md](README.md#example).

## Как подключить

Адрес везде один: `https://backend.platform.tobeblossom.ru/api/mcp`. Пункты меню сверены со справками сервисов 13–14.12.2026 и часто меняются. У Claude, ChatGPT и Gemini России нет в списках поддерживаемых стран.

### Claude

- Кнопкой: [добавить в Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=TO%20BE%20BLOSSOM&connectorUrl=https%3A%2F%2Fbackend.platform.tobeblossom.ru%2Fapi%2Fmcp) — ссылка только заполняет форму, подтверждаете вы.
- Вручную, на claude.ai или в приложении для компьютера: Plugins (в старой версии Customize → Connectors) → Add → Add custom connector → адрес → Continue → No sign-in → Add. Появилась кнопка Connect — нажмите.
- В чате: «+» → Plugins → Connectors → включить TO BE BLOSSOM.
- На бесплатном тарифе — один свой коннектор; в Team и Enterprise его добавляет владелец организации. Добавленный на компьютере работает и в приложении на телефоне.
- Файл настроек приложению для компьютера не нужен. Вариант с файлом — [examples/claude-desktop/claude_desktop_config.json](examples/claude-desktop/claude_desktop_config.json) через пакет `mcp-remote` (нужен Node.js), мы его не проверяли.
- Claude Code: `claude mcp add --transport http tobeblossom https://backend.platform.tobeblossom.ru/api/mcp`.

### ChatGPT

Только chatgpt.com в браузере. Plugins → «+» → Add custom MCP server → название TO BE BLOSSOM, Server URL, способ входа — без авторизации → «I understand and want to continue» → Create as a plugin → Install. В чате — «@» и TO BE BLOSSOM. Официально — тарифы Business, Enterprise и Edu; на личных пункта может не быть. Раньше это было в режиме разработчика (Developer mode).

### Cursor (Grok Build), VS Code и другие программы

```json
{
  "mcpServers": {
    "tobeblossom": {
      "url": "https://backend.platform.tobeblossom.ru/api/mcp"
    }
  }
}
```

Если в файле уже есть `mcpServers`, добавьте только запись `tobeblossom`. VS Code: Chat: Open Customizations → MCP Servers → Add Server, или файлы `.mcp.json` в корне проекта и `~/.copilot/mcp-config.json` с `"type": "http"` рядом с `url`. Zed: Add Remote Server или раздел `context_servers`. Gemini CLI: `gemini mcp add --transport http tobeblossom https://backend.platform.tobeblossom.ru/api/mcp`. Perplexity, Mistral Le Chat, Grok, Kimi и приложение Gemini — шаги на [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp).

### Алиса AI, режим «Действуй!»

Свои плагины работают в режиме «Действуй!» с подпиской «Алиса Плюс», в обычном чате — нет. «Действуй!» → «Плагины» → «+» → форма «Новый плагин» → «Создать» → «Попробовать» → разрешить действия. «Streamable HTTP» и «Без авторизации» стоят по умолчанию. Тексты для формы — те же, что на [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp).

- Название: `TO BE BLOSSOM`
- Описание (заполнить обязательно, иначе плагин у нас не открывался):

  ```text
  Каталог женской одежды TO BE BLOSSOM: поиск моделей в наличии, карточка с размерами и ценой, доставка по России, справка о магазине. Сайт и контакты — tobeblossom.ru
  ```

- Адрес MCP-сервера: `https://backend.platform.tobeblossom.ru/api/mcp`
- Инструкция:

  ```text
  Ищи модели TO BE BLOSSOM инструментами этого плагина. Называй только то, что вернули инструменты: модели, цены, размеры в наличии и ссылки на tobeblossom.ru. Модель со скидкой называй вместе с прежней ценой. Заказ в чате не оформляй: дай ссылку на карточку, заказ оформляется на сайте.
  ```

14.12.2026 плагин заработал после двух правок разом: заполнили «Описание» и «Инструкцию» и убрали `$schema` и `execution` из списка инструментов. Какая из двух решила дело, не проверяли. В тот день в «Инструкции» стоял общий текст сервера из `initialize`; текст выше короче и без заказа.

## Примеры кода

Оба примера подключаются по Streamable HTTP, выводят список инструментов, ищут вещь размера M до 5 000 ₽, открывают первую и считают доставку. Заказ не оформляют.

```bash
cd examples/js && npm install && node search.mjs "свитер" "Казань"
cd examples/python && pip install -r requirements.txt && python search.py "свитер" "Казань"
```

JavaScript — официальный SDK `@modelcontextprotocol/sdk` 1.32 (Node.js 18+), Python — официальный SDK `mcp` 2.3+ (Python 3.10+). Оба отработали против прода 17.12.2026.

## Совместимость

- Заголовок `Accept: application/json, text/event-stream`. Без `text/event-stream` сервер отвечает 406, как разрешает спецификация. Официальные SDK шлют нужный заголовок.
- Новейшая версия протокола у сервера — `2025-11-25`. Клиент, который знает только `2026-07-28` и не откатывается на старую версию, пока не подключится; клиенты в режиме auto (Python SDK, Алиса) откатываются и работают.
- Одно сообщение JSON-RPC на POST: пачка (массив) получает HTTP 400 с ошибкой `-32600`.
- Сессий и потока событий нет: GET и DELETE отвечают 405.

## Что проверено

14.12.2026 из своих аккаунтов: Алиса AI вызвала `search_products`; Claude на claude.ai — `search_products`, `delivery_quote` и `store_info`. 17.12.2026 оба примера отработали против прода. Живьём не проверяли: приложение ChatGPT, настройки Claude Code, Grok Build, VS Code, Zed, Gemini CLI (взяты из их справок), файл с `mcp-remote`. Заказ через `place_order_one_click` на проде нарочно не оформляли.

## Данные

От ассистента сервер получает только аргументы вызова, например текст поиска, и то, что видит в запросе любой веб-сервер (IP-адрес, User-Agent). Для заказа — вещь, размер, телефон, а если покупательница назвала, — имя, город и пожелание. Переписка остаётся у ассистента; личный кабинет, прошлые заказы и статус заказа ни один инструмент не отдаёт. [Политика конфиденциальности](https://tobeblossom.ru/info/privacy-policy).

## Ссылки

- Магазин: [tobeblossom.ru](https://tobeblossom.ru)
- Как подключить: [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp)
- [llms.txt](https://tobeblossom.ru/llms.txt)
- Запись реестра: [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/v0.1/servers?search=ru.tobeblossom), копия — [server.json](server.json)
- Glama: [glama.ai/mcp/connectors/ru.tobeblossom/shop](https://glama.ai/mcp/connectors/ru.tobeblossom/shop)
- Отзывы в Яндексе: 4,6 по 350 оценкам, 266 отзывов ([reviews.yandex.ru](https://reviews.yandex.ru/shop/tobeblossom.ru), 17.12.2026); на сайте: 4,7 по 99 оценкам вещей, 55 отзывов с текстом ([tobeblossom.ru/otzyvy](https://tobeblossom.ru/otzyvy), 17.12.2026)
- Ведёт [Data Insight Technologies](https://github.com/data-insight-technologies) — технологии для интернет-торговли (платформа магазина, CRM, каталоги для ИИ-агентов); TO BE BLOSSOM — её проект

## Лицензия

Код в `examples/` — [MIT](LICENSE). Тексты и данные вне `examples/` (README, server.json, CITATION.cff) — [CC BY 4.0](LICENSE-docs), © 2026 TO BE BLOSSOM: при копировании укажите «TO BE BLOSSOM, https://tobeblossom.ru» и ссылку на этот репозиторий.

## Контакт

support@tobeblossom.ru
