// Browser-side helpers: print a DOM node in a hidden iframe (with the page's stylesheets) and download blobs.
export function printNode(node, title = 'Print') {
  if (!node) return
  const frame = document.createElement('iframe')
  frame.className = 'print-frame'
  frame.setAttribute('aria-hidden', 'true')
  document.body.appendChild(frame)
  const styles = [...document.querySelectorAll('style,link[rel="stylesheet"]')].map((n) => n.outerHTML).join('')
  const doc = frame.contentDocument
  doc.open()
  doc.write(`<!doctype html><html data-theme="${document.documentElement.dataset.theme || 'ember'}"><head><meta charset="utf-8"><title>${title}</title>${styles}</head><body class="bg-white p-4">${node.innerHTML}</body></html>`)
  doc.close()
  setTimeout(() => {
    frame.contentWindow.focus()
    frame.contentWindow.print()
    setTimeout(() => frame.remove(), 1500)
  }, 400)
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export const downloadText = (text, filename, type = 'text/plain') => downloadBlob(new Blob([text], { type }), filename)

export function svgToPngBlob(svgText, size = 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }))
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, size, size)
      URL.revokeObjectURL(url)
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png')
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not render QR')) }
    img.src = url
  })
}
