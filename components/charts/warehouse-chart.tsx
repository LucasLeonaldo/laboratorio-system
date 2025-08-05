"use client"

import { useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type StockLevel, WAREHOUSES } from "@/lib/types"
import { PieChart } from "lucide-react"

interface WarehouseChartProps {
  stockLevels: StockLevel[]
}

export function WarehouseChart({ stockLevels }: WarehouseChartProps) {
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

    // Calculate warehouse totals
    const warehouseTotals = WAREHOUSES.reduce(
      (acc, warehouse) => {
        acc[warehouse] = stockLevels
          .filter((stock) => stock.warehouse === warehouse)
          .reduce((sum, stock) => sum + stock.totalQuantity, 0)
        return acc
      },
      {} as Record<string, number>,
    )

    const total = Object.values(warehouseTotals).reduce((sum, value) => sum + value, 0)
    if (total === 0) return

    // Colors for each warehouse
    const colors = ["#3b82f6", "#10b981", "#f59e0b"]

    // Draw pie chart
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const radius = Math.min(rect.width, rect.height) / 2 - 60

    let currentAngle = -Math.PI / 2

    WAREHOUSES.forEach((warehouse, index) => {
      const value = warehouseTotals[warehouse]
      if (value === 0) return

      const sliceAngle = (value / total) * 2 * Math.PI

      // Draw slice
      ctx.beginPath()
      ctx.moveTo(centerX, centerY)
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle)
      ctx.closePath()
      ctx.fillStyle = colors[index]
      ctx.fill()

      // Draw label
      const labelAngle = currentAngle + sliceAngle / 2
      const labelX = centerX + Math.cos(labelAngle) * (radius + 30)
      const labelY = centerY + Math.sin(labelAngle) * (radius + 30)

      ctx.fillStyle = "#374151"
      ctx.font = "12px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(warehouse, labelX, labelY)

      // Draw percentage
      ctx.font = "10px sans-serif"
      ctx.fillStyle = "#6b7280"
      const percentage = ((value / total) * 100).toFixed(1)
      ctx.fillText(`${percentage}%`, labelX, labelY + 15)

      currentAngle += sliceAngle
    })
  }, [stockLevels])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5" />
          Estoque por Depósito
        </CardTitle>
        <CardDescription>Distribuição do estoque total entre os depósitos</CardDescription>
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
