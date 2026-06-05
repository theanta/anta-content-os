import type { Metadata } from 'next'
import { Syne, Space_Mono } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/Sidebar'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
})

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
})

export const metadata: Metadata = {
  title: 'ANTA OS',
  description: 'Instagram Growth OS by ANTA',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${syne.variable} ${spaceMono.variable} bg-anta-bg`}>
      <body className="font-syne text-anta-text flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-8 ml-[220px]">
          {children}
        </main>
      </body>
    </html>
  )
}
