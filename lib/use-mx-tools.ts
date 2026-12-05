'use client'

import { useEffect, useState } from 'react'
import { mxTools, type MxTool } from './mx-tools-groups'

/* public/mx-features.js registers its tools on window.__mx when it loads.
   This hook waits for that (usually instant) instead of rendering an empty list. */
export function useMxTools(): MxTool[] {
  const [tools, setTools] = useState<MxTool[]>([])

  useEffect(() => {
    if (mxTools().length) {
      setTools(mxTools())
      return
    }
    let tries = 0
    const timer = window.setInterval(() => {
      tries += 1
      const list = mxTools()
      if (list.length || tries > 50) {
        window.clearInterval(timer)
        if (list.length) setTools(list)
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [])

  return tools
}
