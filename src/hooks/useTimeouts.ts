import { useCallback, useEffect, useRef } from 'react'
import { useGameStore } from '@store/gameStore'

export function useTimeouts() {
  const timeoutIdsRef = useRef(new Set<number>())

  const cancelTimeout = useCallback((id: number) => {
    window.clearTimeout(id)
    timeoutIdsRef.current.delete(id)
  }, [])

  const clearTimeouts = useCallback(() => {
    timeoutIdsRef.current.forEach(id => window.clearTimeout(id))
    timeoutIdsRef.current.clear()
  }, [])

  const scheduleTimeout = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      if (!timeoutIdsRef.current.delete(id)) return
      callback()
    }, delay)
    timeoutIdsRef.current.add(id)
    return id
  }, [])

  useEffect(() => {
    const location = useGameStore.getState().currentLocation
    const unsubscribe = useGameStore.subscribe(state => {
      if (state.currentLocation !== location) clearTimeouts()
    })
    return () => {
      unsubscribe()
      clearTimeouts()
    }
  }, [clearTimeouts])

  return { scheduleTimeout, cancelTimeout, clearTimeouts }
}
