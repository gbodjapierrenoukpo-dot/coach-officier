import { useEffect, useState } from 'react'
// Mini-routeur par hash : #/journal/new?date=2026-11-30
export function useRoute() {
  const read = () => {
    const h = location.hash.slice(1) || '/today'
    const [path, qs] = h.split('?')
    return { path, q: new URLSearchParams(qs) }
  }
  const [r, setR] = useState(read)
  useEffect(() => { const f = () => { setR(read()); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
}
export const go = (to: string) => { location.hash = to }
export const back = () => history.back()
