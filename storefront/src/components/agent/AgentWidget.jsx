import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, X, SendHorizontal, RotateCcw, Sparkles } from "lucide-react";
import { useTheme } from "../../theme/ThemeContext";
import { sendAgentMessage, describeAgentError, changedBackendState } from "../../api/agent";
import MiniMarkdown from "./MiniMarkdown";
import AgentCard from "./AgentCards";

const SUGGESTIONS = [
  "What's in my cart?",
  "Show my recent orders",
  "What's my wallet balance?",
  "Show my notifications",
];

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const MAX_STORED = 40;

function readStored(key) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Floating AI assistant, mounted once in App so it is available on every page.
 *
 * user          -> decoded JWT or null (chat requires a signed-in user: every tool
 *                  call is made with the customer's own token)
 * onAddToCart   -> App's addToCart(product) so "+" on a product card behaves
 *                  exactly like the catalogue's "+" button
 * onStateChange -> called after the agent changed cart/orders/wallet/notifications,
 *                  so the nav badges and pages refresh
 */
export default function AgentWidget({ user, onAddToCart, onStateChange }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // One conversation thread per user. "New chat" bumps the nonce, which gives
  // the agent a fresh memory on the server (LangGraph thread_id).
  const identity = user?.userId ?? user?.email ?? user?.userName ?? "guest";
  const [nonce, setNonce] = useState(() => localStorage.getItem("agent_thread_nonce") || "0");
  const threadId = `web-${identity}-${nonce}`;
  const storeKey = `agent_chat:${threadId}`;

  // The conversation survives page reloads within the tab (sessionStorage).
  // The widget unmounts on /login etc., so a fresh login always re-reads from here.
  const [messages, setMessages] = useState(() => readStored(storeKey));

  useEffect(() => {
    if (!user) return;
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(messages.slice(-MAX_STORED)));
    } catch {
      /* storage full / blocked — chat still works, just not persisted */
    }
  }, [messages, storeKey, user]);

  // On logout, drop the previous customer's conversation from memory and storage.
  useEffect(() => {
    if (user) return;
    setMessages([]);
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith("agent_chat:"))
      .forEach((k) => sessionStorage.removeItem(k));
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      setUnread(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const closeOnSmallScreens = useCallback(() => {
    if (window.innerWidth < 640) setOpen(false);
  }, []);

  const send = useCallback(
    async (text) => {
      const message = text.trim();
      if (!message || loading) return;
      setInput("");
      setMessages((m) => [...m, { id: uid(), role: "user", text: message }]);
      setLoading(true);
      try {
        const { reply, cards, toolsUsed } = await sendAgentMessage(message, threadId);
        setMessages((m) => [...m, { id: uid(), role: "assistant", text: reply, cards }]);
        if (changedBackendState(toolsUsed)) onStateChange?.();
        if (!open) setUnread(true);
      } catch (err) {
        setMessages((m) => [
          ...m,
          { id: uid(), role: "assistant", error: true, text: describeAgentError(err), retry: message },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, threadId, onStateChange, open]
  );

  const newChat = () => {
    const next = String(Date.now());
    sessionStorage.removeItem(storeKey);
    localStorage.setItem("agent_thread_nonce", next);
    setNonce(next);
    setMessages([]);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <>
      {/* ---------------------------------------------------------- panel */}
      {open && (
        <section
          role="dialog"
          aria-label="AI shopping assistant"
          className={`fixed z-50 flex flex-col border ${t.border} ${t.bg} shadow-2xl animate-toast-in
            inset-0 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[600px] sm:max-h-[calc(100vh-8rem)] sm:w-[400px]`}
        >
          {/* header */}
          <div className={`flex items-center justify-between border-b ${t.border} ${t.surface} px-4 py-3`}>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center bg-orange-500 text-zinc-950">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <p className={`font-mono text-[10px] uppercase tracking-widest ${t.faint}`}>// store.assistant</p>
                <p className={`text-sm font-black uppercase tracking-tight ${t.text}`}>AI Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button onClick={newChat} title="New chat" className={`p-2 ${t.faint} hover:text-orange-500`}>
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button onClick={() => setOpen(false)} title="Close" className={`p-2 ${t.faint} hover:text-rose-400`}>
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* body */}
          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
              <Sparkles className="h-8 w-8 text-orange-500" />
              <p className={`text-sm font-bold ${t.text}`}>Sign in to chat with the assistant</p>
              <p className={`text-xs ${t.muted}`}>
                It can search products, manage your cart, track orders and check your wallet — using your account.
              </p>
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="bg-orange-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-zinc-950 hover:bg-orange-400"
              >
                Sign in
              </Link>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                {messages.length === 0 && (
                  <div className="pt-2">
                    <p className={`text-sm font-bold ${t.text}`}>Hi {user.userName ?? "there"} 👋</p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Ask me to find products, compare them, add to your cart, or check an order.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => send(s)}
                          className={`border ${t.border} ${t.surface} px-3 py-1.5 text-left text-xs ${t.muted} hover:border-orange-500 hover:text-orange-500`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m) => (
                  <Message key={m.id} m={m} t={t} onAddToCart={onAddToCart} onNavigate={closeOnSmallScreens} onRetry={send} />
                ))}

                {loading && (
                  <div className={`inline-flex items-center gap-1.5 border ${t.border} ${t.surface} px-3 py-3`} aria-label="Assistant is typing">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-orange-500"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* composer */}
              <div className={`border-t ${t.border} ${t.surface} p-3`}>
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Ask about products, orders, wallet…"
                    className={`max-h-28 min-h-[40px] flex-1 resize-none border ${t.border} ${t.inputBg} ${t.text} px-3 py-2.5 text-sm outline-none focus:border-cyan-400`}
                  />
                  <button
                    onClick={() => send(input)}
                    disabled={loading || !input.trim()}
                    title="Send"
                    className="flex h-10 w-10 shrink-0 items-center justify-center bg-orange-500 text-zinc-950 hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SendHorizontal className="h-4 w-4" />
                  </button>
                </div>
                <p className={`mt-1.5 font-mono text-[10px] ${t.faint}`}>Enter to send · Shift+Enter for a new line</p>
              </div>
            </>
          )}
        </section>
      )}

      {/* --------------------------------------------- floating action icon */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        title="Ask the AI assistant"
        className={`group fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center bg-orange-500 text-zinc-950 shadow-lg transition-transform hover:scale-105 hover:bg-orange-400 ${
          open ? "hidden sm:flex" : ""
        }`}
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-7 w-7" />}
        {unread && !open && (
          <span className={`absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 bg-emerald-400 ${t.border}`} />
        )}
      </button>
    </>
  );
}

function Message({ m, t, onAddToCart, onNavigate, onRetry }) {
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap bg-orange-500 px-3.5 py-2.5 text-sm font-medium text-zinc-950">{m.text}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {m.text && (
        <div
          className={`inline-block max-w-[92%] border px-3.5 py-2.5 ${
            m.error ? "border-rose-500/50 bg-rose-500/5 text-rose-400" : `${t.border} ${t.surface} ${t.text}`
          }`}
        >
          {m.error ? <p className="text-sm">{m.text}</p> : <MiniMarkdown text={m.text} />}
          {m.retry && (
            <button
              onClick={() => onRetry(m.retry)}
              className="mt-2 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-orange-500 hover:text-orange-400"
            >
              <RotateCcw className="h-3 w-3" /> Try again
            </button>
          )}
        </div>
      )}
      {m.cards?.map((card, i) => (
        <AgentCard key={i} card={card} onAddToCart={onAddToCart} onNavigate={onNavigate} />
      ))}
    </div>
  );
}
