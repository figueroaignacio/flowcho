import type { Metadata, Viewport } from 'next';
import { Hanken_Grotesk } from 'next/font/google';
import { STATE_KEY } from '@/features/workspace/storage';
import './globals.css';

const hanken = Hanken_Grotesk({ variable: '--font-hanken', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Flowcho', template: '%s, Flowcho' },
  description: 'A quiet timer and a sound mixer for deep work. Find your flow. Stay in it.',
};

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  viewportFit: 'cover',
};

/** Runs before the first paint, so a light theme or an open sidebar does not flash the other. */
const FIRST_PAINT = `try{var s=JSON.parse(localStorage.getItem('${STATE_KEY}')).settings,t=s.theme;if(s.sidebarOpen===true)document.documentElement.dataset.sidebar='open';if(t==='light'||t==='system'&&!matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} dark`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body className="min-h-svh">{children}</body>
    </html>
  );
}
