import axios from "axios";

/**
 * AI customer-support agent (AiServices).
 *
 * Contract — POST {AGENT_URL}/chat
 *   headers: Authorization: Bearer <jwt>      (same token the storefront already holds)
 *   body:    { message: string, thread_id: string }
 *   returns: {
 *     reply: string,                              // the agent's short text answer
 *     cards?: { type, data }[],                   // structured tool results, rendered as UI
 *     tools_used?: string[]                       // names of the tools called this turn
 *   }
 *
 * card types: products | cart | orders | order_detail | wallet | payments | notifications
 */
// >>> Put your agent server's URL here (no trailing slash) <<<
export const AGENT_URL = "https://stunning-barnacle-x5xvjwv56qvg266g9-8000.app.github.dev";

const agentClient = axios.create({ baseURL: AGENT_URL, timeout: 90_000 });

agentClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Tools that change backend state — after one of these runs the storefront
// re-fetches cart / orders / wallet / notifications so the nav badges stay correct.
const MUTATING_TOOLS = new Set([
  "addToCart",
  "place_order",
  "place_direct_order",
  "topUp",
  "delete_notification",
]);

export const changedBackendState = (toolsUsed = []) => toolsUsed.some((n) => MUTATING_TOOLS.has(n));

/** Sends one user message, returns { reply, cards, toolsUsed }. */
export async function sendAgentMessage(message, threadId) {
  const { data } = await agentClient.post("/chat", { message, thread_id: threadId });

  // Be forgiving about the exact shape the backend returns.
  if (typeof data === "string") return { reply: data, cards: [], toolsUsed: [] };
  return {
    reply: data.reply ?? data.response ?? data.message ?? "",
    cards: Array.isArray(data.cards) ? data.cards : [],
    toolsUsed: Array.isArray(data.tools_used) ? data.tools_used : [],
  };
}

/** Maps an axios failure to a message a customer can act on. */
export function describeAgentError(err) {
  if (err?.response?.status === 401) return "Your session has expired — please sign in again.";
  if (err?.response?.status === 429) return "The assistant is busy right now. Please try again in a moment.";
  if (err?.code === "ECONNABORTED") return "That took too long. Please try again.";
  if (!err?.response) return "I couldn't reach the assistant. Please check that the agent server is running.";
  return "Something went wrong on my side. Please try again.";
}
