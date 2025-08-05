"use client"

import { useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { StockLevel } from "@/lib/types"
import { Calendar } from "lucide-react"

interface ExpirationChartProps {
  stockLevels: StockLevel[]
}

export function ExpirationChart({ stockLevels }: ExpirationChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || stockLevels.length === 0) return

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

    // Calculate expiration status counts
    const statusCounts = {
      seguro: 0,
      proximo_vencimento: 0,
      vencido: 0,
    }

    stockLevels.forEach((stock) => {
      stock.batches.forEach((batch) => {
        statusCounts[batch.status]++
      })
    })

    const total = Object.values(statusCounts).reduce((sum, count) => sum + count, 0)
    if (total === 0) return

    // Colors and labels
    const data = [
      { label: "Seguro", count: statusCounts.seguro, color: "#10b981" },
      { label: "Próximo ao Vencimento", count: statusCounts.proximo_vencimento, color: "#f59e0b" },
      { label: "Vencido", count: statusCounts.vencido, color: "#ef4444" },
    ]

    // Draw donut chart
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const outerRadius = Math.min(rect.width, rect.height) / 2 - 60
    const innerRadius = outerRadius * 0.6

    let currentAngle = -Math.PI / 2

    data.forEach((item, index) => {
      if (item.count === 0) return

      const sliceAngle = (item.count / total) * 2 * Math.PI

      // Draw outer arc
      ctx.beginPath()
      ctx.arc(centerX, centerY, outerRadius, currentAngle, currentAngle + sliceAngle)
      ctx.arc(centerX, centerY, innerRadius, currentAngle + sliceAngle, currentAngle, true)
      ctx.closePath()
      ctx.fillStyle = item.color
      ctx.fill()

      // Draw label
      const labelAngle = currentAngle + sliceAngle / 2
      const labelX = centerX + Math.cos(labelAngle) * (outerRadius + 30)
      const labelY = centerY + Math.sin(labelAngle) * (outerRadius + 30)

      ctx.fillStyle = "#374151"
      ctx.font = "12px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(item.label, labelX, labelY)

      // Draw count and percentage
      ctx.font = "10px sans-serif"
      ctx.fillStyle = "#6b7280"
      const percentage = ((item.count / total) * 100).toFixed(1)
      ctx.fillText(`${item.count} (${percentage}%)`, labelX, labelY + 15)

      currentAngle += sliceAngle
    })

    // Draw center text
    ctx.fillStyle = "#374151"
    ctx.font = "bold 16px sans-serif"
    ctx.textAlign = "center"
    ctx.fillText("Total", centerX, centerY - 5)
    ctx.font = "14px sans-serif"
    ctx.fillText(`${total} lotes`, centerX, centerY + 15)
  }, [stockLevels])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Status de Validade
        </CardTitle>
        <CardDescription>Proporção de lotes por status de validade</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          {stockLevels.length > 0 ? (
            <canvas ref={canvasRef} className="w-full h-full" style={{ width: "100%", height: "100%" }} />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Nenhum dado de estoque disponível
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
