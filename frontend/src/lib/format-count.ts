// Count format: 999 porjonto jemon ache, hajar hole 1.2k,
// million hole 1.2M — Instagram style.
export function formatCount(count: number): string {
    const value = Math.max(0, Math.floor(count || 0));
    if (value < 1000) return String(value);
    if (value < 1_000_000) return trimZero(value / 1000) + 'k';
    return trimZero(value / 1_000_000) + 'M';
}

function trimZero(value: number): string {
    const fixed = value.toFixed(1);
    return fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed;
}
