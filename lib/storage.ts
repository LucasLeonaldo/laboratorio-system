import type { Product, StockEntry, StockMovement, Reservation } from "./types"

// Products
export function getProducts(): Product[] {
  if (typeof window === "undefined") return []
  const products = localStorage.getItem("inventory_products")
  return products ? JSON.parse(products) : []
}

export function saveProduct(product: Product): void {
  const products = getProducts()
  const existingIndex = products.findIndex((p) => p.id === product.id)

  if (existingIndex >= 0) {
    products[existingIndex] = product
  } else {
    products.push(product)
  }

  localStorage.setItem("inventory_products", JSON.stringify(products))
}

export function isProductCodeUnique(code: string, excludeId?: string): boolean {
  const products = getProducts()
  return !products.some((p) => p.code === code && p.id !== excludeId)
}

// Stock Entries
export function getStockEntries(): StockEntry[] {
  if (typeof window === "undefined") return []
  const entries = localStorage.getItem("inventory_stock_entries")
  return entries ? JSON.parse(entries) : []
}

export function saveStockEntry(entry: StockEntry): void {
  const entries = getStockEntries()
  entries.push(entry)
  localStorage.setItem("inventory_stock_entries", JSON.stringify(entries))
}

// Stock Movements
export function getStockMovements(): StockMovement[] {
  if (typeof window === "undefined") return []
  const movements = localStorage.getItem("inventory_movements")
  return movements ? JSON.parse(movements) : []
}

export function saveStockMovement(movement: StockMovement): void {
  const movements = getStockMovements()
  movements.push(movement)
  localStorage.setItem("inventory_movements", JSON.stringify(movements))
}

// Reservations
export function getReservations(): Reservation[] {
  if (typeof window === "undefined") return []
  const reservations = localStorage.getItem("inventory_reservations")
  return reservations ? JSON.parse(reservations) : []
}

export function saveReservation(reservation: Reservation): void {
  const reservations = getReservations()
  const existingIndex = reservations.findIndex((r) => r.id === reservation.id)

  if (existingIndex >= 0) {
    reservations[existingIndex] = reservation
  } else {
    reservations.push(reservation)
  }

  localStorage.setItem("inventory_reservations", JSON.stringify(reservations))
}

// Generate unique IDs
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substr(2, 5)
  return `${prefix}-${timestamp}-${random}`.toUpperCase()
}

// Export data as CSV
export function exportToCSV(data: any[], filename: string): void {
  if (data.length === 0) return

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(","),
    ...data.map((row) => headers.map((header) => `"${row[header] || ""}"`).join(",")),
  ].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)
  link.setAttribute("href", url)
  link.setAttribute("download", `${filename}.csv`)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}