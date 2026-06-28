// Central Anthropic client + model id + a JSON-constrained call helper.
// Every player agent and the Judge agent route through callClaudeJSON.
import Anthropic from "@anthropic-ai/sdk";

// Pinned by the build spec. One place to change the model for the whole app.
export const MODEL = "claude-sonnet-4-6";

let client = null;

export function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Copy backend/.env.example to backend/.env and add your key."
      );
    }
    client = new Anthropic();
  }
  return client;
}

/**
 * Call Claude and get back a JSON object validated against `schema`
 * (structured outputs). Thinking is disabled for speed — a play fires
 * ~14 player calls in parallel plus one Judge call.
 *
 * @param {string} prompt   - the full user prompt
 * @param {object} schema   - JSON Schema (must have additionalProperties:false + required)
 * @param {object} [opts]
 * @param {number} [opts.maxTokens=1024]
 * @returns {Promise<object>} parsed object matching the schema
 */
export async function callClaudeJSON(prompt, schema, opts = {}) {
  const { maxTokens = 1024 } = opts;
  const resp = await getClient().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    thinking: { type: "disabled" },
    output_config: { format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = resp.content.find((b) => b.type === "text");
  if (!textBlock) {
    throw new Error("Claude returned no text block");
  }
  return JSON.parse(textBlock.text);
}
