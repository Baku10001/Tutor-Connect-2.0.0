import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const MAX_COMPARE = 4

type CompareState = {
  ids: string[]
  toggle: (id: string) => 'added' | 'removed' | 'full'
  remove: (id: string) => void
  clear: () => void
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const current = get().ids
        if (current.includes(id)) {
          set({ ids: current.filter((value) => value !== id) })
          return 'removed'
        }
        if (current.length >= MAX_COMPARE) return 'full'
        set({ ids: [...current, id] })
        return 'added'
      },
      remove: (id) => set({ ids: get().ids.filter((value) => value !== id) }),
      clear: () => set({ ids: [] }),
    }),
    { name: 'tutorconnect:compare', partialize: (state) => ({ ids: state.ids }) },
  ),
)

export { MAX_COMPARE }
