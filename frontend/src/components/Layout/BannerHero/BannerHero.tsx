import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function BannerHero() {
    return (
        <div className="px-3 sm:px-5 lg:px-0">
            <div className="relative container mx-auto my-4 flex min-h-[260px] w-full items-center overflow-hidden rounded-lg shadow-lg sm:min-h-[320px] md:h-80">
                {/* Background Image with Dark Overlay */}
                <div
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                    style={{
                        backgroundImage: `url('https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?q=80&w=1600&auto=format&fit=crop')`,
                    }}
                >
                    {/* Dark gradient overlay for text readability */}
                    <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/60 to-black/30 md:to-transparent" />
                </div>

                {/* Content */}
                <div className="relative z-10 min-w-0 max-w-xl space-y-2.5 px-5 py-8 text-white sm:space-y-4 sm:px-8 md:px-16">
                    <h1 className="text-2xl leading-tight font-bold tracking-tight break-words sm:text-3xl md:text-5xl">
                        Returns made simple
                    </h1>
                    <p className="text-xs sm:text-sm md:text-base text-neutral-200 max-w-md">
                        Not happy with your purchase? It&apos;s easy to start a return.
                    </p>
                    <div className="pt-2 sm:pt-3">
                        <Link href="/join">
                            <Button
                                variant="default"
                                className="min-h-11 cursor-pointer rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 sm:px-8 sm:py-3 sm:text-sm md:px-10 md:py-5"
                            >
                                Create account
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
