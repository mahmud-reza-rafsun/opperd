"use client";

// Homepage support chatbot: niche floating message button, click-e
// animated open. Majhkhane SVG cartoon — message dile thinking/
// working animation (norachora, haat nara, typing dots), reply
// ele thame. Backend /support/chat rule-based reply dey, na parle
// admin inbox-e jay; admin reply ekhanei poll kore ashe.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Send, X } from "lucide-react";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

type ChatMessage = {
    id: string;
    sender: "CUSTOMER" | "BOT" | "ADMIN";
    body: string;
    createdAt?: string;
};

const QUICK_QUESTIONS = [
    "How do I track my order?",
    "Payment kivabe korbo?",
    "Seller account khulte chai",
    "Refund policy ki?",
];

function getVisitorId() {
    const key = "opperd-support-visitor";
    let id = localStorage.getItem(key);
    if (!id) {
        id = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem(key, id);
    }
    return id;
}

// SVG cartoon character: brand blue body, chokh blink kore,
// thinking hole haat nare + matha dole.
function Cartoon({ thinking }: { thinking: boolean }) {
    return (
        <svg
            viewBox="0 0 120 120"
            className={cn("h-24 w-24", thinking ? "chat-bob-fast" : "chat-bob")}
            role="img"
            aria-label="Opperd support assistant">
            {/* antenna */}
            <line x1="60" y1="18" x2="60" y2="30" stroke="#0074E8" strokeWidth="4" strokeLinecap="round" />
            <circle cx="60" cy="14" r="6" fill="#0074E8" className={thinking ? "chat-pulse" : undefined} />
            {/* head */}
            <rect x="28" y="30" width="64" height="52" rx="18" fill="#0074E8" />
            <rect x="36" y="38" width="48" height="36" rx="12" fill="#ffffff" opacity="0.95" />
            {/* eyes */}
            <g className="chat-blink">
                <circle cx="50" cy="54" r="4.5" fill="#0b2a4a" />
                <circle cx="70" cy="54" r="4.5" fill="#0b2a4a" />
            </g>
            {/* smile / thinking mouth */}
            {thinking ? (
                <circle cx="60" cy="66" r="3.5" fill="none" stroke="#0b2a4a" strokeWidth="2.5" />
            ) : (
                <path d="M50 64 Q60 72 70 64" fill="none" stroke="#0b2a4a" strokeWidth="2.5" strokeLinecap="round" />
            )}
            {/* cheeks */}
            <circle cx="42" cy="63" r="4" fill="#ffb3c7" opacity="0.8" />
            <circle cx="78" cy="63" r="4" fill="#ffb3c7" opacity="0.8" />
            {/* body */}
            <rect x="42" y="84" width="36" height="24" rx="10" fill="#005bb5" />
            <circle cx="60" cy="96" r="5" fill="#ffffff" opacity="0.9" />
            {/* arms */}
            <g className={thinking ? "chat-wave" : undefined} style={{ transformOrigin: "84px 88px" }}>
                <path d="M78 90 Q94 84 96 70" fill="none" stroke="#0074E8" strokeWidth="7" strokeLinecap="round" />
                <circle cx="96" cy="68" r="6" fill="#0074E8" />
            </g>
            <path d="M42 90 Q28 96 26 106" fill="none" stroke="#0074E8" strokeWidth="7" strokeLinecap="round" />
            <circle cx="26" cy="107" r="6" fill="#0074E8" />
        </svg>
    );
}

export default function ChatWidget() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [thinking, setThinking] = useState(false);
    const [error, setError] = useState("");
    const visitorRef = useRef("");
    const scrollRef = useRef<HTMLDivElement>(null);

    const loadMessages = useCallback(async () => {
        if (!visitorRef.current) return;
        try {
            const res = await fetch(
                `${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/support/chat/${encodeURIComponent(visitorRef.current)}/messages`,
                { credentials: "include" },
            );
            const data = await res.json().catch(() => null);
            if (res.ok && Array.isArray(data?.data)) {
                setMessages(data.data);
            }
        } catch {
            // poll fail hole chup thakbe, porer poll-e abar try
        }
    }, []);

    useEffect(() => {
        visitorRef.current = getVisitorId();
    }, []);

    useEffect(() => {
        if (!open) return;
        loadMessages();
        const timer = setInterval(loadMessages, 8000);
        return () => clearInterval(timer);
    }, [open, loadMessages]);

    useEffect(() => {
        scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: "smooth",
        });
    }, [messages, thinking, open]);

    // Shudhu homepage-e floating button (user-er order)
    if (pathname !== "/") return null;

    const send = async (text: string) => {
        const message = text.trim();
        if (!message || thinking) return;
        setError("");
        setInput("");
        setMessages((prev) => [
            ...prev,
            { id: `local-${Date.now()}`, sender: "CUSTOMER", body: message },
        ]);
        setThinking(true);
        try {
            const res = await fetch(
                `${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/support/chat`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        visitorId: visitorRef.current,
                        message,
                    }),
                },
            );
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                setError(
                    data?.message ||
                        "Message pathano jayni. Ektu pore abar try korun.",
                );
            } else {
                await loadMessages();
            }
        } catch {
            setError("Network problem. Ektu pore abar try korun.");
        } finally {
            setThinking(false);
        }
    };

    return (
        <>
            <style>{`
                @keyframes chat-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
                @keyframes chat-bob-fast { 0%,100%{transform:translateY(0) rotate(-2deg)} 50%{transform:translateY(-7px) rotate(2deg)} }
                @keyframes chat-wave { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-24deg)} }
                @keyframes chat-blink { 0%,92%,100%{transform:scaleY(1)} 95%{transform:scaleY(0.1)} }
                @keyframes chat-pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
                @keyframes chat-dot { 0%,60%,100%{transform:translateY(0);opacity:.4} 30%{transform:translateY(-4px);opacity:1} }
                @keyframes chat-pop { from{opacity:0;transform:translateY(24px) scale(.96)} to{opacity:1;transform:translateY(0) scale(1)} }
                .chat-bob{animation:chat-bob 2.6s ease-in-out infinite}
                .chat-bob-fast{animation:chat-bob-fast .7s ease-in-out infinite}
                .chat-wave{animation:chat-wave .55s ease-in-out infinite}
                .chat-blink{transform-origin:center;animation:chat-blink 3.4s infinite}
                .chat-pulse{animation:chat-pulse .8s ease-in-out infinite}
                .chat-pop{animation:chat-pop .28s cubic-bezier(.21,1.02,.73,1) both}
                .chat-dot{animation:chat-dot 1.1s ease-in-out infinite}
            `}</style>

            {/* Floating message button */}
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? "Close support chat" : "Open support chat"}
                className="fixed right-4 bottom-20 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#0074E8] text-white shadow-lg shadow-[#0074E8]/40 transition-transform duration-300 hover:scale-105 active:scale-95 sm:right-6 sm:bottom-6">
                {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
                {!open ? (
                    <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                        <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                    </span>
                ) : null}
            </button>

            {open ? (
                <section
                    aria-label="Opperd support chat"
                    className="chat-pop fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-3xl border bg-background shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-24 sm:h-[600px] sm:max-h-[calc(100dvh-8rem)] sm:w-[380px] sm:rounded-3xl">
                    {/* Header + cartoon */}
                    <header className="bg-brand-gradient shrink-0 px-4 pt-4 pb-3 text-white">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-base font-semibold">Opperd Support</h2>
                                <p className="text-xs text-white/85">
                                    {thinking
                                        ? "Assistant is working on your answer…"
                                        : "Ask anything — বাংলা / English"}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Close chat"
                                className="rounded-full p-1.5 transition-colors hover:bg-white/20">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex justify-center pt-1">
                            <div className="rounded-full bg-white/15 p-1.5">
                                <Cartoon thinking={thinking} />
                            </div>
                        </div>
                    </header>

                    {/* Messages */}
                    <div ref={scrollRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5">
                        {messages.length === 0 ? (
                            <div className="space-y-3">
                                <p className="rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5 text-sm leading-relaxed">
                                    Hello! Ami Opperd assistant. Product, order,
                                    payment, delivery ba account niye jekono
                                    proshno korun — ami reply dicchi, na parle
                                    admin team reply dibe.
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_QUESTIONS.map((q) => (
                                        <button
                                            key={q}
                                            type="button"
                                            onClick={() => send(q)}
                                            className="rounded-full border border-[#0074E8]/40 px-3 py-1.5 text-xs font-medium text-[#0074E8] transition-colors hover:bg-[#0074E8] hover:text-white dark:text-blue-300">
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {messages.map((m) => (
                            <div
                                key={m.id}
                                className={cn(
                                    "flex",
                                    m.sender === "CUSTOMER"
                                        ? "justify-end"
                                        : "justify-start",
                                )}>
                                <p
                                    className={cn(
                                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words",
                                        m.sender === "CUSTOMER"
                                            ? "rounded-br-md bg-[#0074E8] text-white"
                                            : "rounded-bl-md bg-muted",
                                    )}>
                                    {m.sender === "ADMIN" ? (
                                        <span className="mb-0.5 block text-[11px] font-semibold text-[#0074E8] dark:text-blue-300">
                                            Opperd Admin
                                        </span>
                                    ) : null}
                                    {m.body}
                                </p>
                            </div>
                        ))}

                        {thinking ? (
                            <div className="flex justify-start" aria-label="Assistant is typing">
                                <span className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-muted px-3.5 py-3">
                                    {[0, 1, 2].map((i) => (
                                        <span
                                            key={i}
                                            className="chat-dot h-2 w-2 rounded-full bg-[#0074E8]"
                                            style={{ animationDelay: `${i * 0.18}s` }}
                                        />
                                    ))}
                                </span>
                            </div>
                        ) : null}
                        {error ? (
                            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
                                {error}
                            </p>
                        ) : null}
                    </div>

                    {/* Input */}
                    <form
                        className="flex shrink-0 items-center gap-2 border-t px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]"
                        onSubmit={(e) => {
                            e.preventDefault();
                            send(input);
                        }}>
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type your question…"
                            maxLength={1000}
                            aria-label="Chat message"
                            className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:border-[#0074E8] focus:ring-2 focus:ring-[#0074E8]/30"
                        />
                        <button
                            type="submit"
                            disabled={thinking || !input.trim()}
                            aria-label="Send message"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0074E8] text-white transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100">
                            <Send className="h-5 w-5" />
                        </button>
                    </form>
                </section>
            ) : null}
        </>
    );
}
