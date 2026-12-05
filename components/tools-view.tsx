'use client'

import { useMemo, useState } from 'react'
import { useI18n } from '@/components/i18n-provider'
import { TOOL_SECTIONS, leftoverTools, pickTools, type MxTool } from '@/lib/mx-tools-groups'
import { useMxTools } from '@/lib/use-mx-tools'

/* /tools: every Message tool that is not tied to an open conversation,
   grouped by topic. Tools used inside a chat live behind the paperclip button instead. */
export function ToolsView() {
  const { locale } = useI18n()
  const tools = useMxTools()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const ar = locale === 'ar'

  const sections = useMemo(() => {
    const search = query.trim().toLowerCase()
    const match = (tool: MxTool) => !search || `${tool.ar} ${tool.en}`.toLowerCase().includes(search)
    const list = TOOL_SECTIONS.map((section) => ({
      ...section,
      items: pickTools(tools, section.tools).filter(match),
    }))
    const rest = leftoverTools(tools, TOOL_SECTIONS).filter(match)
    if (rest.length) list.push({ id: 'other', ar: 'أخرى', en: 'Other', icon: '🧩', tools: [], items: rest })
    return list
      .filter((section) => section.items.length > 0)
      .filter((section) => category === 'all' || section.id === category)
  }, [tools, query, category])

  const chips = [
    { id: 'all', icon: '✦', label: ar ? 'الكل' : 'All' },
    ...TOOL_SECTIONS.map((section) => ({ id: section.id, icon: section.icon, label: ar ? section.ar : section.en })),
  ]

  function launch(tool: MxTool) {
    window.setTimeout(() => tool.run(), 30)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={ar ? 'ابحث في الأدوات…' : 'Search tools…'}
        aria-label={ar ? 'بحث في الأدوات' : 'Search tools'}
        className="h-11 w-full rounded-xl border bg-muted px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
      />

      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label={ar ? 'أقسام الأدوات' : 'Tool sections'}>
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={category === chip.id}
            onClick={() => setCategory(chip.id)}
            className={
              'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ' +
              (category === chip.id ? 'border-primary bg-primary/15 text-primary' : 'bg-background text-muted-foreground hover:bg-muted')
            }
          >
            <span aria-hidden>{chip.icon}</span>
            {chip.label}
          </button>
        ))}
      </div>

      {tools.length === 0 && (
        <p className="py-10 text-center text-xs text-muted-foreground">{ar ? 'الأدوات لسه بتحمّل…' : 'Tools are still loading…'}</p>
      )}

      {sections.map((section) => (
        <section key={section.id} className="mt-5">
          <h2 className="mb-2 flex items-center gap-2 px-0.5 text-xs font-semibold text-muted-foreground">
            <span aria-hidden>{section.icon}</span>
            {ar ? section.ar : section.en}
            <span className="text-[10px] font-normal opacity-70">({section.items.length})</span>
          </h2>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {section.items.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => launch(tool)}
                className="flex min-h-14 items-center gap-2 rounded-xl border bg-background px-3 py-2 text-start text-xs hover:border-primary hover:bg-muted"
              >
                <span aria-hidden className="text-base leading-none">{tool.icon}</span>
                <span className="min-w-0 flex-1 leading-tight">{ar ? tool.ar : tool.en}</span>
              </button>
            ))}
          </div>
        </section>
      ))}

      {tools.length > 0 && sections.length === 0 && (
        <p className="py-10 text-center text-xs text-muted-foreground">{ar ? 'مفيش أداة بالاسم ده.' : 'No tool matches that.'}</p>
      )}

      <p className="mt-8 text-[11px] leading-relaxed text-muted-foreground">
        {ar
          ? 'كل الأدوات بتشتغل على جهازك وبتتحفظ محليًا، مفيش حاجة بتتبعت للسيرفر. أدوات المحادثة (بحث، تصدير، ملصقات) موجودة جوه الشات تحت زرار 📎.'
          : 'Everything runs on your device and saves locally; nothing is sent to the server. Chat tools (search, export, stickers) live inside a chat behind the 📎 button.'}
      </p>
    </div>
  )
}
