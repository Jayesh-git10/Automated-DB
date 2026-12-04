import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'AutoDB — AI-Powered Database Generator',
  description:
    'A precise workspace for database architecture. Generate schemas from natural language, edit ER diagrams, and apply migrations.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#171A18] text-[#E8E9DF] antialiased selection:bg-[#C6F277] selection:text-[#171A18]">
        <Navbar />
        <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
