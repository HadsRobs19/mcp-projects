# PROCESS.md

## What I Built

I built a Project Timer MCP server that adds two tools to Claude Code: `start_timer` and `stop_timer`. The server allows the AI to track how long a named task takes by storing timestamps in a local JSON file.

I chose this idea because it was simple enough to complete within the assignment timeframe but still demonstrated file storage, multiple tools, and real-world usefulness.

## How Claude Code Helped

Claude Code helped generate the initial MCP server structure using the `@modelcontextprotocol/sdk`. I used a detailed prompt specifying the tool names, parameters, file storage requirements, and error handling.

One effective prompt asked it to include clear comments explaining how MCP works. Another helpful prompt was pasting an error message and asking Claude to explain what it meant and how to fix it.

## Debugging Journey

The main challenge was configuration. Initially, I had to ensure I used the full absolute file path when registering the server with `claude mcp add`. Using a relative path caused the server not to appear. Restarting Claude Code completely was also necessary for the tools to register properly.

## How MCP Works

MCP (Model Context Protocol) allows AI tools to communicate with external servers through a standardized interface. My server runs locally and communicates with Claude Code via stdio. When Claude calls a tool, it sends a structured request to the server, which executes the logic and returns a response. This architecture allows AI tools to extend their capabilities beyond built-in functions.

## What I'd Do Differently

If I extended this project, I would add persistent session history, allow multiple concurrent timers, and improve validation for edge cases.
