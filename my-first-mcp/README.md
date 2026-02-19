# Project Timer MCP Server

## Overview

This MCP server adds a simple project timer capability to Claude Code. It allows the AI to start and stop named timers and calculate how long a task took. The server demonstrates how MCP tools extend AI coding environments with custom functionality.

## Tools

- **start_timer(task_name)**
  Starts a timer for a given task and stores the start time in a local `timers.json` file.

- **stop_timer(task_name)**
  Stops the timer, calculates elapsed time in minutes and seconds, removes the task from storage, and returns a formatted result.

## Installation

1. Run `npm install`
2. Start the server with `node index.js`
3. Register it with Claude:
   ```bash
   claude mcp add --transport stdio project-timer -- node /full/path/to/index.js
   ```

## Example Usage

Start a timer:
```
Start a timer for "MCP Homework"
```

Stop the timer:
```
Stop the timer for "MCP Homework"
```

The tool will return the total elapsed time.

## Notes

This server stores timers locally and only tracks one active timer per task name.
