import type { Subject } from '../db/db'
// Noms FR modifiables dans Planning › Matières.
export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'astro', ru: 'Астрономия', fr: 'Astronomie', color: '#6b8fd6' },
  { id: 'deshif', ru: 'Топографическое дешифрирование', fr: 'Déchiffrement topographique', color: '#c9a54a' },
  { id: 'tmogi', ru: 'ТМОГИ', fr: 'TMOGI', color: '#5fa88a' },
  { id: 'psy', ru: 'Психология и педагогика', fr: 'Psychologie et pédagogie', color: '#b07cc6' },
  { id: 'rhbz', ru: 'РХБЗ', fr: 'Protection NRBC', color: '#c46a4a' },
  { id: 'rus', ru: 'Русский язык', fr: 'Langue russe', color: '#8aa0b0' },
  { id: 'fiz', ru: 'Физподготовка', fr: 'Préparation physique', color: '#7f9a4f' },
]
