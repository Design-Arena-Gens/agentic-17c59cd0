'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import styles from './page.module.css'

const Scene3D = dynamic(() => import('./components/Scene3D'), { ssr: false })
const FrequencyPlot = dynamic(() => import('./components/FrequencyPlot'), { ssr: false })
const ModeDistribution = dynamic(() => import('./components/ModeDistribution'), { ssr: false })

interface Subwoofer {
  id: number
  x: number
  y: number
  z: number
}

interface RoomDimensions {
  length: number
  width: number
  height: number
  isLShaped: boolean
  length2?: number
  width2?: number
}

interface Mode {
  frequency: number
  nx: number
  ny: number
  nz: number
  type: 'axial' | 'tangential' | 'oblique'
  amplitude: number
}

const SPEED_OF_SOUND = 343 // m/s

export default function Home() {
  const [dimensions, setDimensions] = useState<RoomDimensions>({
    length: 6.0,
    width: 4.5,
    height: 2.8,
    isLShaped: false,
  })

  const [subwoofers, setSubwoofers] = useState<Subwoofer[]>([
    { id: 1, x: 1.5, y: 1.0, z: 0 }
  ])

  const [listeningHeight, setListeningHeight] = useState(1.2)
  const [modes, setModes] = useState<Mode[]>([])
  const [selectedPoint, setSelectedPoint] = useState({ x: 3.0, y: 2.25 })
  const [isDragging, setIsDragging] = useState<number | null>(null)

  const canvas2DRef = useRef<HTMLCanvasElement>(null)
  const sliceCanvasRef = useRef<HTMLCanvasElement>(null)

  // Calculate room modes
  useEffect(() => {
    calculateModes()
  }, [dimensions])

  const calculateModes = () => {
    const { length, width, height, isLShaped, length2, width2 } = dimensions
    const modesArray: Mode[] = []
    const maxFreq = 200
    const minFreq = 20

    const calculateModesForBox = (L: number, W: number, H: number) => {
      const maxN = 20

      for (let nx = 0; nx <= maxN; nx++) {
        for (let ny = 0; ny <= maxN; ny++) {
          for (let nz = 0; nz <= maxN; nz++) {
            if (nx === 0 && ny === 0 && nz === 0) continue

            const freq = (SPEED_OF_SOUND / 2) * Math.sqrt(
              Math.pow(nx / L, 2) +
              Math.pow(ny / W, 2) +
              Math.pow(nz / H, 2)
            )

            if (freq >= minFreq && freq <= maxFreq) {
              const activeAxes = (nx > 0 ? 1 : 0) + (ny > 0 ? 1 : 0) + (nz > 0 ? 1 : 0)
              let type: 'axial' | 'tangential' | 'oblique'
              let amplitude: number

              if (activeAxes === 1) {
                type = 'axial'
                amplitude = 1.0
              } else if (activeAxes === 2) {
                type = 'tangential'
                amplitude = 0.5
              } else {
                type = 'oblique'
                amplitude = 0.25
              }

              modesArray.push({ frequency: freq, nx, ny, nz, type, amplitude })
            }
          }
        }
      }
    }

    calculateModesForBox(length, width, height)

    if (isLShaped && length2 && width2) {
      calculateModesForBox(length2, width2, height)
    }

    modesArray.sort((a, b) => a.frequency - b.frequency)
    setModes(modesArray)
  }

  // Draw 2D top view
  useEffect(() => {
    const canvas = canvas2DRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)

    const padding = 40
    const drawWidth = rect.width - 2 * padding
    const drawHeight = rect.height - 2 * padding

    const scale = Math.min(
      drawWidth / dimensions.length,
      drawHeight / dimensions.width
    )

    ctx.clearRect(0, 0, rect.width, rect.height)

    // Grid
    ctx.strokeStyle = '#2a2a3e'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= 10; i++) {
      const x = padding + (i / 10) * drawWidth
      const y = padding + (i / 10) * drawHeight
      ctx.beginPath()
      ctx.moveTo(x, padding)
      ctx.lineTo(x, padding + drawHeight)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(padding + drawWidth, y)
      ctx.stroke()
    }

    // Room outline
    ctx.strokeStyle = '#4a9eff'
    ctx.lineWidth = 2
    ctx.fillStyle = 'rgba(74, 158, 255, 0.05)'

    const roomWidth = dimensions.length * scale
    const roomHeight = dimensions.width * scale

    ctx.fillRect(padding, padding, roomWidth, roomHeight)
    ctx.strokeRect(padding, padding, roomWidth, roomHeight)

    // L-shaped extension
    if (dimensions.isLShaped && dimensions.length2 && dimensions.width2) {
      const ext2Width = dimensions.length2 * scale
      const ext2Height = dimensions.width2 * scale
      ctx.fillRect(padding + roomWidth, padding, ext2Width, ext2Height)
      ctx.strokeRect(padding + roomWidth, padding, ext2Width, ext2Height)
    }

    // Dimensions labels
    ctx.fillStyle = '#e0e0e0'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${dimensions.length.toFixed(1)}m`, padding + roomWidth / 2, padding - 10)
    ctx.save()
    ctx.translate(padding - 15, padding + roomHeight / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText(`${dimensions.width.toFixed(1)}m`, 0, 0)
    ctx.restore()

    // Subwoofers
    subwoofers.forEach(sub => {
      const x = padding + sub.x * scale
      const y = padding + sub.y * scale

      ctx.fillStyle = '#ff4757'
      ctx.beginPath()
      ctx.arc(x, y, 8, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = '#ff6b7a'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, 12, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 10px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('S', x, y)
    })

    // Selected listening point
    const px = padding + selectedPoint.x * scale
    const py = padding + selectedPoint.y * scale
    ctx.fillStyle = '#2ecc71'
    ctx.beginPath()
    ctx.arc(px, py, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#27ae60'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(px, py, 9, 0, Math.PI * 2)
    ctx.stroke()

  }, [dimensions, subwoofers, selectedPoint])

  // Draw pressure slice at listening height
  useEffect(() => {
    const canvas = sliceCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)

    const padding = 40
    const drawWidth = rect.width - 2 * padding
    const drawHeight = rect.height - 2 * padding

    const scale = Math.min(
      drawWidth / dimensions.length,
      drawHeight / dimensions.width
    )

    ctx.clearRect(0, 0, rect.width, rect.height)

    // Calculate pressure field
    const resolution = 60
    const pressureField: number[][] = []

    for (let i = 0; i < resolution; i++) {
      pressureField[i] = []
      for (let j = 0; j < resolution; j++) {
        const x = (i / (resolution - 1)) * dimensions.length
        const y = (j / (resolution - 1)) * dimensions.width
        const z = listeningHeight

        let totalPressure = 0

        // Sum contributions from relevant modes
        modes.slice(0, 50).forEach(mode => {
          const kx = (mode.nx * Math.PI) / dimensions.length
          const ky = (mode.ny * Math.PI) / dimensions.width
          const kz = (mode.nz * Math.PI) / dimensions.height

          const pressure = mode.amplitude *
            Math.cos(kx * x) *
            Math.cos(ky * y) *
            Math.cos(kz * z)

          totalPressure += pressure
        })

        pressureField[i][j] = totalPressure
      }
    }

    // Find min/max for normalization
    let minP = Infinity, maxP = -Infinity
    pressureField.forEach(row => {
      row.forEach(p => {
        minP = Math.min(minP, p)
        maxP = Math.max(maxP, p)
      })
    })

    // Draw heatmap
    const cellWidth = (dimensions.length * scale) / (resolution - 1)
    const cellHeight = (dimensions.width * scale) / (resolution - 1)

    for (let i = 0; i < resolution - 1; i++) {
      for (let j = 0; j < resolution - 1; j++) {
        const normalized = (pressureField[i][j] - minP) / (maxP - minP)
        const hue = (1 - normalized) * 240 // Blue (240) to Red (0)
        ctx.fillStyle = `hsl(${hue}, 80%, 50%)`

        const x = padding + (i / (resolution - 1)) * dimensions.length * scale
        const y = padding + (j / (resolution - 1)) * dimensions.width * scale

        ctx.fillRect(x, y, cellWidth + 1, cellHeight + 1)
      }
    }

    // Room outline
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    const roomWidth = dimensions.length * scale
    const roomHeight = dimensions.width * scale
    ctx.strokeRect(padding, padding, roomWidth, roomHeight)

    // Subwoofer positions
    subwoofers.forEach(sub => {
      const x = padding + sub.x * scale
      const y = padding + sub.y * scale

      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#000000'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    })

    // Color scale legend
    const legendWidth = 20
    const legendHeight = drawHeight * 0.6
    const legendX = rect.width - padding / 2 - legendWidth
    const legendY = padding + (drawHeight - legendHeight) / 2

    for (let i = 0; i < legendHeight; i++) {
      const hue = (i / legendHeight) * 240
      ctx.fillStyle = `hsl(${hue}, 80%, 50%)`
      ctx.fillRect(legendX, legendY + legendHeight - i, legendWidth, 2)
    }

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.strokeRect(legendX, legendY, legendWidth, legendHeight)

    ctx.fillStyle = '#e0e0e0'
    ctx.font = '10px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('Hoch', legendX + legendWidth + 5, legendY + 10)
    ctx.fillText('Niedrig', legendX + legendWidth + 5, legendY + legendHeight)

  }, [dimensions, modes, listeningHeight, subwoofers])

  const handleCanvas2DClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvas2DRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const padding = 40
    const drawWidth = rect.width - 2 * padding
    const drawHeight = rect.height - 2 * padding

    const scale = Math.min(
      drawWidth / dimensions.length,
      drawHeight / dimensions.width
    )

    const x = (e.clientX - rect.left - padding) / scale
    const y = (e.clientY - rect.top - padding) / scale

    if (x >= 0 && x <= dimensions.length && y >= 0 && y <= dimensions.width) {
      setSelectedPoint({ x, y })
    }
  }

  const addSubwoofer = () => {
    const newId = Math.max(...subwoofers.map(s => s.id), 0) + 1
    setSubwoofers([...subwoofers, {
      id: newId,
      x: dimensions.length / 2,
      y: dimensions.width / 2,
      z: 0
    }])
  }

  const removeSubwoofer = (id: number) => {
    setSubwoofers(subwoofers.filter(s => s.id !== id))
  }

  const exportPDF = async () => {
    const { jsPDF } = await import('jspdf')
    const html2canvas = (await import('html2canvas')).default

    const pdf = new jsPDF('p', 'mm', 'a4')

    pdf.setFontSize(20)
    pdf.text('Raumakustik Analyse Bericht', 20, 20)

    pdf.setFontSize(12)
    pdf.text(`Raumabmessungen: ${dimensions.length} × ${dimensions.width} × ${dimensions.height} m`, 20, 35)
    pdf.text(`Ohrhöhe: ${listeningHeight.toFixed(2)} m`, 20, 42)

    if (subwoofers.length > 0) {
      pdf.text('Subwoofer-Positionen:', 20, 52)
      subwoofers.forEach((sub, idx) => {
        pdf.text(`  ${idx + 1}. X: ${sub.x.toFixed(2)}m, Y: ${sub.y.toFixed(2)}m`, 25, 59 + idx * 7)
      })
    }

    const yOffset = 70 + subwoofers.length * 7

    // Capture slice view
    if (sliceCanvasRef.current) {
      const sliceCanvas = sliceCanvasRef.current
      const imgData = sliceCanvas.toDataURL('image/png', 1.0)
      pdf.addImage(imgData, 'PNG', 20, yOffset, 170, 85)
    }

    // Add mode list
    pdf.addPage()
    pdf.setFontSize(16)
    pdf.text('Kritische Modenfrequenzen (20-200 Hz)', 20, 20)

    pdf.setFontSize(10)
    const axialModes = modes.filter(m => m.type === 'axial').slice(0, 15)
    pdf.text('Axiale Moden:', 20, 35)
    axialModes.forEach((mode, idx) => {
      pdf.text(`${mode.frequency.toFixed(1)} Hz`, 25, 42 + idx * 6)
    })

    pdf.save('raumakustik-analyse.pdf')
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Raumakustik Analyzer</h1>
        <p>Interaktive Analyse von Raummoden in Audioräumen</p>
      </header>

      <div className={styles.mainGrid}>
        <aside className={styles.sidebar}>
          <section className={styles.parameterSection}>
            <h2>Raumparameter</h2>

            <div className={styles.inputGroup}>
              <label>Länge (m)</label>
              <input
                type="number"
                step="0.1"
                value={dimensions.length}
                onChange={(e) => setDimensions({...dimensions, length: parseFloat(e.target.value) || 0})}
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Breite (m)</label>
              <input
                type="number"
                step="0.1"
                value={dimensions.width}
                onChange={(e) => setDimensions({...dimensions, width: parseFloat(e.target.value) || 0})}
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Höhe (m)</label>
              <input
                type="number"
                step="0.1"
                value={dimensions.height}
                onChange={(e) => setDimensions({...dimensions, height: parseFloat(e.target.value) || 0})}
              />
            </div>

            <div className={styles.checkboxGroup}>
              <label>
                <input
                  type="checkbox"
                  checked={dimensions.isLShaped}
                  onChange={(e) => setDimensions({
                    ...dimensions,
                    isLShaped: e.target.checked,
                    length2: e.target.checked ? 3.0 : undefined,
                    width2: e.target.checked ? 2.0 : undefined
                  })}
                />
                L-förmiger Raum
              </label>
            </div>

            {dimensions.isLShaped && (
              <>
                <div className={styles.inputGroup}>
                  <label>Länge 2 (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={dimensions.length2 || 0}
                    onChange={(e) => setDimensions({...dimensions, length2: parseFloat(e.target.value) || 0})}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label>Breite 2 (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={dimensions.width2 || 0}
                    onChange={(e) => setDimensions({...dimensions, width2: parseFloat(e.target.value) || 0})}
                  />
                </div>
              </>
            )}

            <div className={styles.inputGroup}>
              <label>Ohrhöhe (m)</label>
              <input
                type="number"
                step="0.1"
                min="0.8"
                max="1.5"
                value={listeningHeight}
                onChange={(e) => setListeningHeight(parseFloat(e.target.value) || 1.2)}
              />
            </div>
          </section>

          <section className={styles.parameterSection}>
            <h2>Subwoofer</h2>

            <button className={styles.addButton} onClick={addSubwoofer}>
              + Subwoofer hinzufügen
            </button>

            <div className={styles.subwooferList}>
              {subwoofers.map(sub => (
                <div key={sub.id} className={styles.subwooferItem}>
                  <div className={styles.subwooferHeader}>
                    <span>Subwoofer {sub.id}</span>
                    <button
                      className={styles.removeButton}
                      onClick={() => removeSubwoofer(sub.id)}
                    >
                      ×
                    </button>
                  </div>
                  <div className={styles.subwooferCoords}>
                    <div>
                      <label>X:</label>
                      <input
                        type="number"
                        step="0.1"
                        value={sub.x}
                        onChange={(e) => {
                          const newX = parseFloat(e.target.value) || 0
                          setSubwoofers(subwoofers.map(s =>
                            s.id === sub.id ? {...s, x: Math.max(0, Math.min(dimensions.length, newX))} : s
                          ))
                        }}
                      />
                    </div>
                    <div>
                      <label>Y:</label>
                      <input
                        type="number"
                        step="0.1"
                        value={sub.y}
                        onChange={(e) => {
                          const newY = parseFloat(e.target.value) || 0
                          setSubwoofers(subwoofers.map(s =>
                            s.id === sub.id ? {...s, y: Math.max(0, Math.min(dimensions.width, newY))} : s
                          ))
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <button className={styles.exportButton} onClick={exportPDF}>
            📄 PDF-Bericht exportieren
          </button>
        </aside>

        <main className={styles.visualizations}>
          <div className={styles.visualGrid}>
            <div className={styles.visualCard}>
              <h3>2D-Draufsicht</h3>
              <canvas
                ref={canvas2DRef}
                className={styles.canvas2d}
                onClick={handleCanvas2DClick}
              />
              <p className={styles.hint}>Klicken Sie, um Hörposition zu setzen</p>
            </div>

            <div className={styles.visualCard}>
              <h3>3D-Raummodell</h3>
              <Scene3D dimensions={dimensions} subwoofers={subwoofers} />
            </div>

            <div className={styles.visualCard}>
              <h3>Schnittbild auf Ohrhöhe ({listeningHeight.toFixed(2)}m)</h3>
              <canvas
                ref={sliceCanvasRef}
                className={styles.canvas2d}
              />
            </div>

            <div className={styles.visualCard}>
              <h3>Frequenzgang am Hörpunkt</h3>
              <FrequencyPlot
                modes={modes}
                dimensions={dimensions}
                position={selectedPoint}
                height={listeningHeight}
              />
            </div>
          </div>

          <div className={styles.modesCard}>
            <h3>Modenverteilung (20-200 Hz)</h3>
            <ModeDistribution modes={modes} />
          </div>
        </main>
      </div>
    </div>
  )
}
