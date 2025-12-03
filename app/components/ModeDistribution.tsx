'use client'

import { useEffect, useRef } from 'react'

interface Mode {
  frequency: number
  nx: number
  ny: number
  nz: number
  type: 'axial' | 'tangential' | 'oblique'
  amplitude: number
}

interface ModeDistributionProps {
  modes: Mode[]
}

export default function ModeDistribution({ modes }: ModeDistributionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)

    ctx.clearRect(0, 0, rect.width, rect.height)

    const padding = { left: 60, right: 40, top: 30, bottom: 50 }
    const chartWidth = rect.width - padding.left - padding.right
    const chartHeight = rect.height - padding.top - padding.bottom

    const minFreq = 20
    const maxFreq = 200

    // Draw axes
    ctx.strokeStyle = '#2a2a3e'
    ctx.lineWidth = 2

    // Y-axis
    ctx.beginPath()
    ctx.moveTo(padding.left, padding.top)
    ctx.lineTo(padding.left, padding.top + chartHeight)
    ctx.stroke()

    // X-axis
    ctx.beginPath()
    ctx.moveTo(padding.left, padding.top + chartHeight)
    ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight)
    ctx.stroke()

    // X-axis labels
    ctx.fillStyle = '#e0e0e0'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'

    for (let freq = minFreq; freq <= maxFreq; freq += 20) {
      const x = padding.left + ((freq - minFreq) / (maxFreq - minFreq)) * chartWidth

      // Tick mark
      ctx.strokeStyle = '#2a2a3e'
      ctx.beginPath()
      ctx.moveTo(x, padding.top + chartHeight)
      ctx.lineTo(x, padding.top + chartHeight + 5)
      ctx.stroke()

      // Label
      ctx.fillText(`${freq}`, x, padding.top + chartHeight + 20)
    }

    // X-axis title
    ctx.fillText('Frequenz (Hz)', padding.left + chartWidth / 2, rect.height - 10)

    // Y-axis title
    ctx.save()
    ctx.translate(15, padding.top + chartHeight / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.fillText('Amplitude', 0, 0)
    ctx.restore()

    // Group modes by type
    const axialModes = modes.filter(m => m.type === 'axial')
    const tangentialModes = modes.filter(m => m.type === 'tangential')
    const obliqueModes = modes.filter(m => m.type === 'oblique')

    // Draw mode lines
    const drawModes = (modeList: Mode[], color: string, heightFactor: number) => {
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5

      modeList.forEach(mode => {
        if (mode.frequency < minFreq || mode.frequency > maxFreq) return

        const x = padding.left + ((mode.frequency - minFreq) / (maxFreq - minFreq)) * chartWidth
        const lineHeight = chartHeight * heightFactor * mode.amplitude

        ctx.beginPath()
        ctx.moveTo(x, padding.top + chartHeight)
        ctx.lineTo(x, padding.top + chartHeight - lineHeight)
        ctx.stroke()
      })
    }

    // Draw oblique modes (shortest, in background)
    drawModes(obliqueModes, '#3498db', 0.3)

    // Draw tangential modes (medium)
    drawModes(tangentialModes, '#f39c12', 0.6)

    // Draw axial modes (tallest, in foreground)
    drawModes(axialModes, '#e74c3c', 1.0)

    // Legend
    const legendX = padding.left + chartWidth - 150
    const legendY = padding.top + 20
    const legendSpacing = 25

    const legendItems = [
      { label: 'Axial', color: '#e74c3c' },
      { label: 'Tangential', color: '#f39c12' },
      { label: 'Schräg', color: '#3498db' }
    ]

    legendItems.forEach((item, idx) => {
      const y = legendY + idx * legendSpacing

      // Color box
      ctx.fillStyle = item.color
      ctx.fillRect(legendX, y - 8, 20, 12)

      // Label
      ctx.fillStyle = '#e0e0e0'
      ctx.font = '13px sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(item.label, legendX + 28, y + 2)
    })

    // Mode count info
    ctx.fillStyle = '#b0b0c0'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(
      `Gesamt: ${modes.length} Moden (20-200 Hz)`,
      padding.left,
      padding.top - 10
    )

  }, [modes])

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '250px',
        background: '#1a1a2e',
        borderRadius: '4px'
      }}
    />
  )
}
