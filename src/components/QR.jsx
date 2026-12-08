import { useMemo, useRef } from 'react'
import { qrSvg } from '../lib/qr.js'
import { downloadBlob, printNode, svgToPngBlob } from './print.js'
import { useToast } from './ui.jsx'

// Renders a QR code with caption lines plus Download (SVG/PNG) and Print actions.
export default function QRCodeCard({ value, title, lines = [], filename = 'qr-code' }) {
  const ref = useRef(null)
  const toast = useToast()
  const svg = useMemo(() => qrSvg(value), [value])
  const png = async () => {
    try { downloadBlob(await svgToPngBlob(svg), `${filename}.png`) } catch (e) { toast.error(e.message) }
  }
  return (
    <div>
      <div ref={ref} className="text-center">
        <h3 className="mb-2 text-lg font-bold">{title}</h3>
        <div className="qr-box" role="img" aria-label={`QR code for ${title}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="mt-2 space-y-0.5 text-sm text-ink-700">{lines.map((l) => <p key={l}>{l}</p>)}</div>
        <p className="mt-2 break-all text-[10px] text-ink-500">{value}</p>
      </div>
      <div className="no-print mt-4 flex flex-wrap justify-center gap-2">
        <button className="btn-ghost btn-sm" onClick={() => downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${filename}.svg`)}>Download SVG</button>
        <button className="btn-ghost btn-sm" onClick={png}>Download PNG</button>
        <button className="btn-primary btn-sm" onClick={() => printNode(ref.current, title)}>Print</button>
      </div>
    </div>
  )
}
