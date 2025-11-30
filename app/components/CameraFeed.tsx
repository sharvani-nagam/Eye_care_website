'use client'
import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type Mode = '3m' | '1m'
type Props = { mode?: Mode, onStatus?: (s: string) => void }

const SNELLEN_LINES = [
  { letters: ['E'], fontSize: 130, acuity: '6/60' },
  { letters: ['F','P'], fontSize: 80, acuity: '6/36' },
  { letters: ['T','O','Z'], fontSize: 60, acuity: '6/24' },
  { letters: ['L','P','E','D'], fontSize: 44, acuity: '6/18' },
  { letters: ['C','F','D','E'], fontSize: 36, acuity: '6/12' },
  { letters: ['F','E','L','O','P'], fontSize: 28, acuity: '6/9' },
  { letters: ['D','E','F','P','O','T'], fontSize: 22, acuity: '6/6' },
  { letters: ['A','B','C','D','E','F','G'], fontSize: 18, acuity: '6/4.8' }
]

export default function CameraFeed({ mode = '3m', onStatus }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const previewRef = useRef<HTMLCanvasElement | null>(null)
  const [status, setStatus] = useState('init')
  const router = useRouter()

  useEffect(() => {
    onStatus && onStatus(status)
  }, [status, onStatus])

  useEffect(() => {
    let cancelled = false
    let mpHolistic: any = null
    let camera: any = null
    let selectionCallback: ((sel: string) => void) | null = null

    async function initCameraAndModels() {
      try {
        setStatus('requesting_camera')
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
        if (!videoRef.current) return
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setStatus('camera_started')

        // dynamic import MediaPipe packages (Holistic + Camera utils) from CDN
        const { Holistic } = await import('@mediapipe/holistic')
        const { Camera } = await import('@mediapipe/camera_utils')

        mpHolistic = new Holistic({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
        })
        mpHolistic.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        })

        mpHolistic.onResults((results: any) => {
          if (cancelled) return
          drawResults(results)
          processDetections(results)
        })

        camera = new Camera(videoRef.current, {
          onFrame: async () => { await mpHolistic.send({ image: videoRef.current }) },
          width: 640,
          height: 480
        })
        camera.start()
        setStatus('models_loaded')
      } catch (err) {
        console.error(err)
        setStatus('camera_error')
      }
    }

    // draw preview and landmarks (lightweight)
    function drawResults(results: any) {
      const canvas = overlayRef.current
      const preview = previewRef.current
      if (!canvas || !videoRef.current || !preview) return
      const ctx = canvas.getContext('2d')!
      canvas.width = videoRef.current.videoWidth
      canvas.height = videoRef.current.videoHeight

      // preview small
      const pctx = preview.getContext('2d')!
      preview.width = 320; preview.height = 240
      pctx.drawImage(videoRef.current, 0, 0, preview.width, preview.height)

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)

      // draw index finger tip
      const hand = (results.rightHandLandmarks && results.rightHandLandmarks.length) ? results.rightHandLandmarks : (results.leftHandLandmarks && results.leftHandLandmarks.length ? results.leftHandLandmarks : null)
      if (hand) {
        const tip = hand[8]
        const x = tip.x * canvas.width
        const y = tip.y * canvas.height
        ctx.fillStyle = 'rgba(59,130,246,0.9)'
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill()
      }

      // optionally draw face mesh points (sparse)
      if (results.faceLandmarks && results.faceLandmarks.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.15)'
        for (let i = 0; i < results.faceLandmarks.length; i += 4) {
          const p = results.faceLandmarks[i]
          ctx.fillRect(p.x * canvas.width - 1, p.y * canvas.height - 1, 2, 2)
        }
      }
    }

    // helpers: head nod detector using nose y variance
    function createHeadNodDetector() {
      const history: {y:number, t:number}[] = []
      return {
        update(noseY: number) {
          const now = Date.now()
          history.push({ y: noseY, t: now })
          while (history.length > 0 && (now - history[0].t) > 1500) history.shift()
          if (history.length < 6) return { nod: false }
          const ys = history.map(h => h.y)
          const amp = Math.max(...ys) - Math.min(...ys)
          if (amp > 0.03) return { nod: true } // heuristic
          return { nod: false }
        }
      }
    }
    const headNod = createHeadNodDetector()

    // process detections: distance and gestures
    let calibrationCount = 0
    let currentLineIndex = 0
    const responses: any[] = []

    function processDetections(results: any) {
      // face distance approx using eye outer landmarks (33 and 263)
      if (results.faceLandmarks && results.faceLandmarks.length) {
        const left = results.faceLandmarks[33]
        const right = results.faceLandmarks[263]
        const px = Math.hypot((left.x - right.x), (left.y - right.y)) // normalized
        // approximate distance: smaller px = further; invert
        const approx = 0.063 / (px || 0.0001) // very rough meter estimate
        // notify status
        onStatus && onStatus(`distance: ${approx.toFixed(2)}m`)
        // calibration for 3m mode
        if (mode === '3m') {
          const target = 3.0
          if (Math.abs(approx - target) <= 0.3) {
            calibrationCount++
          } else {
            calibrationCount = 0
          }
        }
        // head nod check during practice
        const nose = results.faceLandmarks[1] || results.faceLandmarks[4]
        if (nose) {
          const nod = headNod.update(nose.y)
          if (nod.nod && mode === '3m' && calibrationCount >= 20) {
            // nod detected -> start test if not started
            if (currentLineIndex === 0 && !started) {
              started = true
              startSnellen3m()
            }
          }
        }
      }

      // hand hover selection
      if (mode === '3m' && started) {
        const hand = results.rightHandLandmarks && results.rightHandLandmarks.length ? results.rightHandLandmarks : (results.leftHandLandmarks && results.leftHandLandmarks.length ? results.leftHandLandmarks : null)
        if (hand && expectingSelection) {
          const tip = hand[8]
          const canvas = overlayRef.current!
          const rects = optionRects()
          const fx = tip.x * canvas.width
          const fy = tip.y * canvas.height
          rects.forEach(r => {
            const inside = fx >= r.x && fx <= r.x + r.w && fy >= r.y && fy <= r.y + r.h
            if (inside) {
              // hover logic: simple timestamp
              if (!r._hoverStart) r._hoverStart = Date.now()
              const elapsed = Date.now() - r._hoverStart
              if (elapsed >= 700) {
                // select
                onOptionSelected(r.letter)
              }
            } else {
              r._hoverStart = 0
            }
          })
        }
      }
    }

    // UI selection / options handling
    let started = false
    let expectingSelection = false
    let currentLetter = ''
    let optionBoundingRects: any[] = []
    function optionRects() {
      if (optionBoundingRects.length === 0) {
        const els = document.querySelectorAll('.snellen-option')
        const arr: any[] = []
        els.forEach((el) => {
          const r = (el as HTMLElement).getBoundingClientRect()
          arr.push({ x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height, letter: (el as HTMLElement).dataset.letter })
        })
        optionBoundingRects = arr
      }
      return optionBoundingRects
    }
    function clearOptionRects() { optionBoundingRects = [] }

    function onOptionSelected(letter: string) {
      expectingSelection = false
      // mark answer
      responses.push({ shown: currentLetter, selected: letter, correct: letter === currentLetter })
      // visual feedback
      const button = document.querySelector(`.snellen-option[data-letter="${letter}"]`) as HTMLElement
      if (button) {
        button.classList.add(letter === currentLetter ? 'border-green-500' : 'border-red-400')
      }
      // proceed to next line after small delay
      setTimeout(() => {
        nextLineOrFinish()
      }, 900)
    }

    function nextLineOrFinish() {
      currentLineIndex++
      clearOptionRects()
      if (currentLineIndex >= SNELLEN_LINES.length) {
        finishTest('3m')
      } else {
        showLine(currentLineIndex)
      }
    }

    function finishTest(modeStr: string) {
      // compute visual acuity approx: deepest correct
      let deepest = -1
      responses.forEach(r => { if (r.correct) deepest = Math.max(deepest, SNELLEN_LINES.findIndex(l => l.letters.includes(r.shown))) })
      const acuity = deepest >= 0 ? SNELLEN_LINES[Math.min(deepest, SNELLEN_LINES.length-1)].acuity : 'Below measurable'
      const summary = { mode: modeStr, acuity, responses }
      localStorage.setItem('snellen_result', JSON.stringify(summary))
      router.push('/result')
    }

    // 3m test flow (simplified): show practice -> require nod -> present lines
    function startSnellen3m() {
      // show practice letter then show first real line
      showLine(0)
    }

    // show a line: update DOM elements used by Snellen UI
    function showLine(lineIndex: number) {
      currentLetter = pickRandom(SNELLEN_LINES[lineIndex].letters)
      const main = document.getElementById('main-letter')
      if (main) {
        main.textContent = currentLetter
        main.style.fontSize = `${SNELLEN_LINES[lineIndex].fontSize}px`
      }
      // assign options randomized
      const opts = generateOptions(currentLetter, SNELLEN_LINES[lineIndex].letters)
      const btns = document.querySelectorAll('.snellen-option')
      btns.forEach((b, i) => {
        const el = b as HTMLElement
        el.dataset.letter = opts[i]
        el.innerText = opts[i]
        el.classList.remove('border-green-500', 'border-red-400')
      })
      // allow selection
      expectingSelection = true
      // compute optionRects
      clearOptionRects()
      optionRects()
    }

    // voice mode (1m)
    let recognition: any = null
    if (typeof window !== 'undefined') {
      const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      if (SR && mode === '1m') {
        recognition = new SR()
        recognition.lang = 'en-US'
        recognition.interimResults = false
        recognition.maxAlternatives = 3
      }
    }

    // helper: when user presses option button (fallback click)
    function attachOptionClicks() {
      document.addEventListener('click', (ev) => {
        const t = ev.target as HTMLElement
        if (t && t.classList.contains('snellen-option')) {
          const letter = t.dataset.letter || ''
          if (expectingSelection) onOptionSelected(letter)
        }
        // voice trigger buttons
      })
    }
    attachOptionClicks()

    // generate options utility
    function generateOptions(correct: string, pool: string[]) {
      const s = new Set([correct])
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
      while (s.size < 4) {
        s.add(pickRandom(pool.concat(alphabet)))
      }
      return shuffle(Array.from(s)).slice(0,4)
    }

    function pickRandom<T>(arr: T[]) { return arr[Math.floor(Math.random()*arr.length)] }
    function shuffle<T>(arr: T[]) { for (let i = arr.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return arr }

    // UI button hooks (practice start / voice)
    function wireUI() {
      const startBtn = document.getElementById('start-practice')
      if (startBtn) startBtn.addEventListener('click', () => {
        // for 3m we need calibration/distance check; here simplified
        started = true
        startSnellen3m()
      })

      const voiceBtn = document.getElementById('voice-read')
      if (voiceBtn && recognition) {
        voiceBtn.addEventListener('click', () => {
          recognition.start()
          recognition.onresult = (ev: any) => {
            const text = ev.results[0][0].transcript.trim().toUpperCase()
            // compare with main-letter
            const shown = (document.getElementById('main-letter')?.textContent || '').trim().toUpperCase()
            const ok = compareSpokenToLetter(text, shown)
            if (ok) {
              // correct -> next
              // store and proceed
              // simplified: push correct then next
              // ... real app should track responses
              // this example moves to next or finish
              const nxtBtn = document.getElementById('next-line')
              nxtBtn?.dispatchEvent(new Event('click'))
            } else {
              // finish with result
              finishTest('1m')
            }
          }
        })
      }
    }
    function compareSpokenToLetter(spoken: string, shown: string) {
      if (!spoken || !shown) return false
      if (spoken.length === 1) return spoken === shown
      const map: any = { 'SEE':'C','CEE':'C','BEE':'B','BE':'B','DEE':'D','EE':'E','AY':'A' }
      if (map[spoken]) return map[spoken] === shown
      return spoken[0] === shown[0]
    }

    // expose small helper for fallback selection (keyboard/click fallback)
    (window as any).__snellen_next_line = () => { nextLineOrFinish() }

    // start everything
    initCameraAndModels()
    wireUI()

    return () => {
      cancelled = true
      try { camera && camera.stop() } catch (e) {}
      // stop stream tracks
      if (videoRef.current && videoRef.current.srcObject) {
        const s = videoRef.current.srcObject as MediaStream
        s.getTracks().forEach(t => t.stop())
      }
    }
  }, [mode, router, onStatus])

  // minimal UI show
  return (
    <div>
      <div className="relative">
        <video id="input_video" ref={videoRef} className="hidden" playsInline />
        <canvas id="overlay" ref={overlayRef} className="w-full h-auto rounded-md" />
        <div className="absolute right-2 bottom-2 bg-white/60 p-2 rounded-md text-xs">Mode: {mode}</div>
      </div>

      <div className="mt-4 p-4">
        <div className="text-center">
          <div id="main-letter" className="font-extrabold text-center" style={{ fontSize: 80 }}>E</div>

          <div className="mt-4 grid grid-cols-2 gap-3 max-w-md mx-auto">
            {['A','B','C','D'].map((opt) => (
              <button key={opt} data-letter={opt} className="snellen-option py-3 border rounded-md">{opt}</button>
            ))}
          </div>

          <div className="mt-4 flex gap-3 justify-center">
            <button id="start-practice" className="px-4 py-2 rounded bg-clinic-green text-white">Start / Calibrate</button>
            <button id="voice-read" className="px-4 py-2 rounded border border-gray-300">Voice Read</button>
            <button id="next-line" onClick={() => (window as any).__snellen_next_line()} className="px-4 py-2 rounded border">Next (dev)</button>
          </div>
        </div>
      </div>

      <div className="mt-6 text-sm text-gray-600">
        <p>Hints: If camera fails, click options to select. Use the small preview at bottom-right.</p>
      </div>

      <canvas id="preview" ref={previewRef} style={{ display: 'none' }} />
    </div>
  )
}
