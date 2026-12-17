# TO BE BLOSSOM MCP server: women's clothing catalog for AI assistants

English | [Русский](README.ru.md)

TO BE BLOSSOM is a Moscow-based women's clothing brand founded in 2016; its official online store is [tobeblossom.ru](https://tobeblossom.ru).

This repository describes the public MCP (Model Context Protocol) server of the TO BE BLOSSOM catalog and shows how to connect to it. The server code is not here: the repository holds the documentation, the registry record and short client examples.

## The server

| | |
|---|---|
| URL | `https://backend.platform.tobeblossom.ru/api/mcp` |
| Transport | Streamable HTTP, stateless: every POST gets a plain JSON response; GET and DELETE return 405 |
| Authentication | none, no API key |
| Protocol versions | `2024-11-05` to `2025-11-25`, agreed in `initialize`; the server also answers `server/discover` |
| Registry name | `ru.tobeblossom/shop` in the [official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=ru.tobeblossom), published 15 Dec 2026 |
| Market | a Russian store: prices in rubles, product data in Russian, delivery by CDEK across Russia and by the brand's own courier in Moscow and the Moscow region |
| Page for people | [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp) (in Russian) |

Product data is in Russian, so Russian queries find more: on 17 Dec 2026 «чёрное платье» returned 43 items and "black dress" returned 12. The server has rate limits, so keep automated tests light.

## Tools

The list below is what `tools/list` returned in production on 17 Dec 2026.

| Tool | What it does | Key parameters | Read-only |
|---|---|---|---|
| `search_products` | Searches items that are in stock. Returns up to 10 items per page: name, color, price (a discounted price always comes with the old price), sizes in stock, product page link, photo link | `query` (required), `color`, `category`, `size`, `price_min`, `price_max`, `only_discounted`, `page` | yes |
| `get_product` | One item: description, composition, price, sizes in stock, other colors, photos, product page link | `product`: slug from the product URL (`061441-gray`) or article number | yes |
| `delivery_quote` | Delivery options and prices to a city for the chosen items: courier, pickup points, parcel lockers, delivery time, whether fitting and payment on receipt are possible | `city`, `items` (`product`, `quantity`) | yes |
| `store_info` | Short facts about the brand, delivery, payment, returns, fitting and contacts, with a link to the page on the site | `topic`: `about`, `delivery`, `payment`, `returns`, `fitting`, `contacts` | yes |
| `place_order_one_click` | Places a real order for one item without payment in the chat (see below) | `product`, `size`, `phone`, `confirmed`; optional `quantity`, `name`, `city`, `comment` | no |

Every tool returns a short Russian text for the model and `structuredContent` for programs. Exact stock counts are not returned, only "in stock / out of stock" per size.

### `place_order_one_click` creates a real order

This tool does not simulate anything. A call with `confirmed: true` creates an order in the store's order system.

- Payment does not happen in the chat. A store manager calls the phone number from the order, confirms the item and size, and agrees on delivery and payment with the shopper.
- Payment on receipt (cash, card or SBP, the Russian Faster Payments System) and fitting are available only with the TO BE BLOSSOM courier in Moscow and the Moscow region. CDEK delivery and all other cities are paid online in advance.
- The order uses the catalog price, including site-wide promotions. Personal loyalty discounts and gift certificates apply only to orders placed in the cart on tobeblossom.ru.
- The phone number is not verified by a code. The model must pass `confirmed: true` only after the shopper has named her phone number herself and confirmed the item, size and price.
- The response contains only the order number.
- For Alice AI, the plugin instruction on tobeblossom.ru/mcp tells the assistant not to order in the chat but to give the product link, so the shopper orders on the website.

For developers: do not call `place_order_one_click` in tests, demos or evaluations, and never with made-up phone numbers. The examples in this repository call read-only tools only.

## Example

Request to an assistant with the connector enabled: "Find a sweater in TO BE BLOSSOM, size M, under 5,000 rubles, and quote delivery to Kazan."

Calls and real responses from production, 17 Dec 2026 (shortened; prices and stock change every day; «было» is the price before the discount):

```text
search_products {"query": "свитер", "size": "M", "price_max": 5000}

Найдено вещей: 6. Показаны 6.
1. Серый свитер, Серый — 3 590 ₽ (было 11 990 ₽), размеры: M, S, XS — https://tobeblossom.ru/products/061441-gray
2. Свитер с высоким горлом, Коричневый — 4 790 ₽ (было 15 990 ₽), размеры: L, M, S, XS — https://tobeblossom.ru/products/061521-brown
3. Свитер с объемными рукавами, Бежевый — 4 790 ₽ (было 11 990 ₽), размеры: L, M, XS — https://tobeblossom.ru/products/061520-beige
...
```

```text
get_product {"product": "061441-gray"}

Серый свитер, Серый — 3 590 ₽ (было 11 990 ₽).
Размеры в наличии: M, S, XS.
Состав: 15% мериноса шерсть, 30% нейлон, 55% акрил.
...
Карточка: https://tobeblossom.ru/products/061441-gray
```

```text
delivery_quote {"city": "Казань", "items": [{"product": "061441-gray"}]}

Доставка в «Казань» (1 шт.):
• ПВЗ СДЭК без примерки: 300 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
• Постамат СДЭК: 300 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
• Курьер СДЭК без примерки: 550 ₽, 2–3 дн., оплата только онлайн заранее, при получении оплатить нельзя
Оплаты при получении на этот адрес нет: заказ оплачивается онлайн заранее (картой, СБП, SberPay или T-Pay). Наложенного платежа нет. Оплата при получении и примерка есть только у курьера TO BE BLOSSOM по Москве и Подмосковью.
```

One item from `structuredContent` of `search_products`:

```json
{
  "slug": "061441-gray",
  "article": "061441",
  "name": "Серый свитер",
  "color": "Серый",
  "price_rub": 3590,
  "old_price_rub": 11990,
  "sizes_in_stock": ["M", "S", "XS"],
  "in_stock": true,
  "is_new": false,
  "short_description": "Свитер прилегающего кроя с комбинированным фактурным узором и воротником стойкой выполнен из теплой и приятной к телу пряжи с шерстью…",
  "url": "https://tobeblossom.ru/products/061441-gray",
  "image_url": "https://backend.platform.tobeblossom.ru/storage/products/011/S4aNDG0HJW.JPG"
}
```

## Connect

The server URL is the same everywhere: `https://backend.platform.tobeblossom.ru/api/mcp`. Menu names below were checked against each product's help pages on 13–14 Dec 2026 and change often. Claude, ChatGPT and Gemini do not list Russia among their supported countries.

### Claude (claude.ai and the desktop app)

- One click: [add to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=TO%20BE%20BLOSSOM&connectorUrl=https%3A%2F%2Fbackend.platform.tobeblossom.ru%2Fapi%2Fmcp). The link only fills in the form; you confirm it yourself.
- Manually: Plugins (in older versions Customize → Connectors) → Add → Add custom connector → paste the URL → Continue → No sign-in → Add. If a Connect button appears, press it.
- In a chat: "+" → Plugins → Connectors → turn on TO BE BLOSSOM.
- The free plan allows one custom connector. On Team and Enterprise plans the organization owner adds it. A connector added on the computer also works in the Claude mobile app.

The desktop app does not need a config file: use the same Plugins menu. If you still prefer `claude_desktop_config.json`, [examples/claude-desktop/claude_desktop_config.json](examples/claude-desktop/claude_desktop_config.json) runs the community npm package `mcp-remote` as a local bridge and needs Node.js. We have not tested that file.

### Claude Code

```bash
claude mcp add --transport http tobeblossom https://backend.platform.tobeblossom.ru/api/mcp
```

If you are signed in to Claude Code with a Claude account that already has the connector on claude.ai, it appears without this command.

### ChatGPT

Only on chatgpt.com in a browser; the mobile app cannot add custom servers. Plugins → "+" → Add custom MCP server → name TO BE BLOSSOM, Server URL, no authentication → tick "I understand and want to continue" → Create as a plugin → Install. In a chat, type "@" and pick TO BE BLOSSOM. Officially this is available on Business, Enterprise and Edu plans; on personal plans the menu item may be missing. Earlier ChatGPT versions kept this under Developer mode.

### Cursor (Grok Build), VS Code and other programs

Programs that read an MCP JSON file accept this entry. If the file already has `mcpServers`, add only the `tobeblossom` entry.

```json
{
  "mcpServers": {
    "tobeblossom": {
      "url": "https://backend.platform.tobeblossom.ru/api/mcp"
    }
  }
}
```

- Grok Build (formerly Cursor): the entry above in its MCP settings.
- VS Code: Chat: Open Customizations → MCP Servers → Add Server, or the entry in `.mcp.json` in the project root or in `~/.copilot/mcp-config.json` with `"type": "http"` next to `url`.
- Zed: Add Remote Server with the URL, or an entry under `context_servers` in the settings.
- Gemini CLI: `gemini mcp add --transport http tobeblossom https://backend.platform.tobeblossom.ru/api/mcp`.
- Perplexity, Mistral Le Chat, Grok, Kimi and the Gemini app: steps are on [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp) (in Russian).

### Alice AI (Yandex), "Действуй!" mode

Custom plugins work in the "Действуй!" mode with the "Алиса Плюс" subscription; Alice AI works in Russia. "Действуй!" → "Плагины" → "+" → name, description, MCP server URL, instruction → "Создать" → "Попробовать" → allow actions. Streamable HTTP and "Без авторизации" are the defaults. Fill in the description and instruction fields: our plugin started working on 14 Dec 2026 after we filled them in and, at the same time, removed `$schema` and `execution` from the tool list; which of the two changes mattered, we did not test. Texts for both fields, the same as on tobeblossom.ru/mcp, are in [README.ru.md](README.ru.md#алиса-ai-режим-действуй).

## Code examples

Both examples connect over Streamable HTTP, list the tools, search for an item in size M up to 5,000 rubles, open the first result and quote delivery. They never call `place_order_one_click`.

```bash
cd examples/js && npm install && node search.mjs "свитер" "Казань"
```

```bash
cd examples/python && pip install -r requirements.txt && python search.py "свитер" "Казань"
```

- [examples/js/search.mjs](examples/js/search.mjs): official TypeScript SDK `@modelcontextprotocol/sdk` 1.32, Node.js 18 or newer.
- [examples/python/search.py](examples/python/search.py): official Python SDK `mcp` 2.3 or newer, Python 3.10 or newer.

Both ran against production on 17 Dec 2026 with exit code 0.

## Compatibility notes

- Send `Accept: application/json, text/event-stream`. Without `text/event-stream` the server answers 406, as the specification allows. The official SDKs send the right header.
- The newest protocol version the server supports is `2025-11-25`. Clients that speak only `2026-07-28` and do not fall back to an older version cannot connect yet; clients in auto mode (the Python SDK, Alice) fall back and work.
- One JSON-RPC message per POST: a batch (an array) gets HTTP 400 with error `-32600`.
- There are no sessions and no event stream: GET and DELETE on the URL return 405.

## What we checked and what we did not

Checked on 14 Dec 2026 from our own accounts: Alice AI called `search_products`; Claude on claude.ai called `search_products`, `delivery_quote` and `store_info`. On 17 Dec 2026 both examples in this repository ran against production.

Not tested live: the ChatGPT app; Claude Code, Grok Build (Cursor), VS Code, Zed and Gemini CLI configurations (taken from their documentation); `claude_desktop_config.json` with `mcp-remote`. We have not placed an order through `place_order_one_click` in production on purpose.

## Data

From the assistant the server receives only tool arguments, such as the search query, plus what any web server sees in a request (IP address, User-Agent). For an order it receives the item, size and phone number and, if the shopper gave them, her name, city and comment. The shopper's chat stays with the assistant; no tool returns her account, past orders or order status. Privacy policy (in Russian): [tobeblossom.ru/info/privacy-policy](https://tobeblossom.ru/info/privacy-policy).

## Links

- Store: [tobeblossom.ru](https://tobeblossom.ru)
- How to connect, for shoppers: [tobeblossom.ru/mcp](https://tobeblossom.ru/mcp)
- [llms.txt](https://tobeblossom.ru/llms.txt)
- Registry record: [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/v0.1/servers?search=ru.tobeblossom), copy in [server.json](server.json)
- Glama: [glama.ai/mcp/connectors/ru.tobeblossom/shop](https://glama.ai/mcp/connectors/ru.tobeblossom/shop)
- Reviews on Yandex: 4.6 from 350 ratings, 266 reviews ([reviews.yandex.ru](https://reviews.yandex.ru/shop/tobeblossom.ru), checked 17 Dec 2026); on the site: 4.7 from 99 item ratings, 55 text reviews ([tobeblossom.ru/otzyvy](https://tobeblossom.ru/otzyvy), 17 Dec 2026)
- Maintained by [Data Insight Technologies](https://github.com/data-insight-technologies), an e-commerce technology company (store platform, CRM, catalogs for AI agents); TO BE BLOSSOM is its project

## License

- Code in `examples/`: [MIT](LICENSE).
- Texts and data outside `examples/` (this README, README.ru.md, server.json, CITATION.cff): [CC BY 4.0](LICENSE-docs), © 2026 TO BE BLOSSOM. Credit "TO BE BLOSSOM, https://tobeblossom.ru" with a link to this repository.

## Contact

support@tobeblossom.ru
