# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp>=1.12,<2"]
# ///
"""Exercise discovery and both tools over a real local stdio connection."""
import asyncio
import json
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def check():
    params = StdioServerParameters(
        command=sys.executable,
        args=[str(Path(__file__).with_name("campus_bi.py"))],
    )
    async with stdio_client(params) as streams, ClientSession(*streams) as client:
        await client.initialize()
        names = {tool.name for tool in (await client.list_tools()).tools}
        assert names == {"curriculum_summary", "course_coverage"}
        for name in sorted(names):
            result = await client.call_tool(name, {})
            assert not result.isError, result.content
            data = json.loads(result.content[0].text)
            if name == "course_coverage":
                assert data["courses"]
                for row in data["courses"]:
                    assert row["weeks_present"] + len(row["missing_weeks"]) == row["weeks_expected"]
            else:
                assert len(data["years"]) == 5
                for year in data["years"]:
                    assert sum(year["status"].values()) == year["subjects"]
            print(name, "OK")


asyncio.run(check())
