const style = document.createElement('style')
style.textContent = 'html:root, html body { overscroll-behavior-x: auto !important }'

function hasHorizontalScroll(event: WheelEvent) {
  for (const element of event.composedPath()) {
    if (element === document.body || element === document.documentElement) break
    if (!(element instanceof HTMLElement)) continue
    if (element.isContentEditable || element.matches('input,textarea,video')) return true
    if (element.scrollWidth > element.clientWidth &&
        /auto|scroll/.test(getComputedStyle(element).overflowX)) return true
  }
  return false
}

let last = -Infinity
let distance = 0
let state: 'ignore' | 'tracking' | 'done' = 'ignore'

function swipe(event: WheelEvent) {
  const { deltaX: x, deltaY: y, timeStamp: now } = event
  if (!event.isTrusted) return
  // Classify once per gesture, including its inertial tail.
  if (now - last > 300) {
    distance = 0
    state = x < 0 && -x > 1.5 * Math.abs(y) && !hasHorizontalScroll(event)
      ? 'tracking' : 'ignore'
  }
  last = now
  if (state === 'ignore') return
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
      event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || !event.cancelable) {
    state = 'ignore'
    return
  }
  // Block native navigation only for the gesture we handle.
  event.preventDefault()
  if (state === 'done') return
  if (x > 0 || Math.abs(y) > Math.abs(x)) {
    state = 'ignore'
    return
  }
  distance -= x
  if (distance >= 120) {
    state = 'done'
    history.back()
  }
}

function apply(mode: unknown) {
  window.removeEventListener('wheel', swipe, true)
  style.remove()
  last = -Infinity
  if (mode === 'native') document.documentElement.append(style)
  if (mode === 'assist') {
    window.addEventListener('wheel', swipe, { capture: true, passive: false })
  }
}

async function initialize() {
  const { mode } = await chrome.storage.local.get({ mode: 'assist' })
  apply(mode)
}
chrome.storage.local.onChanged.addListener(changes => {
  if (changes.mode) apply(changes.mode.newValue ?? 'assist')
})
window.addEventListener('pageshow', event => {
  if (event.persisted) void initialize()
})
void initialize()
