import { useEffect, useState, useRef } from 'react'
import './ArtifactNotification.css'

interface ArtifactNotificationProps {
  artifactName: string
  artifactIcon: string
  onComplete?: () => void
  duration?: number
  exitDuration?: number
}

export function ArtifactNotification({
  artifactName,
  artifactIcon,
  onComplete,
  duration = 4000,
  exitDuration = 500,
}: ArtifactNotificationProps) {
  const [isVisible, setIsVisible] = useState(false)

  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    let completeTimer: number | undefined

    const rafId = requestAnimationFrame(() => {
      setIsVisible(true)
    })

    const hideTimer = window.setTimeout(() => {
      setIsVisible(false)

      completeTimer = window.setTimeout(() => {
        onCompleteRef.current?.()
      }, exitDuration)
    }, duration)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      if (hideTimer) clearTimeout(hideTimer)
      if (completeTimer) clearTimeout(completeTimer)
    }
  }, [duration, exitDuration])

  return (
    <div className={`artifact-overlay ${isVisible ? 'visible' : ''}`}>
      <div className="artifact-content">
        <div className="artifact-icon-wrapper">
          <img src={artifactIcon} alt={artifactName} className="artifact-icon" />
          <div className="sparkles">
            <span className="sparkle sparkle-1">✦</span>
            <span className="sparkle sparkle-2">✦</span>
            <span className="sparkle sparkle-3">✦</span>
            <span className="sparkle sparkle-4">✦</span>
            <span className="sparkle sparkle-5">✦</span>
          </div>
        </div>

        <div className="artifact-name-wrapper">
          <span className="artifact-label">✨ ПОЛУЧЕН АРТЕФАКТ!</span>
          <span className="artifact-name">{artifactName}</span>
        </div>
      </div>
    </div>
  )
}