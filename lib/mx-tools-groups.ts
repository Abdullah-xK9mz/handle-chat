/* Where each Message tool lives in handle-chat.
   Edit only this file to move a tool between the composer pin and the /tools page.

   - CHAT_SECTIONS  -> the paperclip sheet inside the composer (tools used in a conversation)
   - TOOL_SECTIONS  -> /tools page, grouped by topic
   - Anything not named below still shows on /tools under "أخرى / Other", so no tool is lost.

   Ids are the ones public/mx-features.js registers on window.__mx.tools. */

export type MxTool = {
  id: string
  group: string
  icon: string
  ar: string
  en: string
  run: () => void
}

export type MxSection = {
  id: string
  ar: string
  en: string
  icon: string
  tools: string[]
}

declare global {
  interface Window {
    __mx?: {
      tools?: MxTool[]
      openMsgSheet?: (element: Element | null) => void
    }
    __mxConfig?: Record<string, boolean>
  }
}

export const CHAT_SECTIONS: MxSection[] = [
  {
    id: 'conversation',
    ar: 'داخل المحادثة',
    en: 'Inside this chat',
    icon: '💬',
    tools: [
      'search', 'stats', 'snap', 'links', 'chatnote', 'bookmarks', 'export', 'lastmsg', 'pick'
    ],
  },
  {
    id: 'writing',
    ar: 'كتابة وإرسال',
    en: 'Writing & sending',
    icon: '✍️',
    tools: [
      'emoji', 'studio', 'mix', 'design', 'mylib', 'pack', 'sug', 'kaomoji', 'snippets',
      'quickrep', 'templates', 'wisdom', 'stamp', 'dividers', 'styles', 'textfx', 'textcase',
      'fancy', 'nickname', 'kaolib', 'emojistats', 'splitmsg', 'linkclean', 'phonetools', 'cipher',
      'secret', 'autocorrect', 'dictate', 'sched', 'emojify', 'transcomp', 'wraptool', 'fixcomp',
      'cleancomp', 'digcomp', 'qcard', 'photo', 'textpoll', 'texttools', 'clip', 'tashkeel',
      'layout', 'repeatx', 'shuffle', 'listsort', 'dedupe', 'listmk', 'findrep', 'extract'
    ],
  },
]

export const TOOL_SECTIONS: MxSection[] = [
  {
    id: 'study',
    ar: 'المذاكرة والتنظيم',
    en: 'Study & planning',
    icon: '📚',
    tools: [
      'notes', 'todo', 'rem', 'timetable', 'studyplan', 'grades', 'gpa', 'homework', 'flashcards',
      'reading', 'speedread', 'readlater', 'events', 'goals', 'mood', 'habits', 'lists',
      'counters', 'wc', 'lettercount', 'occur'
    ],
  },
  {
    id: 'money',
    ar: 'الفلوس',
    en: 'Money',
    icon: '💰',
    tools: [
      'savings', 'debts', 'subs', 'wishlist', 'bill', 'tipcalc', 'currency', 'zakat', 'zakatc',
      'loancalc', 'loansim', 'loan', 'compound', 'margin', 'vat', 'disc2', 'unitprice', 'salary',
      'pchange', 'percent', 'pct', 'fuel', 'fuelc', 'expenses'
    ],
  },
  {
    id: 'health',
    ar: 'الصحة والرياضة',
    en: 'Health & fitness',
    icon: '🏃',
    tools: [
      'gym', 'calories', 'waterc', 'water', 'bmic', 'bmi', 'idealwc', 'idealw', 'sleepcalc',
      'sleep', 'pacec', 'pace', 'bmr'
    ],
  },
  {
    id: 'calc',
    ar: 'حاسبات وأرقام',
    en: 'Calculators & numbers',
    icon: '🧮',
    tools: [
      'agecalc', 'age', 'datediff', 'dataconv', 'datasize', 'numbase', 'bin', 'aspectcalc',
      'aspect', 'gcdlcm', 'gcd', 'primechk', 'prime', 'romannum', 'roman', 'numconv', 'digits',
      'convert', 'units', 'clock', 'tzconv', 'ts', 'quad', 'pyth', 'shapes', 'ratio', 'avg',
      'speed', 'hhmm', 'fraction', 'rand', 'uuid', 'thousands', 'dow', 'bizdays', 'untilclock',
      'num2w', 'cook'
    ],
  },
  {
    id: 'textcode',
    ar: 'نصوص وأكواد وألوان',
    en: 'Text, code & color',
    icon: '🧾',
    tools: [
      'b64', 'json', 'color', 'contrast', 'shades', 'gradient', 'regex', 'slug', 'lorem', 'html',
      'txtbin', 'morse', 'caesar', 'ascii', 'csvmd', 'urlp', 'acro', 'palin', 'textrev',
      'palinchk', 'vowelcnt', 'clean', 'prefix', 'hash', 'repeat', 'listshuffle'
    ],
  },
  {
    id: 'faith',
    ar: 'الصلاة والتاريخ',
    en: 'Prayer & dates',
    icon: '🕌',
    tools: [
      'prayer', 'azkar', 'dates', 'hijri'
    ],
  },
  {
    id: 'fun',
    ar: 'ألعاب وتسلية',
    en: 'Games & fun',
    icon: '🎲',
    tools: [
      'xo', 'g2048', 'snakeg', 'hangman', 'wordle', 'rps', 'guess', 'truthdare', 'wyr', 'ttlie',
      'ship', 'score', 'draw', 'dice', 'decide', 'teamrnd', 'randpick', 'teams', 'fun'
    ],
  },
  {
    id: 'app',
    ar: 'التطبيق والخصوصية',
    en: 'App & privacy',
    icon: '🔒',
    tools: [
      'lock', 'locknow', 'panic', 'blur', 'guard', 'look', 'passgen', 'passgenx', 'pwstr',
      'screentime', 'backup', 'whatsnew', 'full', 'install', 'keys', 'device', 'streak'
    ],
  },
]

export function mxTools(): MxTool[] {
  if (typeof window === 'undefined') return []
  return window.__mx?.tools ?? []
}

export function pickTools(tools: MxTool[], ids: string[]): MxTool[] {
  const byId = new Map(tools.map((tool) => [tool.id, tool]))
  return ids.map((id) => byId.get(id)).filter((tool): tool is MxTool => Boolean(tool))
}

/* tools that are not named in any section, shown under "Other" so nothing disappears */
export function leftoverTools(tools: MxTool[], sections: MxSection[]): MxTool[] {
  const named = new Set<string>()
  for (const section of [...sections, ...CHAT_SECTIONS]) for (const id of section.tools) named.add(id)
  return tools.filter((tool) => !named.has(tool.id))
}

/* Opens the Message per-message tools (copy, read aloud, translate, OTP, ...) for one message.
   The engine finds the message in the DOM by its li id, which handle-chat already sets. */
export function openMessageTools(messageId: number | string) {
  if (typeof document === 'undefined') return
  const element = document.getElementById(`message-${messageId}`)
  window.__mx?.openMsgSheet?.(element)
}
