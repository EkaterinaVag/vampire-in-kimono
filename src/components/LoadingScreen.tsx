import { useState, useEffect, useRef } from 'react'
import './LoadingScreen.css'

interface LoadingScreenProps {
    children: React.ReactNode
    images: string[] // массив изображений для предзагрузки
    minLoadingTime?: number // минимальное время показа лоадера
}

export function LoadingScreen({
    children,
    images,
    minLoadingTime = 1000,
}: LoadingScreenProps) {
    const [isLoading, setIsLoading] = useState(true)
    const [progress, setProgress] = useState(0)
    const [showChildren, setShowChildren] = useState(false)

    const startTimeRef = useRef(0)
    const cancelledRef = useRef(false)

    useEffect(() => {
        cancelledRef.current = false
        startTimeRef.current = Date.now()

        let timerId: number | undefined

        const finish = (delay: number) => {
            timerId = window.setTimeout(() => {
                if (cancelledRef.current) return
                setIsLoading(false)
                setShowChildren(true)
            }, delay)
        }

        if (images.length === 0) {
            finish(minLoadingTime)
            return () => {
                cancelledRef.current = true
                if (timerId) clearTimeout(timerId)
            }
        }

        const total = images.length
        let loaded = 0

        const loadImage = (src: string) =>
            new Promise<void>((resolve) => {
                const img = new Image()
                const done = () => {
                    loaded++
                    if (!cancelledRef.current) {
                        setProgress((loaded / total) * 100)
                    }
                    resolve()
                }
                img.onload = done
                img.onerror = done
                img.src = src
            })

        Promise.all(images.map(loadImage)).then(() => {
            if (cancelledRef.current) return
            const elapsed = Date.now() - startTimeRef.current
            const remaining = Math.max(0, minLoadingTime - elapsed)
            finish(remaining)
        })

        return () => {
            cancelledRef.current = true
            if (timerId) clearTimeout(timerId)
        }
    }, [images, minLoadingTime])

    if (isLoading) {
        return (
            <div className="loading-screen">
                <div className="particle"></div>
                <div className="particle"></div>
                <div className="particle"></div>
                <div className="particle"></div>
                <div className="particle"></div>

                <div className="loader-container">
                    <div className="loader-spinner"></div>
                    <div className="loader-progress">
                        <div
                            className="loader-progress-bar"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <p className="loader-text">
                        Загрузка
                        <span>.</span>
                        <span>.</span>
                        <span>.</span>
                        <span style={{ marginLeft: '4px' }}>
                            {Math.round(progress)}%
                        </span>
                    </p>
                </div>
            </div>
        )
    }

    return showChildren ? <>{children}</> : null
}