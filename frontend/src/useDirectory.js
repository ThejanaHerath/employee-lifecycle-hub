import { useEffect, useState } from 'react'
import { employeeRequest } from './auth.js'

// Directory pages are alphabetical. Follow the API cursor before counting statuses.
export function useDirectory(query) {
  const [result, setResult] = useState({})
  useEffect(() => {
    if (query === null) return
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      const items = []
      let path = query
      do {
        const page = await employeeRequest(path, { signal })
        if (signal.aborted) return
        items.push(...page.items)
        if (!page.next_cursor) break
        path = `${query}${query ? '&' : '?'}after=${encodeURIComponent(page.next_cursor)}`
      } while (!signal.aborted)
      setResult({ query, items })
    }
    load().catch((error) => {
      if (!signal.aborted) setResult({ query, error: error.message })
    })
    return () => controller.abort()
  }, [query])
  return result.query === query ? result : {}
}
