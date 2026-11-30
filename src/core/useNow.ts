import { useEffect, useState } from 'react'

// Pour tester : localStorage.setItem('coach.fakeTime', '15:30') simule l'heure (supprimer la clé pour revenir à l'heure réelle).
function current() {
  const d = new Date()
  const fake = localStorage.getItem('coach.fakeTime')
  if (fake && /^\d{2}:\d{2}$/.test(fake)) { const [h, m] = fake.split(':').map(Number); d.setHours(h, m) }
  return d
}
export function useNow(ms = 20000) {
  const [now, setNow] = useState(current)
  useEffect(() => { const t = setInterval(() => setNow(current()), ms); return () => clearInterval(t) }, [ms])
  return now
}
