"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { calculateStockLevels } from "@/lib/inventory-utils"
import { getProducts, exportToCSV } from "@/lib/storage"
import { type StockLevel, type Product, WAREHOUSES } from "@/lib/types"
import { Warehouse, Search, Download, AlertTriangle, CheckCircle, XCircle } from "lucide-react"

export default function Inventory() {
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [filterWarehouse, setFilterWarehouse] = useState<string>("all")
  const [filterStatus, setFilterStatus] = useState<string>("all")

  useEffect(() => {
    const loadData = () => {
      setStockLevels(calculateStockLevels())
      setProducts(getProducts())
    }
    loadData()
  }, [])

  const filteredStockLevels = stockLevels.filter((stock) => {
    const matchesSearch =
      !searchTerm ||
      stock.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stock.productCode.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesWarehouse = filterWarehouse === "all" || stock.warehouse === filterWarehouse

    const hasExpiredBatches = stock.batches.some((batch) => batch.status === "vencido")
    const hasExpiringSoon = stock.batches.some((batch) => batch.status === "proximo_vencimento")

    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "vencido" && hasExpiredBatches) ||
      (filterStatus === "proximo_vencimento" && hasExpiringSoon) ||
      (filterStatus === "seguro" && !hasExpiredBatches && !hasExpiringSoon)

    return matchesSearch && matchesWarehouse && matchesStatus
  })

  const handleExport = () => {
    const exportData = filteredStockLevels.flatMap((stock) =>
      stock.batches.map((batch) => ({
        "Código do Produto": stock.productCode,
        "Nome do Produto": stock.productName,
        Depósito: stock.warehouse,
        Lote: batch.batchNumber,
        Quantidade: batch.quantity,
        Unidade: stock.unit,
        "Data de Validade": batch.expirationDate,
        Status:
          batch.status === "seguro"
            ? "Seguro"
            : batch.status === "proximo_vencimento"
              ? "Próximo ao Vencimento"
              : "Vencido",
        "Data de Exportação": new Date().toLocaleDateString("pt-BR"),
      })),
    )

    exportToCSV(exportData, "inventario_completo")
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "seguro":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "proximo_vencimento":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "vencido":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "seguro":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800 border-green-300">
            Seguro
          </Badge>
        )
      case "proximo_vencimento":
        return (
          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
            Próximo ao Vencimento
          </Badge>
        )
      case "vencido":
        return <Badge variant="destructive">Vencido</Badge>
      default:
        return null
    }
  }

  // Calculate summary statistics
  const totalProducts = new Set(stockLevels.map((s) => s.productId)).size
  const totalStock = stockLevels.reduce((sum, stock) => sum + stock.totalQuantity, 0)
  const expiredBatches = stockLevels.reduce(
    (count, stock) => count + stock.batches.filter((batch) => batch.status === "vencido").length,
    0,
  )
  const expiringSoonBatches = stockLevels.reduce(
    (count, stock) => count + stock.batches.filter((batch) => batch.status === "proximo_vencimento").length,
    0,
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Warehouse className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Visão Geral do Inventário</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Produtos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">Produtos únicos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Estoque Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">Unidades totais</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Próximo ao Vencimento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{expiringSoonBatches}</div>
            <p className="text-xs text-muted-foreground">Lotes (≤30 dias)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Vencidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{expiredBatches}</div>
            <p className="text-xs text-muted-foreground">Lotes vencidos</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Export */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros e Exportação</CardTitle>
          <CardDescription>Filtre os dados do inventário e exporte relatórios</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filterWarehouse} onValueChange={setFilterWarehouse}>
              <SelectTrigger>
                <SelectValue placeholder="Depósito" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os depósitos</SelectItem>
                {WAREHOUSES.map((warehouse) => (
                  <SelectItem key={warehouse} value={warehouse}>
                    {warehouse}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="seguro">Seguro</SelectItem>
                <SelectItem value="proximo_vencimento">Próximo ao Vencimento</SelectItem>
                <SelectItem value="vencido">Vencido</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV
            </Button>

            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("")
                setFilterWarehouse("all")
                setFilterStatus("all")
              }}
            >
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Inventário Detalhado ({filteredStockLevels.length} registros)</CardTitle>
          <CardDescription>Visão completa do estoque por produto, depósito e lote</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Depósito</TableHead>
                  <TableHead>Lotes</TableHead>
                  <TableHead>Quantidade Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStockLevels.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      {searchTerm || filterWarehouse !== "all" || filterStatus !== "all"
                        ? "Nenhum produto encontrado com os filtros aplicados"
                        : "Nenhum produto em estoque"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStockLevels.map((stock) => {
                    const hasExpiredBatches = stock.batches.some((batch) => batch.status === "vencido")
                    const hasExpiringSoon = stock.batches.some((batch) => batch.status === "proximo_vencimento")

                    return (
                      <TableRow key={`${stock.productId}-${stock.warehouse}`}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{stock.productName}</p>
                            <p className="text-sm text-muted-foreground">{stock.productCode}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{stock.warehouse}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {stock.batches.map((batch) => (
                              <div key={batch.batchNumber} className="flex items-center gap-2 text-sm">
                                {getStatusIcon(batch.status)}
                                <span className="font-mono">{batch.batchNumber}</span>
                                <span className="text-muted-foreground">
                                  ({batch.quantity} {stock.unit})
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  Val: {new Date(batch.expirationDate).toLocaleDateString("pt-BR")}
                                </span>
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {stock.totalQuantity} {stock.unit}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {hasExpiredBatches && getStatusBadge("vencido")}
                            {hasExpiringSoon && getStatusBadge("proximo_vencimento")}
                            {!hasExpiredBatches && !hasExpiringSoon && getStatusBadge("seguro")}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
