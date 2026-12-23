import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './popup.css'

const options = [
  ['native', 'Chrome 標準', 'Chrome の矢印と戻る操作を使う'],
  ['assist', 'スワイプで戻る', '補助モード（矢印なし）'],
  ['off', 'オフ', 'X の動作をそのまま使う'],
]

function Popup({ initial }: { initial: string }) {
  const [mode, setMode] = useState(initial)
  async function select(value: string) {
    await chrome.storage.local.set({ mode: value })
    setMode(value)
  }
  return <main>
    <header><span>←</span>X Swipe Back</header>
    <fieldset>
      <legend>x.com での動作</legend>
      {options.map(([value, title, hint]) =>
        <label key={value}>
          <input type="radio" name="mode" checked={mode === value}
            onChange={() => select(value)} />
          <div>{title}<small>{hint}</small></div>
        </label>)}
    </fieldset>
  </main>
}

async function start() {
  const { mode } = await chrome.storage.local.get({ mode: 'native' })
  createRoot(document.getElementById('root')!).render(<Popup initial={String(mode)} />)
}
void start()
