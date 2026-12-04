let workerConfigured = false

/**
 * Renders the first page of a PDF File into a PNG File on the client.
 * Returns null if invoked outside the browser or if rendering fails.
 */
export async function renderPdfFirstPage(
  file: File,
  options: { scale?: number } = {},
): Promise<File | null> {
  if (!import.meta.client) return null

  const [pdfjs, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])

  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default
    workerConfigured = true
  }

  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) })
  const pdf = await loadingTask.promise

  try {
    const page = await pdf.getPage(1)
    const baseViewport = page.getViewport({ scale: 1 })
    const targetScale = options.scale ?? Math.min(2, Math.max(1, 640 / baseViewport.width))
    const viewport = page.getViewport({ scale: targetScale })

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return null

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    // Paint white paper background before rendering transparent PDF content
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)

    await page.render({
      canvas,
      canvasContext: context,
      viewport,
    }).promise

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png', 0.92)
    })

    if (!blob) return null

    const baseName = file.name.replace(/\.pdf$/i, '') || 'document'
    return new File([blob], `${baseName}-preview.png`, { type: 'image/png' })
  } finally {
    await pdf.cleanup().catch(() => null)
    await loadingTask.destroy().catch(() => null)
  }
}
