import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Raumakustik Analyzer',
  description: 'Interaktive Analyse und Visualisierung von Raummoden in Audioräumen',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  )
}
