'use client'

import { useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false })

interface Mode {
  frequency: number
  nx: number
  ny: number
  nz: number
  type: 'axial' | 'tangential' | 'oblique'
  amplitude: number
}

interface FrequencyPlotProps {
  modes: Mode[]
  dimensions: {
    length: number
    width: number
    height: number
  }
  position: {
    x: number
    y: number
  }
  height: number
}

export default function FrequencyPlot({ modes, dimensions, position, height }: FrequencyPlotProps) {
  const calculateFrequencyResponse = () => {
    const frequencies: number[] = []
    const magnitudes: number[] = []

    // Generate frequency points from 20 to 200 Hz
    const numPoints = 200
    for (let i = 0; i < numPoints; i++) {
      const freq = 20 + (180 * i) / (numPoints - 1)
      frequencies.push(freq)

      let totalMagnitude = 0

      // Sum contributions from all modes
      modes.forEach(mode => {
        // Calculate spatial response at listening position
        const kx = (mode.nx * Math.PI) / dimensions.length
        const ky = (mode.ny * Math.PI) / dimensions.width
        const kz = (mode.nz * Math.PI) / dimensions.height

        const spatialResponse =
          Math.cos(kx * position.x) *
          Math.cos(ky * position.y) *
          Math.cos(kz * height)

        // Frequency response with modal bandwidth
        const Q = 10 // Quality factor
        const bandwidth = mode.frequency / Q
        const freqResponse = 1 / (1 + Math.pow((freq - mode.frequency) / bandwidth, 2))

        totalMagnitude += mode.amplitude * Math.abs(spatialResponse) * freqResponse
      })

      // Convert to dB
      const dB = 20 * Math.log10(Math.max(totalMagnitude, 0.001))
      magnitudes.push(dB)
    }

    // Normalize to 0 dB max
    const maxMag = Math.max(...magnitudes)
    const normalizedMagnitudes = magnitudes.map(m => m - maxMag)

    return { frequencies, magnitudes: normalizedMagnitudes }
  }

  const { frequencies, magnitudes } = calculateFrequencyResponse()

  return (
    <Plot
      data={[
        {
          x: frequencies,
          y: magnitudes,
          type: 'scatter',
          mode: 'lines',
          line: {
            color: '#667eea',
            width: 2
          },
          fill: 'tozeroy',
          fillcolor: 'rgba(102, 126, 234, 0.2)',
          name: 'Frequenzgang'
        }
      ]}
      layout={{
        autosize: true,
        paper_bgcolor: '#0f0f1e',
        plot_bgcolor: '#1a1a2e',
        font: {
          color: '#e0e0e0',
          family: 'sans-serif'
        },
        xaxis: {
          title: { text: 'Frequenz (Hz)' },
          gridcolor: '#2a2a3e',
          range: [20, 200],
          dtick: 20
        },
        yaxis: {
          title: { text: 'Amplitude (dB)' },
          gridcolor: '#2a2a3e',
          range: [-30, 0]
        },
        margin: {
          l: 60,
          r: 20,
          t: 20,
          b: 50
        },
        hovermode: 'x unified'
      }}
      config={{
        responsive: true,
        displayModeBar: false
      }}
      style={{ width: '100%', height: '300px' }}
    />
  )
}
