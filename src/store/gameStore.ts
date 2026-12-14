import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { GameStore } from './types'

const getInitialState = (): Omit<GameStore,
  'setLocation' | 'setProgress' |
  'addItem' | 'removeItem' | 'hasItem' | 'feedCat' | 'spendChokopai' |
  'addChokopai' | 'expandChokopaiSlots' | 'consumeRaf' |
  'addSleepiness' | 'resetSleepiness' | 'obtainArtifact' |
  'hasArtifact' | 'reset' | 'restoreChokopai'
> => ({
  currentLocation: 'prologue',
  progress: {
    kitchen_choice: null,
    kitchen_icecreamTaken: false,
    kitchen_rafTaken: false,
    kitchen_rafUsed: false,
    return_from_final: false,
    moon_field_step: 0,
    moon_field_icecreamGiven: false,
  },
  items: [],
  chokopai: { max: 3, current: 3 },
  effects: { sleepiness: 0 },
  artifacts: [],
})

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      setLocation: (location) => {
        set({ currentLocation: location })
      },

      setProgress: (key, value) => {
        set((state) => ({
          progress: { ...state.progress, [key]: value },
        }))
      },

      addItem: (item) => {
        set((state) => ({
          items: state.items.includes(item) ? state.items : [...state.items, item],
        }))
      },
      removeItem: (item) => {
        set((state) => ({
          items: state.items.filter((i) => i !== item),
        }))
      },
      hasItem: (item) => {
        return get().items.includes(item)
      },
      feedCat: () => {
        const state = get()
        if (state.progress.moon_field_icecreamGiven || !state.items.includes('icecream')) {
          return false
        }
        set({
          items: state.items.filter(item => item !== 'icecream'),
          progress: {
            ...state.progress,
            moon_field_step: state.progress.moon_field_step + 1,
            moon_field_icecreamGiven: true,
          },
        })
        return true
      },

      spendChokopai: () => {
        set((state) => {
          if (state.chokopai.current <= 0) return state
          return {
            chokopai: { ...state.chokopai, current: state.chokopai.current - 1 },
          }
        })
      },
      addChokopai: () => {
        set((state) => {
          if (state.chokopai.current >= state.chokopai.max) return state
          return {
            chokopai: { ...state.chokopai, current: state.chokopai.current + 1 },
          }
        })
      },
      expandChokopaiSlots: () => {
        set((state) => {
          if (state.chokopai.max === 4) return state
          return { chokopai: { max: 4, current: 4 } }
        })
      },
      restoreChokopai: () => {
        set((state) => {
          if (state.chokopai.current === state.chokopai.max) return state
          return {
            chokopai: { ...state.chokopai, current: state.chokopai.max },
          }
        })
      },


      addSleepiness: (value: number) => {
        set((state) => {
          const newValue = state.progress.kitchen_rafUsed
            ? 0
            : Math.min(100, Math.max(0, state.effects.sleepiness + value))
          if (newValue === state.effects.sleepiness) return state
          return { effects: { ...state.effects, sleepiness: newValue } }
        })
      },
      resetSleepiness: () => {
        set((state) => {
          if (state.effects.sleepiness === 0) return state
          return { effects: { ...state.effects, sleepiness: 0 } }
        })
      },
      consumeRaf: () => {
        set((state) => ({
          items: state.items.filter(item => item !== 'raf'),
          progress: { ...state.progress, kitchen_rafUsed: true },
          effects: { ...state.effects, sleepiness: 0 },
        }))
      },

      obtainArtifact: (id) => {
        set((state) => ({
          artifacts: state.artifacts.includes(id) ? state.artifacts : [...state.artifacts, id],
        }))
      },
      hasArtifact: (id) => get().artifacts.includes(id),

      reset: () => {
        set(getInitialState())
        localStorage.removeItem('game-storage')
      },
    }),
    {
      name: 'game-storage',
      merge: (persistedState, currentState) => {
        const saved = persistedState as Partial<GameStore> | undefined
        const progress = { ...currentState.progress, ...saved?.progress }

        if (saved?.progress?.moon_field_icecreamGiven === undefined) {
          progress.moon_field_icecreamGiven = saved?.currentLocation === 'moon_field'
            && progress.kitchen_icecreamTaken
            && saved.items !== undefined
            && !saved.items.includes('icecream')
        }

        return { ...currentState, ...saved, progress }
      },
      partialize: (state) => ({
        currentLocation: state.currentLocation,
        progress: state.progress,
        items: state.items,
        chokopai: state.chokopai,
        effects: { sleepiness: state.effects.sleepiness },
        artifacts: state.artifacts,
      }),
    }
  )
)

export default useGameStore
