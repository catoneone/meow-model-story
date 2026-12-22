// Keep the actual game controls in the tab order only when this step offers them.
// A container such as a private result may also contain actions (e.g. publish)
// which are deliberately *not* offered during the explanation.
const controls = 'button, input, select, textarea, summary, a[href], [tabindex]'
const groups: Record<string, string> = {
  'goals-1': '.aim-switch button[data-go^="path-"]',
  'atlas-0': '.invention.available, .invention[data-aim]',
  'specialize-0': '.focus-options button',
  'weights-0': '[data-go^="derive-"]',
  'office-0': '.rental',
  'hire-1': '[data-go^="resume-"], .applicants button',
  'lead-0': '.lead-panel[open] .lead-roster button',
  'interview-0': '.interview-talk > .question-btn',
  'network-0': '.star.near:not(.selected)',
  'fund-0': '.vc-row',
  'fund-1': '.vc-choice',
  'bench-1': '.lab-test [data-act^="test-"]',
  'rivals-0': '.rival-summary [data-go^="atfirm-"]',
  'support-0': '[data-go^="assist-"][data-go$="-1"]',
  'trips-0': '.option [data-act^="visit-"], .option [data-go="investors"]',
  'compute-0': '.fleet-counts button',
  'service-0': '.plans .plan',
}
// These steps show the consequences of a choice. They don't require a purchase,
// a public score, a promise to a candidate or spending the last action point.
const alternatives: Record<string, string> = {
  'goals-2': '知道了',
  'fund-1': '先不约谈',
  'order-2': '暂缓交付',
  'order-3': '暂缓验收',
  'bench-1': '保留算力',
  'support-0': '保留时间',
  'trips-0': '留在公司',
}
export function lessonOptions(scope: HTMLElement, step: string, target: HTMLElement) {
  const read = ['bench-2', 'fund-2', 'order-1', 'interview-2', 'network-1', 'coffee-0', 'service-1'].includes(
    step,
  )
  const group = groups[step]
  const choices: HTMLElement[] = read
    ? []
    : group
      ? Array.from(scope.querySelectorAll<HTMLElement>(group))
      : target.matches('input,select,button,summary')
        ? [target]
        : []
  const enabled = choices.filter((el) => !el.matches(':disabled,[data-locked]') && el.getClientRects().length)
  if (step === 'goals-2' && target.matches('.aim-row')) {
    for (const button of scope.querySelectorAll<HTMLElement>('.aim-research button'))
      if (button !== target) enabled.push(button)
  }
  const action = step.startsWith('research-') && target.matches('[data-act^="rd-"]')
  const confirm = action ? '保留预算' : enabled.length ? alternatives[step] : '知道了'
  return { enabled, confirm }
}

export function makeGate() {
  let allowed: HTMLElement[] | undefined
  let complete: (() => void) | undefined
  const muted: HTMLElement[] = []
  function clear() {
    allowed = undefined
    complete = undefined
    for (const el of muted) el.inert = false
    muted.length = 0
  }
  function restrict(scope: HTMLElement, choices: HTMLElement[], done?: () => void) {
    clear()
    if (!choices.length) return
    allowed = choices
    complete = done
    for (const el of scope.querySelectorAll<HTMLElement>(controls)) {
      if (el.inert || choices.some((c) => c.contains(el) || el.contains(c))) continue
      el.inert = true
      muted.push(el)
    }
  }
  function guard(e: Event) {
    if (!allowed) return
    const target = e.target
    if (target instanceof Node && allowed.some((el) => el.contains(target))) {
      if (
        complete &&
        (e.type === 'change' ||
          (e.type === 'click' &&
            !(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)))
      ) {
        const done = complete
        complete = undefined
        done()
      }
      return
    }
    if (e.type === 'keydown' && e instanceof KeyboardEvent && !['Enter', ' ', 'Escape'].includes(e.key))
      return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  for (const name of ['click', 'pointerdown', 'keydown', 'cancel', 'submit', 'input', 'change'])
    window.addEventListener(name, guard, true)
  return { clear, restrict }
}
