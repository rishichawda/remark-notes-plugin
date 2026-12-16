// Wires the home page playground: the markdown box, the look select and the scheme radios.
// Everything written to the output comes from renderNotes (the plugin, in the browser), whose
// pipeline drops raw HTML from the input. Nothing the user types is ever assigned as HTML.
import type { NoteVariant } from 'remark-notes-plugin/browser'
import { renderNotes } from '../lib/render-browser'

const DEBOUNCE_MS = 150

const input = document.querySelector<HTMLTextAreaElement>('#pg-input')
const look = document.querySelector<HTMLSelectElement>('#pg-look')
const output = document.querySelector<HTMLElement>('#pg-output')
const surface = document.querySelector<HTMLElement>('#pg-surface')
const status = document.querySelector<HTMLElement>('#pg-status')
const limitNote = document.querySelector<HTMLElement>('#pg-limit')
const schemeRadios = document.querySelectorAll<HTMLInputElement>('input[name="pg-scheme"]')

if (input && look && output && surface && status && limitNote) {
  // Two numbers from the markup (src/data/playground.json): how many characters of the box the
  // preview renders, and how many nodes one output group holds. Both are required: a missing
  // value is a bug in the page, so this throws and leaves the editor disabled.
  const limit = Number(input.dataset.limit)
  const groupSize = Number(input.dataset.groupSize)
  if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(groupSize) || groupSize < 1) {
    throw new Error('playground: data-limit and data-group-size must be positive integers')
  }
  let capped = false
  let timer: number | undefined
  // Renders finish in any order, so only the newest call may write the output. Clearing
  // the box also bumps this, which drops a render that is still running.
  let latest = 0

  // The status line is for changes the user makes outside the text box (look, scheme, cleared,
  // error). While typing, nothing is announced: the output is not a live region, because a
  // whole note re-read at every pause would be noise.
  const announce = (message: string) => {
    status.textContent = ''
    requestAnimationFrame(() => (status.textContent = message))
  }

  // Many siblings under one parent make some browsers very slow (measured: WebKit takes about
  // 20 s to insert 2000 paragraphs into one container on this page, because of Starlight's
  // `:has(~ ...)` list rule; the same markup in groups of 50 takes 13 ms). So the output is
  // never one long list of blocks: the nodes are put in `display: contents` groups, which
  // lays out exactly like the flat list. The markup is parsed in a template first (nothing
  // renders from it yet), and only the finished fragment is attached.
  function show(html: string) {
    const template = document.createElement('template')
    template.innerHTML = html // only renderNotes output: the pipeline drops raw HTML from the input
    const nodes = [...template.content.childNodes]
    const fragment = document.createDocumentFragment()
    for (let i = 0; i < nodes.length; i += groupSize) {
      const group = document.createElement('div')
      group.className = 'pg-group'
      group.append(...nodes.slice(i, i + groupSize))
      fragment.append(group)
    }
    output!.replaceChildren(fragment)
  }

  // `message` is announced once the output has changed; leave it out to stay silent. The cap
  // notice is announced when the cap starts to apply, not on every render while it does.
  function finish(message: string | undefined, nowCapped: boolean) {
    const announceCap = nowCapped && !capped
    capped = nowCapped
    limitNote!.hidden = !nowCapped
    if (announceCap) announce(limitNote!.textContent ?? '')
    else if (message !== undefined) announce(message)
  }

  async function render(message?: string) {
    const run = ++latest
    const full = input!.value
    const source = clip(full)
    const nowCapped = source.length !== full.length
    if (source.trim() === '') {
      output!.replaceChildren()
      finish(message, nowCapped)
      return
    }
    try {
      const html = await renderNotes(source, { variant: look!.value as NoteVariant })
      if (run !== latest) return
      show(html)
      finish(message, nowCapped)
    } catch {
      if (run !== latest) return
      const note = document.createElement('p')
      note.className = 'pg-error'
      note.textContent = 'This input could not be rendered.'
      output!.replaceChildren(note)
      announce('This input could not be rendered.')
    }
  }

  // Cuts at the last line break when there is one in the second half, so a note is not split mid-line.
  function clip(text: string) {
    if (text.length <= limit) return text
    const cut = text.lastIndexOf('\n', limit)
    return text.slice(0, cut > limit / 2 ? cut : limit)
  }

  const schedule = () => {
    clearTimeout(timer)
    if (input.value.trim() === '') {
      void render('Preview cleared')
      return
    }
    timer = window.setTimeout(() => void render(), DEBOUNCE_MS)
  }

  const applyScheme = () => {
    const chosen = document.querySelector<HTMLInputElement>('input[name="pg-scheme"]:checked')?.value ?? 'site'
    // "Match site" leaves the surface without a scope, so it follows the page's theme. Light and
    // dark scope only this surface; the site theme (set on the root element) is never touched.
    if (chosen === 'light' || chosen === 'dark') surface.dataset.theme = chosen
    else surface.removeAttribute('data-theme')
    return chosen
  }

  input.addEventListener('input', schedule)
  look.addEventListener('change', () => {
    clearTimeout(timer)
    void render(`${look.selectedOptions[0]?.textContent ?? look.value} look`)
  })
  for (const radio of schemeRadios) {
    radio.addEventListener('change', () => {
      const chosen = applyScheme()
      announce(chosen === 'site' ? 'Preview follows the site theme' : `Preview in ${chosen} scheme`)
    })
  }

  input.readOnly = false
  look.disabled = false
  for (const radio of schemeRadios) radio.disabled = false
  applyScheme()

  // The server rendered the default sample in the default look. A restored form (a reload that
  // keeps edits) can differ from that, so render again only then.
  const edited = input.value !== input.defaultValue || !look.selectedOptions[0]?.defaultSelected
  if (edited) await render()
  input.dataset.ready = ''
}
