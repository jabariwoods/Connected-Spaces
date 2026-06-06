import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'T Connect WiFi',
    template: '%s · T Connect',
  },
  description: 'Get connected at T Connect hotspots across Lesotho.',
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1, // prevent zoom on form inputs
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full antialiased bg-surface text-text-primary">
        {children}
      </body>
    </html>
  )
}
