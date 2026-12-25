"use client";

// Location menu — desktop ar mobile top bar, duijaygatei eki
// location list. Theme toggle alada icon (provider/Theme).
import { Check, MapPin } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation } from "@/hooks/useLocation";
import { useSelectedLocation, type SelectedLocation } from "@/hooks/useSelectedLocation";
import { useLanguage } from "@/hooks/useLanguage";

const LOCATIONS: SelectedLocation[] = [
    { country: "Bangladesh", countryCode: "BD", city: "Pabna" },
    { country: "Bangladesh", countryCode: "BD", city: "Dhaka" },
    { country: "Bangladesh", countryCode: "BD", city: "Chattogram" },
    { country: "Bangladesh", countryCode: "BD", city: "Khulna" },
    { country: "Bangladesh", countryCode: "BD", city: "Rajshahi" },
    { country: "Bangladesh", countryCode: "BD", city: "Sylhet" },
    { country: "Germany", countryCode: "DE", city: "Berlin" },
    { country: "Germany", countryCode: "DE", city: "Munich" },
    { country: "Germany", countryCode: "DE", city: "Hamburg" },
    { country: "United Kingdom", countryCode: "GB", city: "London" },
    { country: "United States", countryCode: "US", city: "New York" },
    { country: "Canada", countryCode: "CA", city: "Toronto" },
    { country: "Australia", countryCode: "AU", city: "Sydney" },
    { country: "United Arab Emirates", countryCode: "AE", city: "Dubai" },
    { country: "India", countryCode: "IN", city: "Kolkata" },
];

function flag(countryCode: string) {
    return countryCode
        .toUpperCase()
        .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

// Location list — mobile menu ar desktop location icon, duijayga thekei
// eki list, eki select/save.
function LocationList({ indent = true }: { indent?: boolean }) {
    const { selected, setSelected } = useSelectedLocation();
    const itemClass = indent ? "cursor-pointer pl-7" : "cursor-pointer";

    return (
        <div className="max-h-64 overflow-y-auto">
            {LOCATIONS.map((loc) => {
                const isCurrent =
                    selected?.city === loc.city &&
                    selected?.countryCode === loc.countryCode;
                return (
                    <DropdownMenuItem
                        key={`${loc.countryCode}-${loc.city}`}
                        className={itemClass}
                        onSelect={() => setSelected(loc)}
                    >
                        <span className="text-base leading-none">{flag(loc.countryCode)}</span>
                        <span className="flex-1 truncate">
                            {loc.city}, {loc.country}
                        </span>
                        {isCurrent && <Check size={16} className="text-primary" />}
                    </DropdownMenuItem>
                );
            })}
            {selected && (
                <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className={itemClass}
                        onSelect={() => setSelected(null)}
                    >
                        Use detected location
                    </DropdownMenuItem>
                </>
            )}
        </div>
    );
}

// Desktop location icon — click korle location list khule.
// Desktop-e two-line menu nai, theme toggle alada icon-ei ache.
export function DesktopLocationMenu({ mobile = false }: { mobile?: boolean } = {}) {
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const { location: detected } = useLocation();
    const { selected } = useSelectedLocation();

    const currentCity = selected?.city ?? detected?.city;
    const currentCountry = selected?.country ?? detected?.country;
    const currentCode = selected?.countryCode ?? detected?.countryCode;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label="Select location"
                title={currentCity ? `${currentCity}, ${currentCountry}` : "Select location"}
                className={`${mobile ? "flex" : "hidden sm:flex"} h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background p-2 text-zinc-500 transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:text-zinc-200 dark:hover:bg-input/50 dark:hover:text-zinc-100`}
            >
                {currentCode ? (
                    <span className="text-lg leading-none">{flag(currentCode)}</span>
                ) : (
                    <MapPin size={20} strokeWidth={1.75} />
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" collisionPadding={8} className="w-60 max-w-[calc(100vw-1rem)]">
                <DropdownMenuLabel>{t("location")}</DropdownMenuLabel>
                <LocationList indent={false} />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

