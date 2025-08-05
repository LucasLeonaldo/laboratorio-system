import type { StockLevel } from "./types"
import { getProducts, getStockEntries, getStockMovements } from "./storage"

export function calculateStockLevels(): StockLevel[] {
  const products = getProducts()
  const entries = getStockEntries()
  const movements = getStockMovements()

  const stockLevels: StockLevel[] = []

  products.forEach((product) => {
    const productEntries = entries.filter((e) => e.productId === product.id)
    const productMovements = movements.filter((m) => m.productId === product.id)

    // Group by warehouse
    const warehouseStock: { [warehouse: string]: any } = {}

    // 1. APENAS entradas iniciais (não duplicar com movimentações)
    productEntries.forEach((entry) => {
      if (!warehouseStock[entry.warehouse]) {
        warehouseStock[entry.warehouse] = {}
      }
      if (!warehouseStock[entry.warehouse][entry.batchNumber]) {
        warehouseStock[entry.warehouse][entry.batchNumber] = {
          quantity: 0,
          expirationDate: entry.expirationDate,
        }
      }
      warehouseStock[entry.warehouse][entry.batchNumber].quantity += entry.quantity
    })

    // 2. Aplicar APENAS movimentações que não sejam entradas iniciais
    productMovements.forEach((movement) => {
      // IGNORAR movimentações de "entrada" - são apenas para histórico
      if (movement.type === "entrada") {
        return // Pula esta movimentação
      }

      if (movement.type === "retirada" && movement.fromWarehouse) {
        // Retirada: diminui do depósito de origem
        if (warehouseStock[movement.fromWarehouse] && warehouseStock[movement.fromWarehouse][movement.batchNumber]) {
          warehouseStock[movement.fromWarehouse][movement.batchNumber].quantity -= movement.quantity
        }
      } else if (movement.type === "transferencia") {
        // Transferência: remove da origem e adiciona no destino
        if (
          movement.fromWarehouse &&
          warehouseStock[movement.fromWarehouse] &&
          warehouseStock[movement.fromWarehouse][movement.batchNumber]
        ) {
          warehouseStock[movement.fromWarehouse][movement.batchNumber].quantity -= movement.quantity
        }

        if (movement.toWarehouse) {
          if (!warehouseStock[movement.toWarehouse]) {
            warehouseStock[movement.toWarehouse] = {}
          }
          if (!warehouseStock[movement.toWarehouse][movement.batchNumber]) {
            // Buscar data de validade do lote de origem ou usar data padrão
            let expirationDate = new Date().toISOString().split("T")[0]

            if (
              movement.fromWarehouse &&
              warehouseStock[movement.fromWarehouse] &&
              warehouseStock[movement.fromWarehouse][movement.batchNumber]
            ) {
              expirationDate = warehouseStock[movement.fromWarehouse][movement.batchNumber].expirationDate
            }

            warehouseStock[movement.toWarehouse][movement.batchNumber] = {
              quantity: 0,
              expirationDate: expirationDate,
            }
          }
          warehouseStock[movement.toWarehouse][movement.batchNumber].quantity += movement.quantity
        }
      }
    })

    // 3. Criar stock levels para cada warehouse
    Object.entries(warehouseStock).forEach(([warehouse, batches]) => {
      const batchesArray = Object.entries(batches as Record<string, { quantity: number; expirationDate: string }>)
        .filter(([_, batch]) => batch.quantity > 0)
        .map(([batchNumber, batch]) => ({
          batchNumber,
          quantity: batch.quantity,
          expirationDate: batch.expirationDate,
          status: getExpirationStatus(batch.expirationDate),
        }))

      if (batchesArray.length > 0) {
        stockLevels.push({
          productId: product.id,
          productName: product.name,
          productCode: product.code,
          warehouse,
          totalQuantity: batchesArray.reduce((sum, batch) => sum + batch.quantity, 0),
          unit: product.unit,
          batches: batchesArray,
        })
      }
    })
  })

  return stockLevels
}

export function getExpirationStatus(expirationDate: string): "seguro" | "proximo_vencimento" | "vencido" {
  const today = new Date()
  const expDate = new Date(expirationDate)
  const diffTime = expDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return "vencido"
  if (diffDays <= 30) return "proximo_vencimento"
  return "seguro"
}

export function getAvailableStock(productId: string, warehouse: string, batchNumber?: string): number {
  const stockLevels = calculateStockLevels()
  const productStock = stockLevels.find((s) => s.productId === productId && s.warehouse === warehouse)

  if (!productStock) return 0

  if (batchNumber) {
    const batch = productStock.batches.find((b) => b.batchNumber === batchNumber)
    return batch ? batch.quantity : 0
  }

  return productStock.totalQuantity
}
