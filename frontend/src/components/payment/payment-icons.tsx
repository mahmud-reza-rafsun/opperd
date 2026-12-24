// Payment brand icon — bKash pink, Nagad orange dhacher nijer banano mark
// (logo copy na, rong ar style-e mil rekhe simple sundor icon)

export function BkashIcon({ className = 'h-10 w-10' }: { className?: string }) {
    return (
        <svg viewBox="0 0 40 40" className={className} role="img" aria-label="bKash">
            <rect width="40" height="40" rx="10" fill="#E2136E" />
            {/* pakhir dana-r moto swoosh */}
            <path
                d="M9 25.5c5.5.6 12.5-1.2 17-6.2 1.7-1.9 3-4.1 3.8-6.8-2.4.7-4.6.7-6.7-.2 1.2-1.1 2-2.4 2.4-4-4.9 3.4-8.7 7.6-11.3 12.6-.8 1.5-1.5 3-2 4.6H9Z"
                fill="#fff"
            />
            <path
                d="M11 29.6c4.6.3 9.8-.8 13.9-3.4-4.4-.4-8.9.3-13.9 3.4Z"
                fill="#fff"
                opacity="0.75"
            />
            <circle cx="28.6" cy="10.4" r="1.7" fill="#fff" />
        </svg>
    );
}

export function NagadIcon({ className = 'h-10 w-10' }: { className?: string }) {
    return (
        <svg viewBox="0 0 40 40" className={className} role="img" aria-label="Nagad">
            <defs>
                <linearGradient id="nagad-g" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F6921E" />
                    <stop offset="100%" stopColor="#EE4023" />
                </linearGradient>
            </defs>
            <rect width="40" height="40" rx="10" fill="url(#nagad-g)" />
            {/* shikha / pata-r moto mark */}
            <path
                d="M20 7.5c1 4.8 5.6 7.4 5.6 12.6a5.6 5.6 0 1 1-11.2 0c0-2.2 1-3.9 2.1-5.6.5 1.3 1.3 2.2 2.4 2.8-.5-3.2 0-6.5 1.1-9.8Z"
                fill="#fff"
            />
            <path
                d="M12.5 31.5c2.4 1.3 4.9 2 7.5 2s5.1-.7 7.5-2c-2.4-.9-4.9-1.3-7.5-1.3s-5.1.4-7.5 1.3Z"
                fill="#fff"
                opacity="0.8"
            />
        </svg>
    );
}
