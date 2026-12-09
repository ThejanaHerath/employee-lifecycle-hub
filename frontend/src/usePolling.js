import { useEffect, useState } from 'react'
import { protectedRequest } from './auth.js'

export function usePolling(path, interval = 3000) {
  const [state, setState] = useState({ path: '', data: null, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    let timer
    async function load() {
      try {
        const data = await protectedRequest(path, { signal: controller.signal })
        if (!controller.signal.aborted) setState({ path, data, error: '' })
      } catch (failure) {
        if (!controller.signal.aborted) setState({ path, data: null, error: failure.message })
      } finally {
        if (!controller.signal.aborted && interval) timer = window.setTimeout(load, interval)
      }
    }
    load()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [path, interval])
  return state.path === path ? state : { data: null, error: '' }
}
