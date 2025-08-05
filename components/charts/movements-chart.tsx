"use client"

import { useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { StockMovement } from "@/lib/types"
import { TrendingUp } from "lucide-react"

interface MovementsChartProps {
  movements: StockMovement[]
}

export function MovementsChart({ movements }: MovementsChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Set canvas size
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * window.devicePixelRatio
    canvas.height = rect.height * window.devicePixelRatio
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio)

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, rect.height)

    if (movements.length === 0) return

    // Get last 30 days of data
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const recentMovements = movements.filter((movement) => new Date(movement.createdAt) >= thirtyDaysAgo)

    // Group by date and type
    const dailyData: { [date: string]: { entrada: number; retirada: number } } = {}

    for (let i = 0; i < 30; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split("T")[0]
      dailyData[dateStr] = { entrada: 0, retirada: 0 }
    }

    recentMovements.forEach((movement) => {
      const dateStr = movement.createdAt.split("T")[0]
      if (dailyData[dateStr]) {
        if (movement.type === "entrada") {
          dailyData[dateStr].entrada += movement.quantity
        } else if (movement.type === "retirada") {
          dailyData[dateStr].retirada += movement.quantity
        }
      }
    })

    const dates = Object.keys(dailyData).sort()
    const entradas = dates.map((date) => dailyData[date].entrada)
    const retiradas = dates.map((date) => dailyData[date].retirada)

    // Chart dimensions
    const padding = 40
    const chartWidth = rect.width - padding * 2
    const chartHeight = rect.height - padding * 2

    // Find max value
    const maxValue = Math.max(...entradas, ...retiradas, 1)
    const scale = chartHeight / maxValue

    // Draw grid lines
    ctx.strokeStyle = "#f3f4f6"
    ctx.lineWidth = 1
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(rect.width - padding, y)
      ctx.stroke()
    }

    // Draw lines
    const pointSpacing = chartWidth / (dates.length - 1)

    // Draw entrada line
    ctx.strokeStyle = "#10b981"
    ctx.lineWidth = 2
    ctx.beginPath()
    entradas.forEach((value, index) => {
      const x = padding + index * pointSpacing
      const y = rect.height - padding - value * scale
      if (index === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()

    // Draw retirada line
    ctx.strokeStyle = "#ef4444"
    ctx.lineWidth = 2
    ctx.beginPath()
    retiradas.forEach((value, index) => {
      const x = padding + index * pointSpacing
      const y = rect.height - padding - value * scale
      if (index === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()

    // Draw axes
    ctx.strokeStyle = "#e5e7eb"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, rect.height - padding)
    ctx.lineTo(rect.width - padding, rect.height - padding)
    ctx.stroke()

    // Draw legend
    ctx.fillStyle = "#10b981"
    ctx.fillRect(rect.width - 150, 20, 15, 3)
    ctx.fillStyle = "#374151"
    ctx.font = "12px sans-serif"
    ctx.fillText("Entradas", rect.width - 130, 25)

    ctx.fillStyle = "#ef4444"
    ctx.fillRect(rect.width - 150, 35, 15, 3)
    ctx.fillStyle = "#374151"
    ctx.fillText("Retiradas", rect.width - 130, 40)
  }, [movements])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Histórico de Movimentações
        </CardTitle>
        <CardDescription>Entradas e retiradas de estoque nos últimos 30 dias</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <canvas ref={canvasRef} className="w-full h-full" style={{ width: "100%", height: "100%" }} />
        </div>
      </CardContent>
    </Card>
  )
}
