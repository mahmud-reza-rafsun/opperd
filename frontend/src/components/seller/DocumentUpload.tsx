"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileImage, X } from "lucide-react";

// NID card / trade license document upload field.
// Existing media upload shudhu image ney, tai accept image-i —
// sell form-er dashed blue upload box-er motoi design.
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

export default function DocumentUpload({
    id,
    label,
    required = false,
    file,
    onChange,
    existingUrl,
    disabled = false,
    hint,
}: {
    id: string;
    label: string;
    required?: boolean;
    file: File | null;
    onChange: (file: File | null) => void;
    existingUrl?: string;
    disabled?: boolean;
    hint?: string;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState("");
    const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const pick = (fileList: FileList | null) => {
        const picked = fileList?.[0];
        if (inputRef.current) inputRef.current.value = "";
        if (!picked) return;
        if (!picked.type.startsWith("image/")) {
            setError("Document must be an image (JPG, PNG, WEBP). Please upload a clear photo or scan.");
            return;
        }
        if (picked.size > MAX_DOCUMENT_BYTES) {
            setError("Document image is larger than 5MB.");
            return;
        }
        setError("");
        onChange(picked);
    };

    const shownUrl = previewUrl || existingUrl || "";

    return (
        <div className="space-y-2">
            <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-neutral-900 dark:text-white">
                {label}{" "}
                {required ? (
                    <span className="text-red-500" aria-hidden="true">*</span>
                ) : (
                    <span className="font-normal text-neutral-500 dark:text-neutral-400">(optional)</span>
                )}
            </label>
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="sr-only"
                disabled={disabled}
                onChange={(e) => pick(e.target.files)}
            />
            {shownUrl ? (
                <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background p-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview / uploaded document thumb */}
                    <img
                        src={shownUrl}
                        alt={`${label} preview`}
                        className="h-12 w-16 shrink-0 rounded-md object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-neutral-700 dark:text-neutral-200">
                        {file ? file.name : "Document uploaded"}
                    </span>
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => inputRef.current?.click()}
                        className="flex min-h-10 shrink-0 cursor-pointer items-center px-2 text-sm font-medium text-primary hover:text-(--brand-700) disabled:opacity-50"
                    >
                        Change
                    </button>
                    {file && (
                        <button
                            type="button"
                            aria-label={`Remove ${label}`}
                            disabled={disabled}
                            onClick={() => onChange(null)}
                            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full sm:size-8 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50/60 px-3 py-4 text-center text-sm font-medium text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                >
                    <FileImage className="h-5 w-5" />
                    Upload {label.toLowerCase()}
                    <span className="text-[11px] font-normal text-neutral-500 dark:text-neutral-400">
                        Image (JPG, PNG, WEBP) · max 5MB
                    </span>
                </button>
            )}
            {hint && !error && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{hint}</p>
            )}
            {error && (
                <p role="alert" className="text-sm break-words text-red-600 dark:text-red-300">
                    {error}
                </p>
            )}
        </div>
    );
}
