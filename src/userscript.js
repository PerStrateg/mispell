import { bimbofy, iqToBimbofactor } from './main.js'

const STORAGE_KEY = 'mispellUserscript.settings.v1'
const UI_ATTR = 'data-mispell-userscript-ui'
const DEFAULT_SETTINGS = {
   iq: 100,
   applyPageText: true,
   applyInputs: true,
   inputMode: 'enter',
   allowlist: '',
   blocklist: '',
}

const SKIP_TAGS = new Set([
   'script',
   'style',
   'code',
   'pre',
   'noscript',
   'svg',
   'math',
   'canvas',
   'textarea',
   'input',
   'select',
   'option',
   'button',
])
const TEXT_INPUT_TYPES = new Set([
   'email',
   'search',
   'tel',
   'text',
   'url',
])
const INPUT_MODES = new Set(['live', 'enter', 'blur'])

let settings = loadSettings()
let ui = null
let observer = null
let scanQueued = false
let textQueueTimer = 0

const originalText = new WeakMap()
const trackedTextNodes = new Set()
const selfMutatedTextNodes = new WeakSet()
const pendingTextNodes = []
const pendingTextNodeSet = new Set()
const inputTimers = new WeakMap()
const composingEditors = new WeakSet()
const selfEditingInputs = new WeakSet()

whenReady(init)

function whenReady(callback) {
   if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true })
   } else {
      callback()
   }
}

function init() {
   if (!document.documentElement) return
   createSettingsUi()
   bindInputHandlers()
   startPageObserver()
   applyRuntimeSettings({ scan: true })
}

function loadSettings() {
   let stored = {}
   try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}
   } catch (error) {
      stored = {}
   }
   return sanitizeSettings({ ...DEFAULT_SETTINGS, ...stored })
}

function saveSettings() {
   try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
   } catch (error) {
      // Private browsing and locked-down frames can reject localStorage writes.
   }
}

function sanitizeSettings(nextSettings) {
   const iq = Number(nextSettings.iq)
   const inputMode = INPUT_MODES.has(nextSettings.inputMode) ? nextSettings.inputMode : DEFAULT_SETTINGS.inputMode

   return {
      iq: clamp(Number.isFinite(iq) ? Math.round(iq) : DEFAULT_SETTINGS.iq, 40, 140),
      applyPageText: nextSettings.applyPageText !== false,
      applyInputs: nextSettings.applyInputs !== false,
      inputMode,
      allowlist: typeof nextSettings.allowlist === 'string' ? nextSettings.allowlist : '',
      blocklist: typeof nextSettings.blocklist === 'string' ? nextSettings.blocklist : '',
   }
}

function updateSettings(patch, options = {}) {
   settings = sanitizeSettings({ ...settings, ...patch })
   saveSettings()
   updateUiState()
   applyRuntimeSettings(options)
}

function clamp(value, min, max) {
   return Math.max(min, Math.min(max, value))
}

function getBimbofactor() {
   return iqToBimbofactor(settings.iq)
}

function transformText(text) {
   const bimbofactor = getBimbofactor()
   if (bimbofactor <= 0 || !text.trim()) return text

   try {
      return bimbofy(text, bimbofactor)
   } catch (error) {
      console.warn('[mispell userscript] Could not transform text:', error)
      return text
   }
}

function createSettingsUi() {
   const host = document.createElement('div')
   host.setAttribute(UI_ATTR, '')
   host.style.position = 'fixed'
   host.style.right = '16px'
   host.style.bottom = '16px'
   host.style.zIndex = '2147483647'
   host.style.pointerEvents = 'none'

   const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host
   root.innerHTML = `
      <style>
         :host {
            all: initial;
            color-scheme: light;
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
         }

         *, *::before, *::after {
            box-sizing: border-box;
         }

         .wrap {
            position: relative;
            width: min(288px, calc(100vw - 32px));
            color: #36232c;
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            pointer-events: auto;
         }

         .bubble {
            position: absolute;
            right: 0;
            bottom: 0;
            width: 42px;
            height: 42px;
            border: 1px solid rgba(188, 98, 132, 0.28);
            border-radius: 999px;
            background: #ffd7e7;
            color: #7f3452;
            box-shadow: 0 8px 24px rgba(54, 35, 44, 0.14);
            cursor: pointer;
            font: 700 12px/1 Inter, ui-sans-serif, system-ui, sans-serif;
            opacity: 0.62;
            transition: opacity 160ms ease, transform 180ms ease, box-shadow 180ms ease, background 180ms ease;
         }

         .bubble:hover,
         .bubble:focus-visible {
            opacity: 0.96;
            transform: translateY(-1px);
            box-shadow: 0 12px 26px rgba(54, 35, 44, 0.18);
            outline: none;
         }

         .panel {
            position: absolute;
            right: 0;
            bottom: 52px;
            width: 100%;
            max-height: 0;
            overflow: hidden;
            border: 1px solid rgba(188, 98, 132, 0);
            border-radius: 8px;
            background: rgba(255, 250, 252, 0.98);
            box-shadow: 0 14px 34px rgba(54, 35, 44, 0);
            opacity: 0;
            transform: translateY(8px) scale(0.98);
            transform-origin: bottom right;
            transition: max-height 220ms ease, opacity 180ms ease, transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
            pointer-events: none;
         }

         .wrap[data-open="true"] .panel {
            max-height: min(78vh, 560px);
            overflow: auto;
            border-color: rgba(188, 98, 132, 0.24);
            box-shadow: 0 18px 42px rgba(54, 35, 44, 0.2);
            opacity: 1;
            transform: translateY(0) scale(1);
            pointer-events: auto;
         }

         .content {
            display: grid;
            gap: 12px;
            padding: 12px;
         }

         .topline {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
         }

         .title {
            margin: 0;
            font-size: 13px;
            font-weight: 700;
            line-height: 1.2;
            color: #6e2e49;
         }

         .close {
            width: 28px;
            height: 28px;
            border: 0;
            border-radius: 6px;
            background: transparent;
            color: #9a5871;
            cursor: pointer;
            font: 700 18px/1 ui-sans-serif, system-ui, sans-serif;
         }

         .close:hover,
         .close:focus-visible {
            background: #ffeaf2;
            outline: none;
         }

         .field {
            display: grid;
            gap: 6px;
         }

         .label-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 10px;
            font-size: 12px;
            font-weight: 700;
            color: #5f2f43;
         }

         output {
            min-width: 34px;
            text-align: right;
            color: #8e3e5e;
            font-variant-numeric: tabular-nums;
         }

         input[type="range"] {
            width: 100%;
            accent-color: #d86a98;
         }

         details {
            border-top: 1px solid #f1d4de;
            padding-top: 8px;
         }

         summary {
            cursor: pointer;
            color: #7b4259;
            font-size: 12px;
            font-weight: 700;
         }

         .advanced {
            display: grid;
            gap: 10px;
            margin-top: 10px;
         }

         .check {
            display: flex;
            align-items: center;
            gap: 8px;
            color: #4f3540;
            font-size: 12px;
            line-height: 1.3;
         }

         select,
         textarea {
            width: 100%;
            border: 1px solid #e8c3d0;
            border-radius: 6px;
            background: #fff;
            color: #3d2932;
            font: 12px/1.35 ui-sans-serif, system-ui, sans-serif;
         }

         select {
            min-height: 30px;
            padding: 4px 8px;
         }

         textarea {
            min-height: 58px;
            resize: vertical;
            padding: 7px 8px;
         }

         .hint,
         .status {
            margin: 0;
            color: #7a6770;
            font-size: 11px;
            line-height: 1.35;
         }

         .actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
         }

         .action {
            min-height: 30px;
            border: 1px solid #e7bdcc;
            border-radius: 6px;
            background: #fff5f9;
            color: #763a54;
            cursor: pointer;
            font: 700 12px/1 ui-sans-serif, system-ui, sans-serif;
         }

         .action:hover,
         .action:focus-visible {
            background: #ffe7f0;
            outline: none;
         }
      </style>
      <div class="wrap" data-open="false">
         <section class="panel" aria-label="Mispell settings">
            <div class="content">
               <div class="topline">
                  <p class="title">Mispell</p>
                  <button class="close" type="button" aria-label="Collapse Mispell settings">x</button>
               </div>
               <label class="field">
                  <span class="label-row"><span>IQ</span><output id="mispell-iq-output">100</output></span>
                  <input id="mispell-iq" type="range" min="40" max="140" step="1" value="100" />
               </label>
               <details>
                  <summary>Advanced</summary>
                  <div class="advanced">
                     <label class="check">
                        <input id="mispell-page-text" type="checkbox" />
                        <span>Apply to page text</span>
                     </label>
                     <label class="check">
                        <input id="mispell-inputs" type="checkbox" />
                        <span>Apply to inputs</span>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Input mode</span></span>
                        <select id="mispell-input-mode">
                           <option value="enter">On Enter</option>
                           <option value="live">Live Typing</option>
                           <option value="blur">On Blur</option>
                        </select>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Allowlist</span></span>
                        <textarea id="mispell-allowlist" spellcheck="false" placeholder="example.com"></textarea>
                        <p class="hint">Empty allowlist means every hostname is allowed unless blocked.</p>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Blocklist</span></span>
                        <textarea id="mispell-blocklist" spellcheck="false" placeholder="example.com"></textarea>
                     </label>
                     <p class="status" id="mispell-site-status"></p>
                     <div class="actions">
                        <button class="action" id="mispell-pause-site" type="button">Pause site</button>
                        <button class="action" id="mispell-enable-site" type="button">Enable site</button>
                     </div>
                  </div>
               </details>
            </div>
         </section>
         <button class="bubble" type="button" aria-label="Open Mispell settings">IQ</button>
      </div>
   `

   document.documentElement.appendChild(host)
   ui = {
      host,
      root,
      wrap: root.querySelector('.wrap'),
      bubble: root.querySelector('.bubble'),
      close: root.querySelector('.close'),
      iq: root.querySelector('#mispell-iq'),
      iqOutput: root.querySelector('#mispell-iq-output'),
      pageText: root.querySelector('#mispell-page-text'),
      inputs: root.querySelector('#mispell-inputs'),
      inputMode: root.querySelector('#mispell-input-mode'),
      allowlist: root.querySelector('#mispell-allowlist'),
      blocklist: root.querySelector('#mispell-blocklist'),
      status: root.querySelector('#mispell-site-status'),
      pauseSite: root.querySelector('#mispell-pause-site'),
      enableSite: root.querySelector('#mispell-enable-site'),
   }

   ui.bubble.addEventListener('click', () => setPanelOpen(ui.wrap.dataset.open !== 'true'))
   ui.close.addEventListener('click', () => setPanelOpen(false))
   ui.iq.addEventListener('input', () => updateSettings({ iq: ui.iq.value }, { scan: true }))
   ui.pageText.addEventListener('change', () => updateSettings({ applyPageText: ui.pageText.checked }, { scan: true }))
   ui.inputs.addEventListener('change', () => updateSettings({ applyInputs: ui.inputs.checked }))
   ui.inputMode.addEventListener('change', () => updateSettings({ inputMode: ui.inputMode.value }))
   ui.allowlist.addEventListener('input', () => updateSettings({ allowlist: ui.allowlist.value }, { scan: true }))
   ui.blocklist.addEventListener('input', () => updateSettings({ blocklist: ui.blocklist.value }, { scan: true }))
   ui.pauseSite.addEventListener('click', pauseCurrentSite)
   ui.enableSite.addEventListener('click', enableCurrentSite)
   updateUiState()
}

function setPanelOpen(open) {
   if (!ui) return
   ui.wrap.dataset.open = open ? 'true' : 'false'
}

function updateUiState() {
   if (!ui) return

   ui.iq.value = String(settings.iq)
   ui.iqOutput.value = String(settings.iq)
   ui.pageText.checked = settings.applyPageText
   ui.inputs.checked = settings.applyInputs
   ui.inputMode.value = settings.inputMode
   if (ui.allowlist.value !== settings.allowlist) ui.allowlist.value = settings.allowlist
   if (ui.blocklist.value !== settings.blocklist) ui.blocklist.value = settings.blocklist

   const hostname = getHostname()
   ui.status.textContent = hostname
      ? `${hostname}: ${isSiteEnabled() ? 'enabled' : 'paused by filter'}`
      : 'This page has no hostname.'
}

function pauseCurrentSite() {
   const hostname = getHostname()
   if (!hostname) return
   updateSettings({ blocklist: addHost(settings.blocklist, hostname) }, { scan: true })
}

function enableCurrentSite() {
   const hostname = getHostname()
   if (!hostname) return

   let allowlist = settings.allowlist
   if (parseHostList(allowlist).length > 0 && !matchesHostList(allowlist, hostname)) {
      allowlist = addHost(allowlist, hostname)
   }

   updateSettings({
      allowlist,
      blocklist: removeHost(settings.blocklist, hostname),
   }, { scan: true })
}

function applyRuntimeSettings(options = {}) {
   if (!settings.applyInputs) clearInputTimers()

   if (!shouldApplyPageText()) {
      clearTextQueue()
      restorePageText()
      return
   }

   if (options.scan) queuePageScan()
}

function startPageObserver() {
   const root = document.documentElement || document.body
   if (!root || observer) return

   observer = new MutationObserver(handleMutations)
   observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
   })
}

function handleMutations(mutations) {
   let shouldScan = false

   for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
         const textNode = mutation.target
         if (selfMutatedTextNodes.has(textNode)) {
            selfMutatedTextNodes.delete(textNode)
            continue
         }
         if (originalText.has(textNode)) {
            originalText.set(textNode, textNode.nodeValue || '')
         }
         if (shouldApplyPageText()) queueTextNode(textNode)
         continue
      }

      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
         shouldScan = true
      }
   }

   if (shouldScan && shouldApplyPageText()) {
      for (const mutation of mutations) {
         for (const addedNode of mutation.addedNodes) {
            scanRoot(addedNode)
         }
      }
   }
}

function shouldApplyPageText() {
   return settings.applyPageText && isSiteEnabled() && Boolean(document.body)
}

function queuePageScan() {
   if (!shouldApplyPageText() || scanQueued) return
   scanQueued = true
   setTimeout(() => {
      scanQueued = false
      if (shouldApplyPageText()) scanRoot(document.body)
   }, 40)
}

function scanRoot(root) {
   if (!root || !shouldApplyPageText()) return

   if (root.nodeType === Node.TEXT_NODE) {
      queueTextNode(root)
      return
   }

   if (root.nodeType !== Node.ELEMENT_NODE || shouldSkipElement(root)) return

   const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
   let textNode = walker.nextNode()
   while (textNode) {
      queueTextNode(textNode)
      textNode = walker.nextNode()
   }
}

function queueTextNode(textNode) {
   if (!textNode || pendingTextNodeSet.has(textNode)) return
   pendingTextNodeSet.add(textNode)
   pendingTextNodes.push(textNode)
   scheduleTextQueue()
}

function scheduleTextQueue() {
   if (textQueueTimer) return

   if (typeof window.requestIdleCallback === 'function') {
      textQueueTimer = window.requestIdleCallback(drainTextQueue, { timeout: 700 })
   } else {
      textQueueTimer = setTimeout(() => drainTextQueue({ timeRemaining: () => 8 }), 32)
   }
}

function drainTextQueue(deadline) {
   textQueueTimer = 0

   if (!shouldApplyPageText()) {
      clearTextQueue()
      return
   }

   const startedAt = Date.now()
   while (pendingTextNodes.length > 0) {
      const textNode = pendingTextNodes.shift()
      pendingTextNodeSet.delete(textNode)
      transformTextNode(textNode)

      const outOfIdleTime = typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() <= 2
      if (outOfIdleTime || Date.now() - startedAt > 20) break
   }

   pruneTrackedTextNodes()
   if (pendingTextNodes.length > 0) scheduleTextQueue()
}

function clearTextQueue() {
   pendingTextNodes.length = 0
   pendingTextNodeSet.clear()
   if (textQueueTimer) {
      if (typeof window.cancelIdleCallback === 'function') {
         window.cancelIdleCallback(textQueueTimer)
      } else {
         clearTimeout(textQueueTimer)
      }
      textQueueTimer = 0
   }
}

function transformTextNode(textNode) {
   if (!textNode || textNode.nodeType !== Node.TEXT_NODE || !textNode.isConnected) return
   if (!shouldApplyPageText()) return

   const parent = textNode.parentElement
   if (!parent || shouldSkipElement(parent) || !isVisibleTextNode(textNode)) return

   const currentText = textNode.nodeValue || ''
   if (!currentText.trim() && !originalText.has(textNode)) return
   if (!originalText.has(textNode)) originalText.set(textNode, currentText)

   const sourceText = originalText.get(textNode)
   const nextText = transformText(sourceText)
   trackedTextNodes.add(textNode)

   if (textNode.nodeValue !== nextText) {
      selfMutatedTextNodes.add(textNode)
      textNode.nodeValue = nextText
   }
}

function restorePageText() {
   for (const textNode of Array.from(trackedTextNodes)) {
      if (!textNode.isConnected) {
         trackedTextNodes.delete(textNode)
         continue
      }

      const sourceText = originalText.get(textNode)
      if (typeof sourceText === 'string' && textNode.nodeValue !== sourceText) {
         selfMutatedTextNodes.add(textNode)
         textNode.nodeValue = sourceText
      }
   }
}

function pruneTrackedTextNodes() {
   for (const textNode of Array.from(trackedTextNodes)) {
      if (!textNode.isConnected) trackedTextNodes.delete(textNode)
   }
}

function shouldSkipElement(element) {
   for (let current = element; current && current.nodeType === Node.ELEMENT_NODE; current = current.parentElement) {
      if (current.hasAttribute(UI_ATTR) || current.closest(`[${UI_ATTR}]`)) return true
      if (current.isContentEditable) return true
      if (current.hidden || current.getAttribute('aria-hidden') === 'true') return true
      if (SKIP_TAGS.has(current.localName)) return true
   }
   return false
}

function isVisibleTextNode(textNode) {
   if (!textNode.nodeValue || !textNode.nodeValue.trim()) return false

   const parent = textNode.parentElement
   if (!parent || !document.body || !document.body.contains(parent)) return false

   for (let current = parent; current && current.nodeType === Node.ELEMENT_NODE; current = current.parentElement) {
      const style = window.getComputedStyle(current)
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.opacity === '0') {
         return false
      }
   }

   const range = document.createRange()
   let visible = false
   try {
      range.selectNodeContents(textNode)
      visible = range.getClientRects().length > 0
   } catch (error) {
      visible = false
   } finally {
      range.detach()
   }
   return visible
}

function bindInputHandlers() {
   document.addEventListener('compositionstart', (event) => {
      const editor = getEditableTarget(event.target)
      if (editor) composingEditors.add(editor)
   }, true)

   document.addEventListener('compositionend', (event) => {
      const editor = getEditableTarget(event.target)
      if (!editor) return
      composingEditors.delete(editor)
      if (settings.inputMode === 'live') scheduleInputTransform(editor)
   }, true)

   document.addEventListener('input', (event) => {
      const editor = getEditableTarget(event.target)
      if (!editor || selfEditingInputs.has(editor) || settings.inputMode !== 'live') return
      scheduleInputTransform(editor)
   }, true)

   document.addEventListener('keydown', (event) => {
      if (settings.inputMode !== 'enter' || event.key !== 'Enter' || event.shiftKey || event.isComposing) return
      const editor = getEditableTarget(event.target)
      if (editor) transformEditable(editor)
   }, true)

   document.addEventListener('blur', (event) => {
      if (settings.inputMode !== 'blur') return
      const editor = getEditableTarget(event.target)
      if (editor) transformEditable(editor)
   }, true)
}

function clearInputTimers() {
   // WeakMap timers cannot be enumerated, so pending callbacks check settings again before work.
}

function scheduleInputTransform(editor) {
   if (!shouldApplyInputs() || composingEditors.has(editor)) return

   const previousTimer = inputTimers.get(editor)
   if (previousTimer) clearTimeout(previousTimer)

   inputTimers.set(editor, setTimeout(() => {
      inputTimers.delete(editor)
      transformEditable(editor)
   }, 360))
}

function shouldApplyInputs() {
   return settings.applyInputs && isSiteEnabled()
}

function transformEditable(editor) {
   if (!editor || !shouldApplyInputs() || composingEditors.has(editor) || selfEditingInputs.has(editor)) return

   if (isInputLike(editor)) {
      transformInputElement(editor)
   } else {
      transformContentEditable(editor)
   }
}

function transformInputElement(input) {
   const sourceText = input.value || ''
   const nextText = transformText(sourceText)
   if (nextText === sourceText) return

   const oldLength = sourceText.length
   const selectionStart = input.selectionStart
   const selectionEnd = input.selectionEnd
   const selectionDirection = input.selectionDirection || 'none'

   markSelfEditing(input, () => {
      setNativeValue(input, nextText)
      restoreInputSelection(input, selectionStart, selectionEnd, selectionDirection, oldLength, nextText.length)
      dispatchEditableInput(input)
   })
}

function transformContentEditable(editor) {
   const sourceText = editor.textContent || ''
   const nextText = transformText(sourceText)
   if (nextText === sourceText) return

   const savedSelection = saveSelection(editor)
   markSelfEditing(editor, () => {
      replaceContentEditableText(editor, nextText)
      restoreContentEditableSelection(editor, savedSelection, sourceText.length, nextText.length)
      dispatchEditableInput(editor)
   })
}

function markSelfEditing(editor, callback) {
   selfEditingInputs.add(editor)
   try {
      callback()
   } finally {
      setTimeout(() => selfEditingInputs.delete(editor), 0)
   }
}

function setNativeValue(input, value) {
   const prototype = Object.getPrototypeOf(input)
   const descriptor = prototype ? Object.getOwnPropertyDescriptor(prototype, 'value') : null
   if (descriptor && typeof descriptor.set === 'function') {
      descriptor.set.call(input, value)
   } else {
      input.value = value
   }
}

function restoreInputSelection(input, start, end, direction, oldLength, newLength) {
   if (typeof start !== 'number' || typeof end !== 'number' || typeof input.setSelectionRange !== 'function') return

   const nextStart = adjustOffset(start, oldLength, newLength)
   const nextEnd = adjustOffset(end, oldLength, newLength)
   try {
      input.setSelectionRange(nextStart, nextEnd, direction)
   } catch (error) {
      // Some input types expose selectionStart but still reject setSelectionRange.
   }
}

function replaceContentEditableText(editor, text) {
   const selection = window.getSelection()
   const range = document.createRange()
   let inserted = false

   try {
      range.selectNodeContents(editor)
      selection.removeAllRanges()
      selection.addRange(range)
      inserted = Boolean(document.execCommand && document.execCommand('insertText', false, text))
   } catch (error) {
      inserted = false
   }

   if (!inserted) {
      editor.textContent = text
   }
}

function saveSelection(root) {
   const selection = window.getSelection()
   if (!selection || selection.rangeCount === 0 || !root.contains(selection.anchorNode)) return null

   return {
      start: getSelectionOffset(root, selection.anchorNode, selection.anchorOffset),
      end: getSelectionOffset(root, selection.focusNode, selection.focusOffset),
   }
}

function getSelectionOffset(root, node, offset) {
   const range = document.createRange()
   try {
      range.selectNodeContents(root)
      range.setEnd(node, offset)
      return range.toString().length
   } catch (error) {
      return 0
   } finally {
      range.detach()
   }
}

function restoreContentEditableSelection(root, savedSelection, oldLength, newLength) {
   if (!savedSelection) return

   const start = adjustOffset(savedSelection.start, oldLength, newLength)
   const end = adjustOffset(savedSelection.end, oldLength, newLength)
   const startPosition = findTextPosition(root, start)
   const endPosition = findTextPosition(root, end)
   if (!startPosition || !endPosition) return

   const range = document.createRange()
   const selection = window.getSelection()
   try {
      range.setStart(startPosition.node, startPosition.offset)
      range.setEnd(endPosition.node, endPosition.offset)
      selection.removeAllRanges()
      selection.addRange(range)
   } catch (error) {
      // Selection restoration is best-effort for complex editors.
   }
}

function findTextPosition(root, offset) {
   const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
   let textNode = walker.nextNode()
   let remaining = offset
   let lastTextNode = null

   while (textNode) {
      const length = textNode.nodeValue.length
      if (remaining <= length) return { node: textNode, offset: remaining }
      remaining -= length
      lastTextNode = textNode
      textNode = walker.nextNode()
   }

   if (lastTextNode) return { node: lastTextNode, offset: lastTextNode.nodeValue.length }
   return { node: root, offset: root.childNodes.length }
}

function adjustOffset(offset, oldLength, newLength) {
   if (offset >= oldLength) return newLength
   return clamp(offset, 0, newLength)
}

function dispatchEditableInput(editor) {
   let event
   if (typeof InputEvent === 'function') {
      event = new InputEvent('input', {
         bubbles: true,
         inputType: 'insertReplacementText',
         data: null,
      })
   } else {
      event = new Event('input', { bubbles: true })
   }
   editor.dispatchEvent(event)
}

function getEditableTarget(target) {
   const element = targetToElement(target)
   if (!element) return null

   if (isInputLike(element)) return element

   const editable = element.closest('[contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"][contenteditable]')
   if (editable && editable.isContentEditable) return editable

   return null
}

function targetToElement(target) {
   if (!target) return null
   if (target.nodeType === Node.ELEMENT_NODE) return target
   if (target.nodeType === Node.TEXT_NODE) return target.parentElement
   return null
}

function isInputLike(element) {
   if (!element || element.nodeType !== Node.ELEMENT_NODE) return false
   const tagName = element.localName
   if (tagName === 'textarea') return true
   if (tagName !== 'input') return false

   const type = (element.getAttribute('type') || 'text').toLowerCase()
   return TEXT_INPUT_TYPES.has(type)
}

function isSiteEnabled() {
   const hostname = getHostname()
   if (!hostname) return true

   const allowlist = parseHostList(settings.allowlist)
   if (allowlist.length > 0 && !matchesHostList(allowlist, hostname)) return false
   if (matchesHostList(settings.blocklist, hostname)) return false
   return true
}

function getHostname() {
   return (window.location.hostname || '').toLowerCase()
}

function parseHostList(value) {
   return String(value || '')
      .split(/[\s,]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
}

function matchesHostList(value, hostname) {
   const list = Array.isArray(value) ? value : parseHostList(value)
   return list.some((pattern) => matchesHostPattern(hostname, pattern))
}

function matchesHostPattern(hostname, pattern) {
   if (!pattern) return false
   if (pattern === '*') return true

   if (pattern.startsWith('*.')) {
      const base = pattern.slice(2)
      return hostname === base || hostname.endsWith(`.${base}`)
   }

   if (pattern.startsWith('.')) {
      const base = pattern.slice(1)
      return hostname === base || hostname.endsWith(`.${base}`)
   }

   if (pattern.includes('*')) {
      const escaped = pattern
         .split('*')
         .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, '\\$&'))
         .join('.*')
      return new RegExp(`^${escaped}$`, 'i').test(hostname)
   }

   return hostname === pattern || hostname.endsWith(`.${pattern}`)
}

function addHost(value, hostname) {
   const list = parseHostList(value)
   if (!matchesHostList(list, hostname)) list.push(hostname)
   return list.join('\n')
}

function removeHost(value, hostname) {
   return parseHostList(value)
      .filter((pattern) => !matchesHostPattern(hostname, pattern))
      .join('\n')
}
