"use client";

// Full website translation: page-er prottek visible text — product
// card title, description, dashboard, policy, toast — language
// onujayi translate hoy. Dictionary main UI instant dey, baki shob
// ei engine backend /translate diye batch-e ene cache kore.
// English-e firle original text fire ashe.

import { useEffect } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { env } from "@/lib/env";

const CACHE_KEY = "opperd-translate-cache-v1";
const SKIP_TAGS = new Set([
    "SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "NOSCRIPT", "SVG",
]);
const ATTRS = ["placeholder", "title", "aria-label"] as const;

// Ja translate hobe na: number, price, email, url, phone, brand
function translatable(raw: string): string | null {
    const text = raw.trim();
    if (text.length < 2 || text.length > 5000) return null;
    if (!/\p{L}/u.test(text)) return null;
    if (/^[\d\s.,:%+\-/()]+$/.test(text)) return null;
    if (/^\S+@\S+\.\S+$/.test(text)) return null;
    if (/^(https?:\/\/|www\.)/i.test(text)) return null;
    if (/^[+()\d\s-]{7,}$/.test(text)) return null;
    if (text === "Opperd") return null;
    return text;
}

type CacheShape = Record<string, Record<string, string>>;

function loadCache(): CacheShape {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") as CacheShape;
    } catch {
        return {};
    }
}

// Original text module-level-e thake, language bodlaleo hariye jay na
const originals = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Map<string, string>>();

export default function AutoTranslate() {
    const code = useLanguage((state) => state.code);

    useEffect(() => {
        if (typeof document === "undefined") return;

        const cache = loadCache();
        cache[code] ??= {};
        const langCache = cache[code];
        let applying = false;
        let timer: ReturnType<typeof setTimeout> | null = null;
        const queue = new Set<string>();
        let destroyed = false;

        const saveCache = () => {
            try {
                // Cache boro hole purono language fele di
                const keys = Object.keys(cache);
                if (keys.length > 4) {
                    for (const key of keys) {
                        if (key !== code && key !== "en") delete cache[key];
                    }
                }
                localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
            } catch {
                // storage full hole ignore
            }
        };

        const applyToNode = (node: Text) => {
            const original = originals.get(node) ?? node.nodeValue ?? "";
            const core = translatable(original);
            if (!core) return;
            const translated = langCache[core];
            if (!translated || translated === core) return;
            const lead = original.match(/^\s*/)?.[0] ?? "";
            const tail = original.match(/\s*$/)?.[0] ?? "";
            const next = lead + translated + tail;
            if (node.nodeValue !== next) {
                applying = true;
                node.nodeValue = next;
                applying = false;
            }
        };

        const applyToAttrs = (el: Element) => {
            for (const attr of ATTRS) {
                const value = el.getAttribute(attr);
                if (!value) continue;
                let map = attrOriginals.get(el);
                if (!map) {
                    map = new Map();
                    attrOriginals.set(el, map);
                }
                const original = map.get(attr) ?? value;
                if (!map.has(attr)) map.set(attr, original);
                const core = translatable(original);
                if (!core) continue;
                const translated = langCache[core];
                if (translated && el.getAttribute(attr) !== translated) {
                    applying = true;
                    el.setAttribute(attr, translated);
                    applying = false;
                }
            }
        };

        const collect = (root: Node) => {
            const walker = document.createTreeWalker(
                root,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode(node) {
                        const parent = node.parentElement;
                        if (!parent || SKIP_TAGS.has(parent.tagName)) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        if (parent.closest("[data-no-translate]")) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        if (parent.isContentEditable) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        return NodeFilter.FILTER_ACCEPT;
                    },
                },
            );
            let node = walker.nextNode() as Text | null;
            while (node) {
                const current = node;
                node = walker.nextNode() as Text | null;
                if (!originals.has(current)) {
                    // React jodi agei translated bosiye thake, seta
                    // original na — cache-e thaka translated hole skip
                    originals.set(current, current.nodeValue ?? "");
                }
                const core = translatable(originals.get(current) ?? "");
                if (!core) continue;
                if (langCache[core]) applyToNode(current);
                else queue.add(core);
            }
            if (root instanceof Element) {
                applyToAttrs(root);
                root
                    .querySelectorAll("[placeholder],[title],[aria-label]")
                    .forEach((el) => {
                        if (el.closest("[data-no-translate]")) return;
                        let map = attrOriginals.get(el);
                        for (const attr of ATTRS) {
                            const value = el.getAttribute(attr);
                            if (!value) continue;
                            if (!map) {
                                map = new Map();
                                attrOriginals.set(el, map);
                            }
                            if (!map.has(attr)) map.set(attr, value);
                            const core = translatable(map.get(attr) ?? "");
                            if (core && !langCache[core]) queue.add(core);
                        }
                        applyToAttrs(el);
                    });
            }
        };

        const flush = async () => {
            if (destroyed || queue.size === 0 || code === "en") return;
            const batch = [...queue].slice(0, 40);
            batch.forEach((text) => queue.delete(text));
            try {
                const res = await fetch(
                    `${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/translate`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ texts: batch, target: code }),
                    },
                );
                if (!res.ok) throw new Error("translate failed");
                const json = (await res.json()) as {
                    data?: { translations?: string[] };
                };
                const translations = json.data?.translations ?? [];
                batch.forEach((text, i) => {
                    langCache[text] = translations[i] ?? text;
                });
                saveCache();
                if (!destroyed) collect(document.body);
            } catch {
                // Fail hole original text-i thakbe, page bhangbe na.
                // Ekbar fail kora text abar queue-te tulbo na ei session-e.
                batch.forEach((text) => {
                    langCache[text] = text;
                });
            }
            if (queue.size > 0 && !destroyed) schedule();
        };

        const schedule = () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(flush, 250);
        };

        if (code === "en") {
            // English: original fire ani (ager language-er effect theke)
            const walker = document.createTreeWalker(
                document.body,
                NodeFilter.SHOW_TEXT,
            );
            let node = walker.nextNode() as Text | null;
            // Original map notun effect-e khali, tai localStorage cache
            // theke ulto map baniye translated text original-e firai.
            const reverse = new Map<string, string>();
            for (const lang of Object.values(cache)) {
                for (const [orig, trans] of Object.entries(lang)) {
                    if (orig !== trans) reverse.set(trans, orig);
                }
            }
            while (node) {
                const stored = originals.get(node);
                if (stored && node.nodeValue !== stored) {
                    node.nodeValue = stored;
                } else {
                    const value = (node.nodeValue ?? "").trim();
                    const orig = reverse.get(value);
                    if (orig) node.nodeValue = orig;
                }
                node = walker.nextNode() as Text | null;
            }
            document
                .querySelectorAll("[placeholder],[title],[aria-label]")
                .forEach((el) => {
                    for (const attr of ATTRS) {
                        const value = el.getAttribute(attr);
                        const orig = value ? reverse.get(value.trim()) : null;
                        if (orig) el.setAttribute(attr, orig);
                    }
                });
            return;
        }

        collect(document.body);
        // Page title-o translate
        const titleCore = translatable(document.title);
        if (titleCore && langCache[titleCore]) {
            document.title = langCache[titleCore];
        } else if (titleCore) {
            queue.add(titleCore);
        }
        schedule();

        const observer = new MutationObserver((mutations) => {
            if (applying || destroyed) return;
            let dirty = false;
            for (const mutation of mutations) {
                if (mutation.type === "characterData") {
                    const node = mutation.target as Text;
                    // React notun English text bosale original update kori,
                    // kintu amader bosano translated hole na.
                    const value = node.nodeValue ?? "";
                    const known = originals.get(node);
                    const core = translatable(value);
                    if (
                        core &&
                        langCache[core] === undefined &&
                        value !== known
                    ) {
                        originals.set(node, value);
                    }
                    dirty = true;
                } else if (mutation.addedNodes.length > 0) {
                    dirty = true;
                }
            }
            if (dirty) {
                collect(document.body);
                schedule();
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
        });

        return () => {
            destroyed = true;
            observer.disconnect();
            if (timer) clearTimeout(timer);
        };
    }, [code]);

    return null;
}
