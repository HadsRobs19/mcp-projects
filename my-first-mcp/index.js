/**
 * ============================================================================
 * MY FIRST MCP SERVER - Timer Tools
 * ============================================================================
 *
 * WHAT IS MCP (Model Context Protocol)?
 * -------------------------------------
 * MCP is a protocol that allows AI assistants (like Claude) to interact with
 * external tools and services. Think of it as a way for AI to "use" your code.
 *
 * This server exposes two "tools" that an AI can call:
 *   1. start_timer - Begin timing a task
 *   2. stop_timer  - Stop timing and get the elapsed time
 *
 * HOW IT WORKS:
 * -------------
 * 1. The AI connects to this server via stdio (standard input/output)
 * 2. The AI can ask "what tools do you have?" (tools/list)
 * 3. The AI can call a tool with parameters (tools/call)
 * 4. This server processes the request and returns a result
 *
 * FILE STORAGE:
 * -------------
 * We use a simple JSON file (timers.json) to store active timers.
 * This allows timers to persist even if the server restarts.
 *
 * ============================================================================
 */

// =============================================================================
// IMPORTS
// =============================================================================

// Import the MCP SDK - this provides the Server class and types we need
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// Import the stdio transport - this allows communication via stdin/stdout
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// Import Node.js file system module for reading/writing timers.json
import fs from "fs";

// Import path module for handling file paths correctly
import path from "path";

// Import z (zod) for parameter validation - comes with the MCP SDK
import { z } from "zod";

// =============================================================================
// CONFIGURATION
// =============================================================================

// Path to our JSON file that stores active timers
// __dirname workaround for ES modules
const TIMERS_FILE = path.join(process.cwd(), "timers.json");

// =============================================================================
// HELPER FUNCTIONS FOR FILE STORAGE
// =============================================================================

/**
 * Reads the timers from the JSON file.
 *
 * HOW FILE STORAGE WORKS:
 * - We store timers as a JSON object: { "taskName": timestamp, ... }
 * - If the file doesn't exist, we return an empty object
 * - Timestamps are stored as milliseconds since Unix epoch (Date.now())
 *
 * @returns {Object} An object mapping task names to start timestamps
 */
function readTimers() {
  try {
    // Check if the file exists
    if (!fs.existsSync(TIMERS_FILE)) {
      // File doesn't exist yet - return empty object
      return {};
    }

    // Read the file contents as a string
    const data = fs.readFileSync(TIMERS_FILE, "utf-8");

    // Parse the JSON string into a JavaScript object
    return JSON.parse(data);
  } catch (error) {
    // If anything goes wrong (corrupted file, etc.), start fresh
    console.error("Error reading timers file:", error.message);
    return {};
  }
}

/**
 * Writes the timers object to the JSON file.
 *
 * @param {Object} timers - The timers object to save
 */
function writeTimers(timers) {
  try {
    // Convert the object to a pretty-printed JSON string
    // The "null, 2" arguments add nice formatting with 2-space indentation
    const data = JSON.stringify(timers, null, 2);

    // Write to the file (creates it if it doesn't exist)
    fs.writeFileSync(TIMERS_FILE, data, "utf-8");
  } catch (error) {
    // Log any write errors
    console.error("Error writing timers file:", error.message);
    throw error; // Re-throw so the tool can report the error
  }
}

/**
 * Formats elapsed time into a human-readable string.
 *
 * @param {number} milliseconds - The elapsed time in milliseconds
 * @returns {string} Formatted string like "5 minutes and 30 seconds"
 */
function formatElapsedTime(milliseconds) {
  // Convert milliseconds to total seconds
  const totalSeconds = Math.floor(milliseconds / 1000);

  // Calculate minutes and remaining seconds
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  // Build the output string
  if (minutes === 0) {
    return `${seconds} second${seconds !== 1 ? "s" : ""}`;
  } else {
    return `${minutes} minute${minutes !== 1 ? "s" : ""} and ${seconds} second${seconds !== 1 ? "s" : ""}`;
  }
}

// =============================================================================
// CREATE THE MCP SERVER
// =============================================================================

/**
 * Create a new MCP server instance.
 *
 * The server needs:
 * - name: A unique identifier for this server
 * - version: The version of your server
 */
const server = new McpServer({
  name: "timer-server",
  version: "1.0.0",
});

// =============================================================================
// REGISTER TOOL: start_timer
// =============================================================================

/**
 * TOOL: start_timer
 *
 * PURPOSE:
 * Starts a timer for a named task by saving the current timestamp.
 *
 * PARAMETERS:
 * - task_name (string): The name of the task to time (e.g., "Homework")
 *
 * BEHAVIOR:
 * - Saves the current timestamp (Date.now()) to timers.json
 * - If a timer with this name already exists, it gets overwritten
 * - Returns a confirmation message
 */
server.tool(
  // Tool name - this is what the AI will use to call this tool
  "start_timer",

  // Description - helps the AI understand when to use this tool
  "Starts a timer for a specific task. Saves the current timestamp to track when the task began.",

  // Parameter schema using Zod - defines what parameters this tool accepts
  {
    // We expect a single parameter called "task_name"
    task_name: z.string().describe("The name of the task to start timing (e.g., 'Homework', 'Meeting')"),
  },

  // Handler function - this runs when the AI calls the tool
  async ({ task_name }) => {
    // Step 1: Get the current timestamp (milliseconds since Jan 1, 1970)
    const startTime = Date.now();

    // Step 2: Read existing timers from the file
    const timers = readTimers();

    // Step 3: Check if this task already has a timer running
    const wasRunning = timers.hasOwnProperty(task_name);

    // Step 4: Save the new start time (overwrites if it existed)
    timers[task_name] = startTime;

    // Step 5: Write the updated timers back to the file
    writeTimers(timers);

    // Step 6: Return a result to the AI
    // MCP tools return an object with "content" array
    let message;
    if (wasRunning) {
      message = `Timer for '${task_name}' has been restarted. Previous timer was overwritten.`;
    } else {
      message = `Timer started for '${task_name}'. Use stop_timer to see elapsed time.`;
    }

    return {
      content: [
        {
          type: "text",
          text: message,
        },
      ],
    };
  }
);

// =============================================================================
// REGISTER TOOL: stop_timer
// =============================================================================

/**
 * TOOL: stop_timer
 *
 * PURPOSE:
 * Stops a running timer and returns the elapsed time.
 *
 * PARAMETERS:
 * - task_name (string): The name of the task to stop
 *
 * BEHAVIOR:
 * - Reads the start time from timers.json
 * - Calculates elapsed time (current time - start time)
 * - Removes the task from timers.json
 * - Returns a formatted elapsed time string
 *
 * ERROR HANDLING:
 * - Returns an error message if the task doesn't exist
 */
server.tool(
  // Tool name
  "stop_timer",

  // Description
  "Stops a running timer and returns the elapsed time. Removes the task from tracking after stopping.",

  // Parameter schema
  {
    task_name: z.string().describe("The name of the task to stop timing"),
  },

  // Handler function
  async ({ task_name }) => {
    // Step 1: Read existing timers
    const timers = readTimers();

    // Step 2: Check if the task exists
    if (!timers.hasOwnProperty(task_name)) {
      // Task not found - return an error message
      return {
        content: [
          {
            type: "text",
            text: `Error: No timer found for '${task_name}'. Make sure you started a timer with this exact name.`,
          },
        ],
        // Mark this as an error response
        isError: true,
      };
    }

    // Step 3: Get the start time
    const startTime = timers[task_name];

    // Step 4: Calculate elapsed time
    const endTime = Date.now();
    const elapsedMs = endTime - startTime;

    // Step 5: Remove the task from timers
    delete timers[task_name];

    // Step 6: Save the updated timers (with task removed)
    writeTimers(timers);

    // Step 7: Format and return the result
    const formattedTime = formatElapsedTime(elapsedMs);

    return {
      content: [
        {
          type: "text",
          text: `Task '${task_name}' took ${formattedTime}.`,
        },
      ],
    };
  }
);

// =============================================================================
// START THE SERVER
// =============================================================================

/**
 * Main function to start the MCP server.
 *
 * HOW MCP COMMUNICATION WORKS:
 * ----------------------------
 * MCP uses "transports" to communicate. The stdio transport means:
 * - Input comes from stdin (standard input)
 * - Output goes to stdout (standard output)
 *
 * This is perfect for AI tools because they can spawn this process
 * and communicate with it through pipes.
 */
async function main() {
  // Create a stdio transport for communication
  const transport = new StdioServerTransport();

  // Connect the server to the transport and start listening
  await server.connect(transport);

  // Log to stderr (not stdout, because stdout is used for MCP messages)
  console.error("Timer MCP Server is running!");
  console.error("Available tools: start_timer, stop_timer");
}

// Run the main function
main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
