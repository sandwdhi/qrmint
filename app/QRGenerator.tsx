'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import styles from './QRGenerator.module.css'

// ─── Types ───────────────────────────────────────────────────────────────────

type QRType = 'url' | 'text' | 'vcard' | 'email' | 'sms' | 'phone' | 'wifi' | 'whatsapp'
type DotStyle = 'square' | 'rounded' | 'dots' | 'thin' | 'circle'

interface VCardFields {
  first: string; last: string; org: string; title: string
  phone: string; email: string; website: string
}
interface EmailFields { to: string; subject: string; body: string }
interface SMSFields { phone: string; body: string }
interface WifiFields { ssid: string; password: string; encryption: 'WPA' | 'WEP' | 'nopass' }
interface WhatsAppFields { phone: string; message: string }

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPES: { id: QRType; label: string; emoji: string }[] = [
  { id: 'url',       label: 'URL',       emoji: '🔗' },
  { id: 'text',      label: 'Text',      emoji: '✏️' },
  { id: 'vcard',     label: 'vCard',     emoji: '👤' },
  { id: 'email',     label: 'Email',     emoji: '✉️' },
  { id: 'sms',       label: 'SMS',       emoji: '💬' },
  { id: 'phone',     label: 'Phone',     emoji: '📞' },
  { id: 'wifi',      label: 'WiFi',      emoji: '📶' },
  { id: 'whatsapp',  label: 'WhatsApp',  emoji: '📱' },
]

const STYLES: { id: DotStyle; label: string }[] = [
  { id: 'square',  label: 'Classic' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'dots',    label: 'Dots'    },
  { id: 'thin',    label: 'Thin'    },
  { id: 'circle',  label: 'Circle'  },
]

const SIZES = [200, 512, 1024, 2048]

// ─── QR matrix helpers ────────────────────────────────────────────────────────

function drawQROnCanvas(
  canvas: HTMLCanvasElement,
  matrix: boolean[][],
  size: number,
  fg: string,
  bg: string,
  dotStyle: DotStyle
) {
  const ctx = canvas.getContext('2d')!
  canvas.width = size
  canvas.height = size
  const n = matrix.length
  const margin = Math.floor(size * 0.04)
  const avail = size - 2 * margin
  const cell = avail / n

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = fg

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c]) continue
      const x = margin + c * cell
      const y = margin + r * cell
      const w = cell
      const h = cell

      if (dotStyle === 'dots' || dotStyle === 'circle') {
        ctx.beginPath()
        ctx.arc(x + w / 2, y + h / 2, (w / 2) * 0.85, 0, Math.PI * 2)
        ctx.fill()
      } else if (dotStyle === 'rounded') {
        drawRoundRect(ctx, x + 0.3, y + 0.3, w - 0.6, h - 0.6, w * 0.25)
      } else if (dotStyle === 'thin') {
        const p = w * 0.12
        drawRoundRect(ctx, x + p, y + p, w - 2 * p, h - 2 * p, w * 0.1)
      } else {
        ctx.fillRect(x, y, w + 0.3, h + 0.3)
      }
    }
  }
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  ctx.fill()
}

function matrixToSVGPaths(
  matrix: boolean[][],
  size: number,
  fg: string,
  dotStyle: DotStyle
): string {
  const n = matrix.length
  const margin = Math.floor(size * 0.04)
  const avail = size - 2 * margin
  const cell = avail / n
  let paths = ''

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c]) continue
      const x = margin + c * cell
      const y = margin + r * cell
      const w = cell

      if (dotStyle === 'dots' || dotStyle === 'circle') {
        const cx = (x + w / 2).toFixed(2)
        const cy = (y + w / 2).toFixed(2)
        const rad = ((w / 2) * 0.85).toFixed(2)
        paths += `<circle cx="${cx}" cy="${cy}" r="${rad}"/>`
      } else if (dotStyle === 'rounded') {
        const rx = (w * 0.25).toFixed(2)
        paths += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${rx}"/>`
      } else {
        paths += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(w + 0.3).toFixed(2)}" height="${(w + 0.3).toFixed(2)}"/>`
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="white"/><g fill="${fg}">${paths}</g></svg>`
}

// ─── Style preview canvas ────────────────────────────────────────────────────

const PREVIEW_PATTERN = [
  [1,1,1,1,1,1,1],
  [1,0,0,0,0,0,1],
  [1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1],
]

function StylePreview({ styleId, active, onClick }: {
  styleId: DotStyle; active: boolean; onClick: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const s = 56
    canvas.width = s; canvas.height = s
    const m = 3; const cell = (s - 2 * m) / 7
    ctx.clearRect(0, 0, s, s)
    ctx.fillStyle = active ? '#2563eb' : '#1a1a1a'

    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (!PREVIEW_PATTERN[r][c]) continue
        const x = m + c * cell; const y = m + r * cell

        if (styleId === 'dots' || styleId === 'circle') {
          ctx.beginPath()
          ctx.arc(x + cell / 2, y + cell / 2, cell / 2 - 0.5, 0, Math.PI * 2)
          ctx.fill()
        } else if (styleId === 'rounded') {
          drawRoundRect(ctx, x + 0.5, y + 0.5, cell - 1, cell - 1, 2)
        } else if (styleId === 'thin') {
          const p = 1
          drawRoundRect(ctx, x + p, y + p, cell - 2 * p, cell - 2 * p, 1)
        } else {
          ctx.fillRect(x, y, cell - 0.5, cell - 0.5)
        }
      }
    }
  }, [styleId, active])

  return (
    <div className={`${styles.styleOpt} ${active ? styles.styleOptActive : ''}`} onClick={onClick}>
      <canvas ref={canvasRef} width={56} height={56} className={styles.styleCanvas} />
      <span>{STYLES.find(s => s.id === styleId)?.label}</span>
    </div>
  )
}

// ─── Content builder ─────────────────────────────────────────────────────────

function buildContent(type: QRType, fields: Record<string, string>): string | null {
  switch (type) {
    case 'url': return fields.url || null
    case 'text': return fields.text || null
    case 'vcard': {
      const { first, last, org, title, phone, email, website } = fields
      if (!first && !last && !email && !phone) return null
      return `BEGIN:VCARD\nVERSION:3.0\nN:${last};${first}\nFN:${first} ${last}\nORG:${org}\nTITLE:${title}\nTEL:${phone}\nEMAIL:${email}\nURL:${website}\nEND:VCARD`
    }
    case 'email': {
      if (!fields.to) return null
      const params = new URLSearchParams()
      if (fields.subject) params.set('subject', fields.subject)
      if (fields.body) params.set('body', fields.body)
      const qs = params.toString()
      return `mailto:${fields.to}${qs ? '?' + qs : ''}`
    }
    case 'sms': {
      if (!fields.phone) return null
      return `smsto:${fields.phone}:${fields.body || ''}`
    }
    case 'phone': return fields.phone ? `tel:${fields.phone}` : null
    case 'wifi': {
      if (!fields.ssid) return null
      return `WIFI:T:${fields.encryption || 'WPA'};S:${fields.ssid};P:${fields.password};;`
    }
    case 'whatsapp': {
      if (!fields.phone) return null
      const num = fields.phone.replace(/[^0-9]/g, '')
      const msg = fields.message
      return `https://wa.me/${num}${msg ? '?text=' + encodeURIComponent(msg) : ''}`
    }
  }
  return null
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function QRGenerator() {
  const [qrType, setQrType] = useState<QRType>('url')
  const [fields, setFields] = useState<Record<string, string>>({})
  const [dotStyle, setDotStyle] = useState<DotStyle>('square')
  const [fgColor, setFgColor] = useState('#000000')
  const [dlSize, setDlSize] = useState(512)
  const [matrix, setMatrix] = useState<boolean[][] | null>(null)
  const [hasContent, setHasContent] = useState(false)

  const previewRef = useRef<HTMLCanvasElement>(null)
  const colorInputRef = useRef<HTMLInputElement>(null)

  const updateField = (key: string, value: string) =>
    setFields(prev => ({ ...prev, [key]: value }))

  // Generate QR matrix whenever content changes
  useEffect(() => {
    const content = buildContent(qrType, fields)
    if (!content) { setMatrix(null); setHasContent(false); return }
    setHasContent(true)

    import('qrcode').then(QRCode => {
      try {
        const qr = QRCode.create(content, { errorCorrectionLevel: 'M' })
        const n = qr.modules.size
        const data = qr.modules.data
        const mat: boolean[][] = []
        for (let r = 0; r < n; r++) {
          mat.push([])
          for (let c = 0; c < n; c++) {
            mat[r].push(!!data[r * n + c])
          }
        }
        setMatrix(mat)
      } catch (e) {
        console.error(e)
      }
    })
  }, [qrType, fields])

  // Redraw preview canvas when matrix or style changes
  useEffect(() => {
    const canvas = previewRef.current
    if (!canvas || !matrix) return
    drawQROnCanvas(canvas, matrix, 240, fgColor, '#ffffff', dotStyle)
  }, [matrix, fgColor, dotStyle])

  const handleDownloadPNG = useCallback(() => {
    if (!matrix) return
    const canvas = document.createElement('canvas')
    drawQROnCanvas(canvas, matrix, dlSize, fgColor, '#ffffff', dotStyle)
    const a = document.createElement('a')
    a.download = 'qrcode.png'
    a.href = canvas.toDataURL('image/png')
    a.click()
  }, [matrix, dlSize, fgColor, dotStyle])

  const handleDownloadSVG = useCallback(() => {
    if (!matrix) return
    const svg = matrixToSVGPaths(matrix, dlSize, fgColor, dotStyle)
    const a = document.createElement('a')
    a.download = 'qrcode.svg'
    a.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    a.click()
  }, [matrix, dlSize, fgColor, dotStyle])

  const switchType = (t: QRType) => {
    setQrType(t)
    setFields({})
    setMatrix(null)
    setHasContent(false)
  }

  const inp = (key: string, type = 'text', placeholder = '', label = '') => (
    <div className={styles.formGroup}>
      {label && <label className={styles.label}>{label}</label>}
      <input
        className={styles.input}
        type={type}
        placeholder={placeholder}
        value={fields[key] || ''}
        onChange={e => updateField(key, e.target.value)}
      />
    </div>
  )

  const ta = (key: string, placeholder = '', label = '') => (
    <div className={styles.formGroup}>
      {label && <label className={styles.label}>{label}</label>}
      <textarea
        className={styles.textarea}
        placeholder={placeholder}
        value={fields[key] || ''}
        onChange={e => updateField(key, e.target.value)}
      />
    </div>
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>QR Code Generator</h1>
        <p className={styles.subtitle}>Free · No sign-up · Download PNG or SVG</p>
      </header>

      <main className={styles.main}>
        {/* ── Left panel ── */}
        <div className={styles.leftPanel}>

          {/* Type tabs */}
          <div className={styles.tabs}>
            {TYPES.map(t => (
              <button
                key={t.id}
                className={`${styles.tab} ${qrType === t.id ? styles.tabActive : ''}`}
                onClick={() => switchType(t.id)}
              >
                <span className={styles.tabEmoji}>{t.emoji}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* Dynamic form */}
          <div className={styles.formArea}>
            {qrType === 'url' && (
              <>
                <label className={styles.label}>Website URL</label>
                <input
                  className={styles.input}
                  type="url"
                  placeholder="https://example.com"
                  value={fields.url || ''}
                  onChange={e => updateField('url', e.target.value)}
                />
              </>
            )}

            {qrType === 'text' && ta('text', 'Your message here…', 'Plain Text')}

            {qrType === 'vcard' && (
              <>
                <div className={styles.formRow}>
                  {inp('first', 'text', 'Jane', 'First Name')}
                  {inp('last', 'text', 'Doe', 'Last Name')}
                </div>
                {inp('org', 'text', 'Acme Ltd', 'Organisation')}
                {inp('title', 'text', 'Designer', 'Job Title')}
                <div className={styles.formRow}>
                  {inp('phone', 'tel', '+1 555 0100', 'Phone')}
                  {inp('email', 'email', 'jane@acme.com', 'Email')}
                </div>
                {inp('website', 'url', 'https://acme.com', 'Website')}
              </>
            )}

            {qrType === 'email' && (
              <>
                {inp('to', 'email', 'contact@example.com', 'To')}
                {inp('subject', 'text', 'Hello!', 'Subject')}
                {ta('body', 'Your message…', 'Message (optional)')}
              </>
            )}

            {qrType === 'sms' && (
              <>
                {inp('phone', 'tel', '+1 555 0100', 'Phone Number')}
                {ta('body', 'Your SMS message…', 'Message')}
              </>
            )}

            {qrType === 'phone' && inp('phone', 'tel', '+1 555 0100', 'Phone Number')}

            {qrType === 'wifi' && (
              <>
                {inp('ssid', 'text', 'MyWiFi', 'Network Name (SSID)')}
                {inp('password', 'text', 'password123', 'Password')}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Security Type</label>
                  <select
                    className={styles.input}
                    value={fields.encryption || 'WPA'}
                    onChange={e => updateField('encryption', e.target.value)}
                  >
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None</option>
                  </select>
                </div>
              </>
            )}

            {qrType === 'whatsapp' && (
              <>
                {inp('phone', 'tel', '+1 555 0100', 'Phone (with country code)')}
                {ta('message', 'Hi there!', 'Message (optional)')}
              </>
            )}
          </div>

          {/* Style */}
          <div className={styles.sectionTitle}>Dot Style</div>
          <div className={styles.styleGrid}>
            {STYLES.map(s => (
              <StylePreview
                key={s.id}
                styleId={s.id}
                active={dotStyle === s.id}
                onClick={() => setDotStyle(s.id)}
              />
            ))}
          </div>

          {/* Color */}
          <div className={styles.sectionTitle}>Color</div>
          <div className={styles.colorRow}>
            <span className={styles.colorLabel}>Foreground</span>
            <div
              className={styles.swatch}
              style={{ background: fgColor }}
              onClick={() => colorInputRef.current?.click()}
            >
              <input
                ref={colorInputRef}
                type="color"
                value={fgColor}
                onChange={e => setFgColor(e.target.value)}
                className={styles.colorPicker}
              />
            </div>
            <input
              className={styles.hexInput}
              type="text"
              maxLength={7}
              value={fgColor}
              onChange={e => {
                const v = e.target.value
                if (/^#[0-9a-fA-F]{6}$/.test(v)) setFgColor(v)
                else if (v.length <= 7) setFgColor(v)
              }}
            />
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className={styles.rightPanel}>
          <div className={styles.panel}>
            {/* QR Preview */}
            <div className={styles.previewWrap}>
              {hasContent ? (
                <canvas ref={previewRef} width={240} height={240} className={styles.previewCanvas} />
              ) : (
                <div className={styles.emptyState}>
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="4" y="4" width="16" height="16" rx="2" stroke="#d1d5db" strokeWidth="2"/>
                    <rect x="28" y="4" width="16" height="16" rx="2" stroke="#d1d5db" strokeWidth="2"/>
                    <rect x="4" y="28" width="16" height="16" rx="2" stroke="#d1d5db" strokeWidth="2"/>
                    <rect x="8" y="8" width="8" height="8" rx="1" fill="#d1d5db"/>
                    <rect x="32" y="8" width="8" height="8" rx="1" fill="#d1d5db"/>
                    <rect x="8" y="32" width="8" height="8" rx="1" fill="#d1d5db"/>
                    <rect x="28" y="28" width="4" height="4" rx="1" fill="#d1d5db"/>
                    <rect x="36" y="28" width="4" height="4" rx="1" fill="#d1d5db"/>
                    <rect x="28" y="36" width="4" height="4" rx="1" fill="#d1d5db"/>
                    <rect x="36" y="36" width="4" height="4" rx="1" fill="#d1d5db"/>
                  </svg>
                  <p>Fill in the form<br/>to generate your QR code</p>
                </div>
              )}
            </div>

            {/* Download */}
            <div className={styles.downloadSection}>
              <div className={styles.sectionTitle}>Export Size</div>
              <div className={styles.sizeRow}>
                {SIZES.map(s => (
                  <button
                    key={s}
                    className={`${styles.sizeBtn} ${dlSize === s ? styles.sizeBtnActive : ''}`}
                    onClick={() => setDlSize(s)}
                  >
                    {s}px
                  </button>
                ))}
              </div>
              <div className={styles.dlButtons}>
                <button
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={handleDownloadPNG}
                  disabled={!hasContent}
                >
                  Download PNG
                </button>
                <button
                  className={styles.btn}
                  onClick={handleDownloadSVG}
                  disabled={!hasContent}
                >
                  Download SVG
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        <p>Built with Next.js · 100% client-side · No data stored</p>
      </footer>
    </div>
  )
}
