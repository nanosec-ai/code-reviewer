import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "../prompt/system.js";
import type { ReviewCodeInput, ReviewCodeOutput } from "../types/index.js";

const client = new Anthropic();

function formatInput(input: ReviewCodeInput): string {
  let prompt = `Review the following ${input.language} code:\n\n\`\`\`${input.language}\n${input.code}\n\`\`\``;
  if (input.context) {
    prompt += `\n\nContext: ${input.context}`;
  }
  return prompt;
}

function parseOutput(raw: string): ReviewCodeOutput {
  const cleaned = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  return JSON.parse(cleaned) as ReviewCodeOutput;
}

export async function handleReviewCode(input: ReviewCodeInput): Promise<ReviewCodeOutput> {
  const msg = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: formatInput(input) }],
  });

  const raw = msg.content[0].type === "text" ? msg.content[0].text : "";
  return parseOutput(raw);
}
