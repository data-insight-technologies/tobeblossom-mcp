// Search the TO BE BLOSSOM catalog over MCP (Streamable HTTP), open a product card, quote delivery.
// Read-only: this script never calls place_order_one_click, which creates a real order.
// Usage: node search.mjs [query] [city]    e.g. node search.mjs "свитер" "Казань"
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const MCP_URL = new URL("https://backend.platform.tobeblossom.ru/api/mcp");
const [query = "свитер", city = "Казань"] = process.argv.slice(2);
const text = (result) => result.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");

const client = new Client({ name: "tobeblossom-example", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(MCP_URL));

const { tools } = await client.listTools();
console.log("Tools:", tools.map((t) => t.name).join(", "));

const found = await client.callTool({ name: "search_products", arguments: { query, size: "M", price_max: 5000 } });
console.log(text(found));
const first = found.structuredContent?.items?.[0];

if (!found.isError && first) {
  const card = await client.callTool({ name: "get_product", arguments: { product: first.slug } });
  console.log("\n" + text(card));

  const delivery = await client.callTool({
    name: "delivery_quote",
    arguments: { city, items: [{ product: first.slug }] },
  });
  console.log("\n" + text(delivery));
}

await client.close();
