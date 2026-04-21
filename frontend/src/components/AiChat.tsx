import { useRef, useState, useEffect } from "react";
import {
  SendIcon,
  BotIcon,
  UserIcon,
  Loader2Icon,
  AlertCircleIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { chatApi } from "@/api/chat.api";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function AiChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const failCount = useRef(0);
  const sessionId = useRef<string>(
    `cheebo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading || unavailable) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await chatApi.send(text, sessionId.current);
      failCount.current = 0;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: (res.textResponse || "No response.").trim(),
        },
      ]);
    } catch {
      failCount.current += 1;
      if (failCount.current >= 3) {
        setUnavailable(true);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I couldn't reach the AI service. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (unavailable) {
    return (
      <div className="flex flex-col h-125 rounded-xl border bg-card shadow-sm items-center justify-center text-center px-6">
        <AlertCircleIcon className="h-10 w-10 text-muted-foreground mb-3" />
        <h3 className="text-sm font-semibold">AI Assistant Unavailable</h3>
        <p className="text-xs text-muted-foreground mt-1">
          The AI service is not reachable. Make sure AnythingLLM is running and
          try refreshing the page.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => {
            setUnavailable(false);
            failCount.current = 0;
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-125 rounded-xl border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <BotIcon className="h-5 w-5 text-primary" />
        <div>
          <h3 className="text-sm font-semibold">AI Assistant</h3>
          <p className="text-xs text-muted-foreground">
            Ask questions about your database
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <BotIcon className="h-10 w-10 mb-2 opacity-30" />
            <p className="text-sm">
              Ask me anything about your store data, orders, or analytics.
            </p>
            <p className="text-xs mt-2 bg-muted rounded-md px-3 py-1.5">
              Tip: Use <code className="font-semibold">@agent</code> to query
              the database. Example:{" "}
              <span className="italic">
                "@agent connect to cheebo-database and show me all users"
              </span>
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="shrink-0 mt-0.5 h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                <BotIcon className="h-3.5 w-3.5 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              {msg.content.trim()}
            </div>
            {msg.role === "user" && (
              <div className="shrink-0 mt-0.5 h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                <UserIcon className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="shrink-0 mt-0.5 h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <BotIcon className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="rounded-lg bg-muted px-3 py-2">
              <Loader2Icon className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t px-3 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about orders, products, revenue…"
            disabled={loading}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={loading || !input.trim()}>
            <SendIcon className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
