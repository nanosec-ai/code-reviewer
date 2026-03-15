#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { handleReviewCode } from "./tools/review-code.js";

const server = new McpServer({
  name: "code-reviewer",
  version: "1.0.0",
}, {
  capabilities: { tools: {} },
});

server.registerTool(
  "review_code",
  {
    title: "Review Code",
    description: "Reviews code for bugs, anti-patterns, and security issues",
    inputSchema: {
      code: z.string().describe("The code to review"),
      language: z.string().describe('Programming language: "python" | "typescript" | "go"'),
      context: z.string().optional().describe("Optional: what the code does"),
    },
  },
  async (input) => {
    try {
      const result = await handleReviewCode(input);
      return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }] };
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("code-reviewer MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
