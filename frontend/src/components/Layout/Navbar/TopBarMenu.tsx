"use client";

// Two-line menu — location select ar dark/light theme option ekhane.
import { useState } from "react";
import { Check, ChevronDown, MapPin, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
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

const LOCATIONS: SelectedLocation[] = [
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

export default function TopBarMenu() {
    const [locationOpen, setLocationOpen] = useState(false);
    const { theme, setTheme } = useTheme();
    const { location: detected } = useLocation();
    const { selected, setSelected } = useSelectedLocation();

    const currentCity = selected?.city ?? detected?.city;
    const currentCountry = selected?.country ?? detected?.country;

    const themeOptions = [
        { value: "light", label: "Light theme", icon: Sun },
        { value: "dark", label: "Dark theme", icon: Moon },
        { value: "system", label: "System theme", icon: Monitor },
    ];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label="More options"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
                <svg
                    width={20}
                    height={20}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    aria-hidden="true"
                >
                    <line x1="4" y1="9" x2="20" y2="9" />
                    <line x1="4" y1="15" x2="20" y2="15" />
                </svg>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" collisionPadding={8} className="w-60 max-w-[calc(100vw-1rem)]">
                <DropdownMenuLabel>Location</DropdownMenuLabel>
                <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={(event) => {
                        event.preventDefault();
                        setLocationOpen((open) => !open);
                    }}
                >
                    <MapPin size={16} />
                    <span className="flex-1 truncate">
                        {currentCity
                            ? `${currentCity}, ${currentCountry}`
                            : "Select location"}
                    </span>
                    <ChevronDown
                        size={16}
                        className={`transition-transform ${locationOpen ? "rotate-180" : ""}`}
                    />
                </DropdownMenuItem>
                {locationOpen && (
                    <div className="max-h-64 overflow-y-auto">
                        {LOCATIONS.map((loc) => {
                            const isCurrent =
                                selected?.city === loc.city &&
                                selected?.countryCode === loc.countryCode;
                            return (
                                <DropdownMenuItem
                                    key={`${loc.countryCode}-${loc.city}`}
                                    className="cursor-pointer pl-7"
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
                                    className="cursor-pointer pl-7"
                                    onSelect={() => setSelected(null)}
                                >
                                    Use detected location
                                </DropdownMenuItem>
                            </>
                        )}
                    </div>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuLabel>Appearance</DropdownMenuLabel>
                {themeOptions.map(({ value, label, icon: Icon }) => (
                    <DropdownMenuItem
                        key={value}
                        className="cursor-pointer"
                        onSelect={() => setTheme(value)}
                    >
                        <Icon size={16} />
                        <span className="flex-1">{label}</span>
                        {theme === value && <Check size={16} className="text-primary" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
