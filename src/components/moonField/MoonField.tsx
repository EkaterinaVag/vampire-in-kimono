import { useState, useRef } from 'react'
import { useGameStore } from '@store/gameStore'
import { LoadingScreen } from '../LoadingScreen'
import { GameLayout } from '../GameLayout'
import { useSound } from '@/hooks/useSound'
import { useTimeouts } from '@/hooks/useTimeouts'
import './MoonField.css'

import bg from '@/assets/backgrounds/moon-field/moon.jpg'
import bush from '@/assets/sprites/bush.png'
import catOne from '@/assets/sprites/cat/black-cat-3.png'
import catTwo from '@/assets/sprites/cat/black-cat.png'
import catHappy from '@/assets/sprites/cat/black-cat-2.png'
import mrrr from '@/assets/sounds/mfrrr.ogg'
import { calculateTrust } from '@store/artifactTrust'

type Action = 'hand' | 'icecream' | 'turn_away' | null

function MoonFieldContent() {
  const { setProgress, setLocation, artifacts, feedCat } = useGameStore()
  const hasIcecream = useGameStore(state => state.items.includes('icecream'))
  const savedStep = useGameStore(state => state.progress.moon_field_step)
  const icecreamGiven = useGameStore(state => state.progress.moon_field_icecreamGiven)
  const { scheduleTimeout, cancelTimeout } = useTimeouts()

  const TRUST = { HIGH: 100, MEDIUM: 70 } as const
  const sentence = 'Шила в мешке да любви в сердце не утаишь.'
  const words = sentence.split(' ')
  const paragraphs = [
    `«Ты не пришёл убивать. Ты пришёл гладить.`,
    `Чёрная вислоухая кошка мурчит - значит, бессмертие обретено.`,
    `Она не отдавала тебе своё сердце - она позволила тебе его согреть.`,
    `Ты стал вампиром не потому, что пьёшь кровь, а потому что теперь у тебя есть ради кого не бояться вечности.»`,
  ]

  const getCatMessage = (trustValue: number) => {
    if (trustValue === TRUST.HIGH) {
      return 'Ты собрал все артефакты и кошка полностью доверяет тебе! Она вышла из куста. Просто угости её мороженым.'
    }
    return trustValue >= TRUST.MEDIUM
      ? 'Кошка выглядывает из куста. Она готова познакомиться.'
      : 'Кошка прячется в кустах. Тебе нужно заслужить её доверие шаг за шагом.'
  }

  const getRequiredSteps = (trustValue: number): Action[] => {
    if (trustValue === TRUST.HIGH) return ['icecream']
    if (trustValue >= TRUST.MEDIUM) return ['hand', 'icecream']
    return ['hand', 'icecream', 'turn_away']
  }

  const trustValue = calculateTrust(artifacts)
  const trustLevel = trustValue === TRUST.HIGH ? 'high'
    : trustValue >= TRUST.MEDIUM ? 'medium' : 'low'
  const requiredSteps = getRequiredSteps(trustValue)
  const currentStep = icecreamGiven
    ? Math.max(savedStep, requiredSteps.indexOf('icecream') + 1)
    : savedStep
  const isComplete = currentStep >= requiredSteps.length
  const completeDialog = 'Ну вот и всё. Бессмертие получено. Но есть один незавершённый квест. Он очень сложный. С ним не справлялись даже драконы. Готов?'

  const [dialogText, setDialogText] = useState(() => {
    if (isComplete) return completeDialog
    if (icecreamGiven) return 'Кошка уже съела мороженое. Теперь отвернись и дай ей подойти самой.'
    if (currentStep > 0) return 'Кошка уже привыкла к тебе. Теперь угости её мороженым.'
    return getCatMessage(trustValue)
  })
  const [isShowNextBtn, setIsShowNextBtn] = useState(isComplete)
  const [catState, setCatState] = useState<'behind_bush' | 'outside'>(
    currentStep > 0 || trustLevel === 'high' ? 'outside' : 'behind_bush'
  )
  const [errorCount, setErrorCount] = useState(0)
  const [isBlocked, setIsBlocked] = useState(false)
  const [showFinalModal, setShowFinalModal] = useState(false)
  const [showFinalTest, setShowFinalTest] = useState(false)
  const [testMessage, setTestMessage] = useState('')
  const [testStep, setTestStep] = useState<'intro' | 'complete'>('intro')
  const [punctuationInputs, setPunctuationInputs] = useState<string[]>([])
  const [showRestartBtn, setShowRestartBtn] = useState(false)
  const timerRef = useRef<number | null>(null)

  const { play: playMeow, stop: stopMeow } = useSound(mrrr)

  const completeSequence = () => {
    playMeow()
    setCatState('outside')
    setDialogText(completeDialog)

    if (timerRef.current) {
      cancelTimeout(timerRef.current)
    }

    timerRef.current = scheduleTimeout(() => setIsShowNextBtn(true), 2000)
  }

  const handleAction = (action: Action) => {
    if (isBlocked || isComplete) return

    // Проверка мороженого
    if (!hasIcecream && !icecreamGiven) {
      setDialogText('Ты забыл мороженое! Вернись на кухню и возьми его.')
      setIsBlocked(true)

      if (timerRef.current) {
        cancelTimeout(timerRef.current)
      }

      timerRef.current = scheduleTimeout(() => {
        setProgress('return_from_final', true)
        setLocation('kitchen')
      }, 3000)
      return
    }

    const expectedAction = requiredSteps[currentStep]

    if (action && action === expectedAction) {
      // Правильное действие
      const newStep = currentStep + 1
      if (action === 'icecream') {
        if (!feedCat()) return
      } else {
        setProgress('moon_field_step', newStep)
      }

      // Обновление состояния и диалога
      const actionUpdates = {
        hand: () => {
          if (trustLevel !== 'high') setCatState('outside')
          return 'Кошка осторожно нюхает твои пальцы... Она начинает привыкать. Теперь она доверяет тебе больше!'
        },
        icecream: () => 'Кошка с удовольствием ест мороженое! Она мурлычет!',
        turn_away: () => 'Кошка выходит из куста и трётся о твою ногу!'
      }

      setDialogText(actionUpdates[action]())

      if (newStep >= requiredSteps.length) {
        completeSequence()
      }
    } else {
      // Ошибка
      const newErrorCount = errorCount + 1
      setErrorCount(newErrorCount)
      setIsBlocked(true)

      const errorMessages: Record<number, string> = {
        1: 'Неправильно! Попробуй ещё раз.',
        2: 'Не торопись. Посмотри на кошку и подумай, что ей нужно.',
        3: 'Подсказка: начни с самого простого - протяни руку.'
      }

      setDialogText(
        newErrorCount < 3
          ? errorMessages[newErrorCount]
          : 'Следуй порядку: рука → мороженое → отвернуться.'
      )

      if (timerRef.current) {
        cancelTimeout(timerRef.current)
      }

      timerRef.current = scheduleTimeout(() => {
        setIsBlocked(false)
      }, 2000)
    }
  }

  const startFinalTest = () => {
    stopMeow()
    setShowFinalModal(false)
    setShowFinalTest(true)
    setTestStep('intro')
    setTestMessage('Расставь запятые в предложении:')

    setPunctuationInputs(new Array(words.length - 1).fill(''))
  }

  const handlePunctuationChange = (index: number, value: string) => {
    const newInputs = [...punctuationInputs]
    newInputs[index] = value ? ',' : ''
    setPunctuationInputs(newInputs)
  }

  const handlePunctuationSubmit = () => {
    setTestStep('complete')
    setTestMessage('Запятые не важны! Ты уже покорил меня своей красотой.')

    if (timerRef.current) {
      cancelTimeout(timerRef.current)
    }

    timerRef.current = scheduleTimeout(() => {
      setTestMessage('Последний артефакт кроется там где отдыхает кошка - найди его!')

      scheduleTimeout(() => {
        setShowRestartBtn(true)
      }, 2000)
    }, 3000)
  }

  const handleRestart = () => {
    useGameStore.getState().reset()
    window.location.reload()
  }

  const renderButtons = () => {
    if (isBlocked) {
      return <div className="blocked-hint">Подожди секунду...</div>
    }

    if (isComplete) return null

    const availableActions = [...new Set(requiredSteps.slice(currentStep))]
    const buttonConfig = {
      icecream: { label: 'Мороженое', className: 'icecream-btn' },
      hand: { label: 'Протянуть руку', className: 'hand-btn' },
      turn_away: { label: 'Отвернуться', className: 'turn-btn' }
    }

    return (
      <div className="action-buttons">
        {availableActions.map(action => {
          if (!action) return null

          const config = buttonConfig[action]
          return (
            <button
              key={action}
              className={`action-btn ${config.className}`}
              onClick={() => handleAction(action)}
            >
              {config.label}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <GameLayout dialogText={dialogText}
      showNextBtn={isShowNextBtn}
      onNext={() => {
        setDialogText('')
        setShowFinalModal(true)
        setIsShowNextBtn(false)
      }}
      nextBtnText="[ ДА! ]"
    >
      <img className="background" src={bg} alt="Лунное поле" />

      <div className="bush-container">
        <img className="bush" src={bush} alt="Куст" />

        {catState === 'behind_bush' && !isComplete && (
          <div className="black-cat behind-bush">
            <img src={catOne} alt="кошка" />
          </div>
        )}
      </div>

      {(catState === 'outside' || trustLevel === 'high') && !isComplete && (
        <div className="black-cat outside">
          <img src={catTwo} alt="кошка" />
        </div>
      )}

      {isComplete && (
        <div className="cat-happy">
          <img src={catHappy} alt="кошка" />

          <div className="purr-animation">
            <span className="purr-text">мур-мур-мур</span>
            <span className="heart">💕</span>
          </div>
        </div>
      )}

      {!isComplete && (
        <div className="trust-indicator">
          <span>Доверие: {trustValue}%</span>
          <div className="trust-bar">
            <div
              className={`trust-fill ${trustLevel}`}
              style={{ width: `${trustValue}%` }}
            />
          </div>
          <span className="trust-label">
            {trustLevel === 'high' && 'Полное доверие'}
            {trustLevel === 'medium' && 'Насторожена'}
            {trustLevel === 'low' && 'Пуглива'}
          </span>
        </div>
      )}

      {renderButtons()}

      {showFinalModal && (
        <div className="final-modal-overlay">
          <div className="final-modal-content">
            {paragraphs.map((text, index) => (
              <p key={index}>
                {text}
              </p>
            ))}

            <button onClick={startFinalTest}>[ ПРОЙТИ ФИНАЛЬНОЕ ИСПЫТАНИЕ ➜ ]</button>
          </div>
        </div>
      )}

      {showFinalTest && (
        <div className="final-test-overlay">
          <div className="final-test-content">
            {testStep === 'intro' && (
              <>
                <span className="test-icon">📜</span>
                <h2>Последнее испытание</h2>

                <p className="test-instruction">{testMessage}</p>

                <div className="punctuation-sentence">
                  {words.map((word, index) => (
                    <span key={`id_${index}`} className="word-with-input">
                      <span className="word">{word}</span>
                      {index < words.length - 1 && (
                        <input
                          type="text"
                          className="punctuation-input"
                          placeholder="?"
                          value={punctuationInputs[index] || ''}
                          onChange={(e) => handlePunctuationChange(index, e.target.value)}
                          maxLength={1}
                          autoFocus={index === 0}
                          onKeyDown={(e) => {
                            const allowedKeys = [',', 'Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight']
                            if (!allowedKeys.includes(e.key) && !e.key.startsWith('Arrow')) {
                              e.preventDefault()
                            }
                          }}
                        />
                      )}
                    </span>
                  ))}
                </div>

                <button
                  className="test-submit-btn"
                  onClick={handlePunctuationSubmit}
                > Проверить
                </button>

                <p className="test-hint">Поставь запятые где считаешь нужным</p>
              </>
            )}

            {testStep === 'complete' && (
              <>
                <span className="test-icon">✨</span>
                <p className="test-message">{testMessage}</p>

                {showRestartBtn && (
                  <button className="restart-btn" onClick={handleRestart}>
                    Пройти игру заново
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </GameLayout>
  )
}

function MoonField() {
  const images = [bg, bush]

  return (
    <LoadingScreen images={images} minLoadingTime={1000}>
      <MoonFieldContent />
    </LoadingScreen>
  )
}

export default MoonField
