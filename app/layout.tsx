import type { Metadata } from 'next';
import { Manrope, JetBrains_Mono, Instrument_Serif } from 'next/font/google';
import './ui/globals.css';
import { cn } from '@/lib/utils';

const manrope = Manrope({ subsets: ['latin'], variable: '--font-sans' });

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
});

// Display face: the two auth headlines only.
const instrumentSerif = Instrument_Serif({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-instrument-serif',
});

export const metadata: Metadata = {
    title: {
        default: 'Applify',
        template: '%s · Applify',
    },
    description: 'Shared project boards for teams.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
    return (
        <html
            lang="en"
            className={cn(
                'dark',
                'h-full',
                'antialiased',
                'font-sans',
                manrope.variable,
                jetbrainsMono.variable,
                instrumentSerif.variable,
            )}
        >
            <body className="min-h-full w-full">{children}</body>
        </html>
    );
}
