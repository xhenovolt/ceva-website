import "server-only";
import { neon } from "@neon/ai-sdk-provider";
import { generateText } from "ai";
import { getEnv } from "./env";

const MODEL = "meta-llama-3-3-70b-instruct";

const RULES =
  "You help staff of a Ugandan community organisation edit website text. Use plain English. " +
  "Use only facts in the text you are given. Never add names, numbers, dates, quotes or results.";

/**
 * Suggests a clearer version of existing text. Staff review it; nothing is saved here.
 * @param {string} text
 */
export async function suggestClearerText(text) {
  getEnv("ai");
  const result = await generateText({
    model: neon(MODEL),
    system: RULES,
    prompt: `Rewrite this so it is clear and short. Return only the new text.\n\n${text}`,
    maxOutputTokens: 600,
    maxRetries: 1,
  });
  return result.text.trim();
}
