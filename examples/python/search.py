"""Search the TO BE BLOSSOM catalog over MCP (Streamable HTTP), open a product card, quote delivery.

Read-only: this script never calls place_order_one_click, which creates a real order.
Usage: python search.py [query] [city]    e.g. python search.py "свитер" "Казань"
"""

import asyncio
import sys

from mcp import Client  # official MCP Python SDK, version 2.3 or newer

MCP_URL = "https://backend.platform.tobeblossom.ru/api/mcp"


def text(result):
    return "\n".join(block.text for block in result.content if block.type == "text")


async def main(query="свитер", city="Казань"):
    # Given a URL string, the SDK connects over Streamable HTTP (streamable_http_client).
    async with Client(MCP_URL) as client:
        tools = await client.list_tools()
        print("Tools:", ", ".join(tool.name for tool in tools.tools))

        found = await client.call_tool("search_products", {"query": query, "size": "M", "price_max": 5000})
        print(text(found))
        items = (found.structured_content or {}).get("items", [])
        if found.is_error or not items:
            return
        slug = items[0]["slug"]

        card = await client.call_tool("get_product", {"product": slug})
        print("\n" + text(card))

        delivery = await client.call_tool("delivery_quote", {"city": city, "items": [{"product": slug}]})
        print("\n" + text(delivery))


if __name__ == "__main__":
    asyncio.run(main(*sys.argv[1:3]))
