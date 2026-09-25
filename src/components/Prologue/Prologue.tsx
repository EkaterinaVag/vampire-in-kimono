import { useGameStore } from '@store/gameStore'
import { LoadingScreen } from '../LoadingScreen'
import './Prologue.css'

import bg from '@/assets/backgrounds/prologue/prologue.png'

const paragraphs = [
  `«Лобные доли сформированы. Ты больше не ребёнок, который убегает от чувств.`,
  `Бессмертие не в крови. Бессмертие в готовности умереть от скуки рядом с ней и воскреснуть от её смеха.`,
  `Она не отдаст сердце просто так.`,
  `Вперёд. Кот уже ест наполнитель.»`,
]

const DELAY = 1.2
const PARAGRAPH_FADE = 0.5

function PrologueContent() {
  const setLocation = useGameStore((s) => s.setLocation)
  const handleStart = () => setLocation('hallway')
  const buttonDelay = paragraphs.length * DELAY + 0.3

  return (
    <div className="prologue">
      <img className="background" src={bg} alt="Prologue background" />
      <div className="prologue-overlay">
        <div className="text-container">
          {paragraphs.map((text, index) => (
            <p
              key={index}
              className="prologue-paragraph"
              style={{
                animationDelay: `${index * DELAY}s`,
                animationDuration: `${PARAGRAPH_FADE}s`,
              }}
            >
              {text}
            </p>
          ))}

          <button
            onClick={handleStart}
            className="start-button"
            style={{ animationDelay: `${buttonDelay}s` }}
          >
            [ В ПУТЬ! ]
          </button>
        </div>
      </div>
    </div>
  )
}

function Prologue() {
  const images = [bg]

  return (
    <LoadingScreen images={images} minLoadingTime={1000}>
      <PrologueContent />
    </LoadingScreen>
  )
}

export default Prologue