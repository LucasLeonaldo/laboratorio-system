"use client"

import { useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { StockLevel } from "@/lib/types"
import { BarChart3 } from "lucide-react"

interface StockChartProps {
  stockLevels: StockLevel[]
}

export function StockChart({ stockLevels }: StockChartProps) {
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

    // Group stock by product
    const productStock = stockLevels.reduce((acc, stock) => {
      if (!acc[stock.productCode]) {
        acc[stock.productCode] = {
          name: stock.productName,
          code: stock.productCode,
          total: 0,
          unit: stock.unit,
        }
      }
      acc[stock.productCode].total += stock.totalQuantity
      return acc
    }, {} as any)

    const products = Object.values(productStock) as any[]
    if (products.length === 0) return

    // Chart dimensions
    const padding = 40
    const chartWidth = rect.width - padding * 2
    const chartHeight = rect.height - padding * 2

    // Find max value
    const maxValue = Math.max(...products.map((p) => p.total))
    const scale = chartHeight / maxValue

    // Draw bars
    const barWidth = (chartWidth / products.length) * 0.8
    const barSpacing = (chartWidth / products.length) * 0.2

    products.forEach((product, index) => {
      const x = padding + index * (barWidth + barSpacing)
      const barHeight = product.total * scale
      const y = rect.height - padding - barHeight

      // Draw bar
      ctx.fillStyle = "#3b82f6"
      ctx.fillRect(x, y, barWidth, barHeight)

      // Draw value on top
      ctx.fillStyle = "#374151"
      ctx.font = "12px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(`${product.total.toFixed(1)} ${product.unit}`, x + barWidth / 2, y - 5)

      // Draw product code at bottom
      ctx.fillStyle = "#6b7280"
      ctx.font = "10px sans-serif"
      ctx.fillText(product.code, x + barWidth / 2, rect.height - padding + 15)
    })

    // Draw axes
    ctx.strokeStyle = "#e5e7eb"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, rect.height - padding)
    ctx.lineTo(rect.width - padding, rect.height - padding)
    ctx.stroke()
  }, [stockLevels])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Estoque por Produto
        </CardTitle>
        <CardDescription>Quantidade total de cada produto em todos os depósitos</CardDescription>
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
