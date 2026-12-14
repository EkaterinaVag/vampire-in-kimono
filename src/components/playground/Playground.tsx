import { useState, useEffect, useEffectEvent, useRef } from 'react'
import { useGameStore } from '@store/gameStore'
import { GameLayout } from '@components/GameLayout'
import { ArtifactNotification } from '../ui/artifactNotification/ArtifactNotification'
import { LoadingScreen } from '../LoadingScreen'
import usePlayerMovement from '@/hooks/usePlayerMovement'
import getPlayerSprite from '@/utils/playerSprites'
import RoundFailOverlay from '../ui/roundFailOverlay/RoundFailOverlay'
import { useSound } from '@/hooks/useSound'
import { useTimeouts } from '@/hooks/useTimeouts'
import './Playground.css'

import bg from '@/assets/backgrounds/playground/playground-1.png'
import bgTwo from '@/assets/backgrounds/playground/playground-2.png'
import playerStand from '@/assets/sprites/player/stand.png'
import playerLeft from '@/assets/sprites/player/left.png'
import playerRight from '@/assets/sprites/player/right.png'
import baby from '@/assets/sprites/children/baby-1.png'
import pill from '@/assets/sprites/children/pill.png'
import cat from '@/assets/sprites/cat/cat-5.png'
import toy from '@/assets/items/artifacts/toy.png'

import childSound from '@/assets/sounds/child.ogg'
import pillSound from '@/assets/sounds/pill.ogg'

type RoundState = 'playing' | 'losing' | 'lost' | 'won'
type FallingChild = { x: number; y: number }
const ROUND_SECONDS = 60
const hourAt = (secondsLeft: number) => (ROUND_SECONDS - secondsLeft) % 24

const catPhrases = [
  'Этот мир слишком шумный. Я предпочитаю пакеты. Они шуршат. И в них можно спрятаться от детей. Дети - это страшно. Особенно когда они бегают и орут.',
  'Падающие дети - это всегда смешно',
]

function PlaygroundContent() {
  const { setLocation, obtainArtifact, chokopai, spendChokopai, restoreChokopai } = useGameStore()
  const { scheduleTimeout, clearTimeouts } = useTimeouts()
  const [roundState, setRoundState] = useState<RoundState>(chokopai.current === 0 ? 'lost' : 'playing')
  const isRoundActive = roundState === 'playing'
  // Закрываем раунд синхронно, пока React ещё не снял обработчики клавиш и таймеры.
  const roundEndedRef = useRef(!isRoundActive)

  const {
    playerX,
    isMoving,
    isMovingLeft,
    currentScene,
    resetMovement
  } = usePlayerMovement({ isEnabled: isRoundActive })

  const [dialogText, setDialogText] = useState('')
  const [showNextBtn, setShowNextBtn] = useState(false)
  const [showArtifact, setShowArtifact] = useState(false)

  const [gameTime, setGameTime] = useState(ROUND_SECONDS)

  const [tablet, setTablet] = useState<{ x: number; y: number } | null>(null)
  const tabletActive = isRoundActive && tablet !== null
  const [children, setChildren] = useState<FallingChild[]>([])
  const collisionCooldownRef = useRef<number | null>(null)
  const playerSpriteRef = useRef<HTMLImageElement>(null)
  const tabletSpriteRef = useRef<HTMLImageElement>(null)

  const { play: playChildSound } = useSound(childSound)
  const { play: playPillSound } = useSound(pillSound)

  const catPhraseIndexRef = useRef(0)

  useEffect(() => {
    if (!isRoundActive) return
    if (currentScene === 1) {
      const currentPhrase = catPhrases[catPhraseIndexRef.current % catPhrases.length]
      setDialogText(currentPhrase)
      catPhraseIndexRef.current += 1
    } else {
      setDialogText('')
    }
  }, [currentScene, isRoundActive])

  const finishRound = (result: Exclude<RoundState, 'playing'>) => {
    if (roundEndedRef.current) return false
    roundEndedRef.current = true
    clearTimeouts()
    resetMovement()
    setRoundState(result)
    if (result === 'losing') scheduleTimeout(() => setRoundState('lost'), 500)
    return true
  }

  const handleResetRound = () => {
    clearTimeouts()
    collisionCooldownRef.current = null
    roundEndedRef.current = false
    setRoundState('playing')
    setGameTime(ROUND_SECONDS)
    setTablet(null)
    setChildren([])
    setDialogText('')
    restoreChokopai()
    resetMovement()
  }

  const handleChildCollision = () => {
    if (roundEndedRef.current) return
    if (collisionCooldownRef.current) return

    collisionCooldownRef.current = scheduleTimeout(() => {
      collisionCooldownRef.current = null
    }, 1000)

    if (useGameStore.getState().chokopai.current > 0) {
      playChildSound({ volume: 0.3 })
      spendChokopai()
      const remainingChokopai = useGameStore.getState().chokopai.current
      setDialogText(`Ой! Ты потерял чокопай. Осталось: ${remainingChokopai}`)

      if (remainingChokopai === 0) {
        finishRound('losing')
      }
    } else {
      finishRound('lost')
    }
  }

  const expireRound = useEffectEvent(() => {
    if (finishRound('lost')) setDialogText('Время вышло!')
  })

  useEffect(() => {
    if (!isRoundActive) return
    let remaining = ROUND_SECONDS
    const timer = setInterval(() => {
      if (roundEndedRef.current) return
      remaining -= 1
      setGameTime(remaining)
      if (remaining === 0) expireRound()
      if (hourAt(remaining) === 17) {
        setTablet({ x: 20 + Math.random() * 60, y: -10 })
        setDialogText('Таблетка! Нажми E, чтобы поймать!')
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [isRoundActive])

  const catchTablet = useEffectEvent(() => {
    if (useGameStore.getState().chokopai.current === 0 || !finishRound('won')) return

    playPillSound()
    setTablet(null)
    setGameTime(0)
    setChildren([])

    setDialogText('Ты поймал таблетку! Дети исчезли.')

    scheduleTimeout(() => {
      setShowArtifact(true)
      obtainArtifact('rattle')
      setDialogText('Мя. Ребёнок уронил игрушку. Я подобрал. Держи. Потряси, если страшно. Мне помогает. Но вообще я ничего не боюсь. Кроме пылесоса.')

      scheduleTimeout(() => {
        setShowArtifact(false)
        setDialogText('Дальше кухня. Там тебя ждёт важный выбор. Окрошка или кровь. Или… кое-что ещё. Я бы сказал что, но это испортит сюрприз. А я люблю сюрпризы. Особенно если они шуршат.')
        setShowNextBtn(true)
      }, 8000)
    }, 800)
  })

  const currentHour = hourAt(gameTime)

  useEffect(() => {
    if (!tablet || !isRoundActive) return
    const timer = window.setTimeout(() => {
      if (roundEndedRef.current) return
      const y = tablet.y + 1.2
      if (y > 110) {
        setTablet(null)
        setDialogText('Таблетка упала... Ты не успел.')
        scheduleTimeout(() => setDialogText(''), 1500)
      } else {
        setTablet({ ...tablet, y })
      }
    }, 50)

    return () => window.clearTimeout(timer)
  }, [tablet, isRoundActive, scheduleTimeout])

  useEffect(() => {
    if (!tabletActive) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const playerBounds = playerSpriteRef.current?.getBoundingClientRect()
        const tabletBounds = tabletSpriteRef.current?.getBoundingClientRect()
        if (!playerBounds || !tabletBounds) return

        if (
          playerBounds.left < tabletBounds.right &&
          playerBounds.right > tabletBounds.left &&
          playerBounds.top < tabletBounds.bottom &&
          playerBounds.bottom > tabletBounds.top
        ) {
          catchTablet()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [tabletActive])

  const advanceChildren = useEffectEvent((falling: FallingChild[]) => {
    const next: FallingChild[] = []
    for (const child of falling) {
      const y = child.y + 1.5
      const distance = Math.abs(playerX - child.x) / 100 * window.innerWidth
      if (y > 40 && y < 55 && distance < 50) {
        handleChildCollision()
      } else if (y <= 110) {
        next.push({ x: child.x, y })
      }
    }
    return next
  })

  useEffect(() => {
    if (!isRoundActive) return
    let falling: FallingChild[] = []
    const spawnTimer = window.setInterval(() => {
      if (roundEndedRef.current) return
      falling = [...falling, { x: 5 + Math.random() * 90, y: -10 }]
      setChildren(falling)
    }, 1200)
    const fallTimer = window.setInterval(() => {
      if (roundEndedRef.current) return
      falling = advanceChildren(falling)
      setChildren(falling)
    }, 50)

    return () => {
      clearInterval(spawnTimer)
      clearInterval(fallTimer)
    }
  }, [isRoundActive])

  const handleContinue = () => {
    setLocation('kitchen')
  }

  const handleArtifactComplete = () => {
    setShowArtifact(false)
  }

  const backgrounds = [bg, bgTwo]

  return (
    <GameLayout
      dialogText={dialogText || ''}
      showNextBtn={showNextBtn}
      onNext={handleContinue}
    >
      <img
        className="background"
        src={backgrounds[currentScene]}
        alt="Playground background"
      />

      <div
        className={`player-one ${isMoving ? 'moving' : ''}`}
        style={{ left: `${playerX}%` }}
      >
        <img
          ref={playerSpriteRef}
          src={getPlayerSprite(isMoving, isMovingLeft)}
          alt="Вампир в кимоно"
          style={{ transform: !isMovingLeft ? 'scaleX(-1)' : 'scaleX(1)' }}
        />
      </div>

      <div className="clock-wrapper">
        <div className={`clock-display ${currentHour === 17 ? 'seventeen' : ''}`}>
          <span className="clock-hours">
            {String(currentHour).padStart(2, '0')}:00
          </span>
        </div>

        <div className="progress-label">
          до конца тура {gameTime} сек
        </div>
      </div>

      {children.map((child, id) => (
        <div
          key={id + 1}
          className="child"
          style={{ left: `${child.x}%`, top: `${child.y}%` }}
        >
          <img src={baby} alt="Ребёнок" />
        </div>
      ))}

      {tabletActive && (
        <div
          className="tablet"
          style={{ left: `${tablet.x}%`, top: `${tablet.y}%` }}
        >
          <img ref={tabletSpriteRef} src={pill} alt="Таблетка" />
          <span className="tablet-hint">[E]</span>
        </div>
      )}

      {currentScene === 1 && (
        <img
          className='cat-lie'
          src={cat}
          alt="кошка"
        />
      )}

      <div className="controls-hint">
        ← → или A D - движение
      </div>

      {roundState === 'lost' && (
        <RoundFailOverlay
          title={chokopai?.current === 0 ? 'Раунд проигран!' : 'Время вышло!'}
          onAction={handleResetRound}
        />
      )}

      {showArtifact && (
        <ArtifactNotification
          artifactName="Погремушка забытого детства"
          artifactIcon={toy}
          onComplete={handleArtifactComplete}
        />
      )}
    </GameLayout>
  )
}

function Playground() {
  const images = [bg, bgTwo, playerStand, playerLeft, playerRight, baby, pill, cat, toy]

  return (
    <LoadingScreen images={images} minLoadingTime={1000}>
      <PlaygroundContent />
    </LoadingScreen>
  )
}

export default Playground
