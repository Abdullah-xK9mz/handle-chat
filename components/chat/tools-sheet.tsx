'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useI18n } from '@/components/i18n-provider'
import { CHAT_SECTIONS, pickTools, type MxTool } from '@/lib/mx-tools-groups'
import { useMxTools } from '@/lib/use-mx-tools'

/* The paperclip sheet: Message tools that are used inside a conversation.
   Everything here comes from public/mx-features.js and works locally on the device. */
export function ToolsSheet({ open, onClose, leading }: { open: boolean; onClose: () => void; leading?: ReactNode }) {
  const { locale } = useI18n()
  const tools = useMxTools()
  const [query, setQuery] = useState('')
  const ar = locale === 'ar'

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  const sections = useMemo(() => {
    const search = query.trim().toLowerCase()
    return CHAT_SECTIONS
      .map((section) => ({
        ...section,
        items: pickTools(tools, section.tools).filter((tool) =>
          !search || `${tool.ar} ${tool.en}`.toLowerCase().includes(search),
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [tools, query])

  if (!open) return null

  function launch(tool: MxTool) {
    onClose()
    window.setTimeout(() => tool.run(), 60)
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'أدوات المحادثة' : 'Chat tools'}
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border bg-popover text-popover-foreground shadow-2xl md:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-2 border-b px-4 py-3">
          <span aria-hidden className="text-lg">📎</span>
          <h2 className="min-w-0 flex-1 text-sm font-semibold">{ar ? 'أدوات المحادثة' : 'Chat tools'}</h2>
          <button type="button" onClick={onClose} aria-label={ar ? 'إغلاق' : 'Close'} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </header>

        <div className="px-3 pt-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ar ? 'ابحث في الأدوات…' : 'Search tools…'}
            aria-label={ar ? 'بحث في الأدوات' : 'Search tools'}
            className="h-10 w-full rounded-xl border bg-muted px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-2">
          {leading && <div className="mb-3" data-sheet-leading>{leading}</div>}
          {tools.length === 0 && (
            <p className="px-1 py-6 text-center text-xs text-muted-foreground">
              {ar ? 'الأدوات لسه بتحمّل… جرّب تحديث الصفحة لو فضلت فاضية.' : 'Tools are still loading… refresh if this stays empty.'}
            </p>
          )}
          {sections.map((section) => (
            <section key={section.id} className="mb-3">
              <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground">
                <span aria-hidden>{section.icon}</span>
                {ar ? section.ar : section.en}
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {section.items.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => launch(tool)}
                    className="flex min-h-12 items-center gap-2 rounded-xl border bg-background px-2.5 py-2 text-start text-xs hover:border-primary hover:bg-muted"
                  >
                    <span aria-hidden className="text-base leading-none">{tool.icon}</span>
                    <span className="min-w-0 flex-1 leading-tight">{ar ? tool.ar : tool.en}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          {tools.length > 0 && sections.length === 0 && (
            <p className="px-1 py-6 text-center text-xs text-muted-foreground">{ar ? 'مفيش أداة بالاسم ده.' : 'No tool matches that.'}</p>
          )}
        </div>

        <p className="border-t px-4 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {ar
            ? 'كل الأدوات دي بتشتغل على جهازك وبتتحفظ محليًا. باقي الأدوات (مذاكرة، فلوس، ألعاب) في صفحة الأدوات.'
            : 'These run on your device and save locally. Study, money and games tools live on the tools page.'}
        </p>
      </div>
    </div>
  )
}
