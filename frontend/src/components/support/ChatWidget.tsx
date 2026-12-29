"use client";

// Homepage support chatbot: niche floating message button, click-e
// animated open. Majhkhane SVG cartoon — message dile thinking/
// working animation (norachora, haat nara, typing dots), reply
// ele thame. Backend /support/chat rule-based reply dey, na parle
// admin inbox-e jay; admin reply ekhanei poll kore ashe.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, RotateCcw, Send, X } from "lucide-react";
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

// SVG cartoon character: golgal cute assistant, brand blue,
// headphone + glossy chokh. Idle-e halka dole/blink, thinking-e
// haat nare + antenna pulse — smooth animation.
function Cartoon({ thinking }: { thinking: boolean }) {
    return (
        <svg
            viewBox="0 0 160 160"
            className={cn("h-28 w-28 drop-shadow-lg", thinking ? "chat-bob-fast" : "chat-bob")}
            role="img"
            aria-label="Opperd support assistant">
            <defs>
                <linearGradient id="chat-body" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3aa0ff" />
                    <stop offset="55%" stopColor="#0074E8" />
                    <stop offset="100%" stopColor="#005bb5" />
                </linearGradient>
                <linearGradient id="chat-face" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#e8f3ff" />
                </linearGradient>
                <radialGradient id="chat-cheek" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0%" stopColor="#ff9eb8" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#ff9eb8" stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* sparkles */}
            <g fill="#ffd166" className={thinking ? "chat-sparkle" : "chat-sparkle-slow"}>
                <path d="M22 42 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2 Z" />
                <path d="M136 34 l1.7 4.2 4.2 1.7 -4.2 1.7 -1.7 4.2 -1.7 -4.2 -4.2 -1.7 4.2 -1.7 Z" />
            </g>

            {/* antenna */}
            <path d="M80 30 Q80 18 88 12" fill="none" stroke="#005bb5" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="90" cy="11" r="6.5" fill="#ffd166" className={thinking ? "chat-pulse" : undefined} />
            <circle cx="88" cy="9" r="2" fill="#fff3d6" />

            {/* arms (body-r pichone) */}
            <path d="M40 104 Q22 112 20 128" fill="none" stroke="#0074E8" strokeWidth="11" strokeLinecap="round" />
            <circle cx="20" cy="130" r="8" fill="#3aa0ff" />
            <g className={thinking ? "chat-wave" : undefined} style={{ transformOrigin: "118px 100px" }}>
                <path d="M118 102 Q138 94 140 76" fill="none" stroke="#0074E8" strokeWidth="11" strokeLinecap="round" />
                <circle cx="140" cy="73" r="8.5" fill="#3aa0ff" />
            </g>

            {/* round body */}
            <path d="M80 28c30 0 50 22 50 52 0 34-22 56-50 56s-50-22-50-56c0-30 20-52 50-52Z" fill="url(#chat-body)" />
            {/* belly shine */}
            <ellipse cx="80" cy="118" rx="24" ry="14" fill="#ffffff" opacity="0.18" />

            {/* headphone band + ear pads */}
            <path d="M34 74c0-30 20-48 46-48s46 18 46 48" fill="none" stroke="#0b2a4a" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
            <rect x="24" y="66" width="16" height="30" rx="8" fill="#0b2a4a" />
            <rect x="120" y="66" width="16" height="30" rx="8" fill="#0b2a4a" />
            <rect x="28" y="72" width="8" height="18" rx="4" fill="#3aa0ff" />
            <rect x="124" y="72" width="8" height="18" rx="4" fill="#3aa0ff" />
            {/* mic */}
            <path d="M128 96 Q122 112 104 114" fill="none" stroke="#0b2a4a" strokeWidth="4" strokeLinecap="round" />
            <circle cx="102" cy="114" r="4.5" fill="#ffd166" />

            {/* face */}
            <ellipse cx="80" cy="80" rx="37" ry="33" fill="url(#chat-face)" />

            {/* eyes */}
            <g className="chat-blink">
                <ellipse cx="65" cy="76" rx="6" ry="8" fill="#0b2a4a" />
                <ellipse cx="95" cy="76" rx="6" ry="8" fill="#0b2a4a" />
                <circle cx="67" cy="72.5" r="2.2" fill="#ffffff" />
                <circle cx="97" cy="72.5" r="2.2" fill="#ffffff" />
                <circle cx="63.5" cy="79" r="1.1" fill="#ffffff" opacity="0.85" />
                <circle cx="93.5" cy="79" r="1.1" fill="#ffffff" opacity="0.85" />
            </g>
            {/* brows */}
            <path d="M57 63 Q65 59 73 63" fill="none" stroke="#0b2a4a" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
            <path d="M87 63 Q95 59 103 63" fill="none" stroke="#0b2a4a" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />

            {/* cheeks */}
            <circle cx="53" cy="90" r="8" fill="url(#chat-cheek)" />
            <circle cx="107" cy="90" r="8" fill="url(#chat-cheek)" />

            {/* mouth */}
            {thinking ? (
                <ellipse cx="80" cy="93" rx="4.5" ry="5.5" fill="#0b2a4a" />
            ) : (
                <path d="M68 90 Q80 101 92 90" fill="none" stroke="#0b2a4a" strokeWidth="3.4" strokeLinecap="round" />
            )}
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
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [open]);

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

    // Reset: notun session, purono conversation clear
    const resetChat = () => {
        const id = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem("opperd-support-visitor", id);
        visitorRef.current = id;
        setMessages([]);
        setInput("");
        setError("");
        setThinking(false);
    };

    return (
        <>
            <style>{`
                @keyframes chat-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
                @keyframes chat-bob-fast { 0%,100%{transform:translateY(0) rotate(-1.6deg)} 50%{transform:translateY(-6px) rotate(1.6deg)} }
                @keyframes chat-wave { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-24deg)} }
                @keyframes chat-blink { 0%,92%,100%{transform:scaleY(1)} 95%{transform:scaleY(0.1)} }
                @keyframes chat-pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
                @keyframes chat-dot { 0%,60%,100%{transform:translateY(0);opacity:.4} 30%{transform:translateY(-4px);opacity:1} }
                @keyframes chat-pop { from{opacity:0;transform:scale(.92) translateY(10px)} to{opacity:1;transform:scale(1) translateY(0)} }
                @keyframes chat-backdrop { from{opacity:0} to{opacity:1} }
                @keyframes chat-sparkle { 0%,100%{opacity:.35;transform:scale(.85)} 50%{opacity:1;transform:scale(1.12)} }
                .chat-bob{animation:chat-bob 2.6s ease-in-out infinite}
                .chat-bob-fast{animation:chat-bob-fast .9s ease-in-out infinite}
                .chat-wave{animation:chat-wave .8s ease-in-out infinite}
                .chat-blink{transform-origin:center;animation:chat-blink 3.4s infinite}
                .chat-pulse{animation:chat-pulse .8s ease-in-out infinite}
                .chat-pop{animation:chat-pop .32s cubic-bezier(.21,1.02,.73,1) both}
                .chat-backdrop{animation:chat-backdrop .25s ease-out both}
                .chat-sparkle{transform-origin:center;animation:chat-sparkle .8s ease-in-out infinite}
                .chat-sparkle-slow{transform-origin:center;animation:chat-sparkle 2.8s ease-in-out infinite}
                .chat-dot{animation:chat-dot 1.1s ease-in-out infinite}
            `}</style>

            {/* Floating message button */}
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open support chat"
                className="fixed right-4 bottom-20 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#0074E8] text-white shadow-lg shadow-[#0074E8]/40 transition-transform duration-300 hover:scale-105 active:scale-95 sm:right-6 sm:bottom-6">
                <MessageCircle className="h-6 w-6" />
                {!open ? (
                    <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                        <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                    </span>
                ) : null}
            </button>

            {open ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* backdrop: blur + dim, baire click-e close */}
                    <button
                        type="button"
                        aria-label="Close chat"
                        onClick={() => setOpen(false)}
                        className="chat-backdrop absolute inset-0 cursor-default bg-black/45 backdrop-blur-md"
                    />
                <section
                    role="dialog"
                    aria-modal="true"
                    aria-label="Opperd support chat"
                    className="chat-pop relative flex h-[min(640px,calc(100dvh-2rem))] w-full max-w-[400px] flex-col overflow-hidden rounded-[28px] border bg-background shadow-2xl">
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
                            <div className="flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    onClick={resetChat}
                                    aria-label="Reset chat"
                                    title="Reset chat"
                                    className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/30">
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close chat"
                                    className="rounded-full p-1.5 transition-colors hover:bg-white/20">
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex justify-center pt-1">
                            <div className="rounded-full bg-white/20 p-2 shadow-inner ring-1 ring-white/30">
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
                </div>
            ) : null}
        </>
    );
}
