import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ToolsView } from '@/components/tools-view'

export const metadata = {
  title: 'أدوات Message — Handle Chat',
  description: 'كل أدوات Message اللي مش محتاجة محادثة مفتوحة: مذاكرة، فلوس، حاسبات، ألعاب.',
}

export default function ToolsPage() {
  return (
    <main className="min-h-dvh bg-canvas text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          <Link
            href="/"
            aria-label="رجوع للمحادثات / Back to chats"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold">أدوات Message</h1>
            <p className="truncate text-[11px] text-muted-foreground">Message tools · تعمل على جهازك</p>
          </div>
        </div>
      </header>
      <ToolsView />
    </main>
  )
}
