import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'لوحة تحكم المشتركين',
  description: 'نظام إدارة متكامل لإدارة المشتركين والموظفين والماليات. لوحة تحكم شاملة تتيح لك إدارة جميع جوانب عملك بكفاءة وسهولة',
  authors: [{ name: 'نظام إدارة المشتركين' }],
  openGraph: {
    title: 'لوحة تحكم المشتركين - نظام إدارة شامل',
    description: 'نظام إدارة متكامل لإدارة المشتركين والموظفين والماليات. لوحة تحكم شاملة تتيح لك إدارة جميع جوانب عملك بكفاءة وسهولة',
    type: 'website',
    url: 'https://asf-front.vercel.app',
    locale: 'ar_SA',
    siteName: 'نظام إدارة المشتركين',
    images: [
      {
        url: 'https://asf-front.vercel.app/Icon.png',
        width: 1200,
        height: 630,
        alt: 'لوحة تحكم المشتركين - نظام إدارة شامل',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'لوحة تحكم المشتركين - نظام إدارة شامل',
    description: 'نظام إدارة متكامل لإدارة المشتركين والموظفين والماليات. لوحة تحكم شاملة تتيح لك إدارة جميع جوانب عملك بكفاءة وسهولة',
    images: ['https://asf-front.vercel.app/Icon.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/Icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

