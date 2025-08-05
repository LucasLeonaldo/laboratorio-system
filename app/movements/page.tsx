"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { type Product, type StockMovement, type Reservation, WAREHOUSES } from "@/lib/types"
import {
  getProducts,
  getStockMovements,
  saveStockMovement,
  getReservations,
  saveReservation,
  generateId,
} from "@/lib/storage"
import { calculateStockLevels, getAvailableStock } from "@/lib/inventory-utils"
import { ArrowUpDown, Plus, Search, Download } from "lucide-react"

export default function Movements() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [stockLevels, setStockLevels] = useState(calculateStockLevels())
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [filterWarehouse, setFilterWarehouse] = useState<string>("all")

  // Form states
  const [movementForm, setMovementForm] = useState({
    type: "entrada" as "entrada" | "retirada" | "transferencia", // Adicionado "entrada" de volta
    productId: "",
    batchNumber: "",
    quantity: "",
    fromWarehouse: "",
    toWarehouse: "",
    notes: "",
  })

  const [reservationForm, setReservationForm] = useState({
    productId: "",
    batchNumber: "",
    quantity: "",
    warehouse: "",
  })

  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  useEffect(() => {
    const loadData = () => {
      setProducts(getProducts())
      setMovements(getStockMovements())
      setReservations(getReservations())
      setStockLevels(calculateStockLevels())
    }
    loadData()
  }, [])

  const validateMovementForm = () => {
    const newErrors: { [key: string]: string } = {}

    if (!movementForm.productId) {
      newErrors.productId = "Selecione um produto"
    }

    if (!movementForm.batchNumber) {
      newErrors.batchNumber = "Selecione um lote"
    }

    if (!movementForm.quantity || Number.parseFloat(movementForm.quantity) <= 0) {
      newErrors.quantity = "Quantidade deve ser maior que zero"
    }

    if (movementForm.type === "retirada" && !movementForm.fromWarehouse) {
      newErrors.fromWarehouse = "Selecione o depósito de origem"
    }

    if (movementForm.type === "transferencia") {
      if (!movementForm.fromWarehouse) {
        newErrors.fromWarehouse = "Selecione o depósito de origem"
      }
      if (!movementForm.toWarehouse) {
        newErrors.toWarehouse = "Selecione o depósito de destino"
      }
      if (movementForm.fromWarehouse === movementForm.toWarehouse) {
        newErrors.toWarehouse = "Depósito de destino deve ser diferente do de origem"
      }
    }

    // Check available stock
    if (movementForm.productId && movementForm.batchNumber && movementForm.quantity) {
      const warehouse = movementForm.fromWarehouse
      const availableStock = getAvailableStock(movementForm.productId, warehouse, movementForm.batchNumber)
      const requestedQuantity = Number.parseFloat(movementForm.quantity)

      if (requestedQuantity > availableStock) {
        newErrors.quantity = `Estoque insuficiente. Disponível: ${availableStock}`
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleMovementSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateMovementForm()) return

    const movement: StockMovement = {
      id: generateId("MOV"),
      type: movementForm.type,
      productId: movementForm.productId,
      batchNumber: movementForm.batchNumber,
      quantity: Number.parseFloat(movementForm.quantity),
      fromWarehouse: movementForm.fromWarehouse || undefined,
      toWarehouse: movementForm.toWarehouse || undefined,
      notes: movementForm.notes || undefined,
      createdAt: new Date().toISOString(),
    }

    saveStockMovement(movement)
    setMovements(getStockMovements())
    setStockLevels(calculateStockLevels())

    // Reset form
    setMovementForm({
      type: "retirada",
      productId: "",
      batchNumber: "",
      quantity: "",
      fromWarehouse: "",
      toWarehouse: "",
      notes: "",
    })
    setErrors({})

    const product = products.find((p) => p.id === movement.productId)
    toast({
      title: "Movimentação registrada!",
      description: `${movement.type} de ${movement.quantity} ${product?.unit} de ${product?.name} realizada com sucesso.`,
    })
  }

  const handleReservationSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Similar validation and submission logic for reservations
    const reservation: Reservation = {
      id: generateId("RES"),
      productId: reservationForm.productId,
      batchNumber: reservationForm.batchNumber,
      quantity: Number.parseFloat(reservationForm.quantity),
      warehouse: reservationForm.warehouse,
      status: "ativa",
      createdAt: new Date().toISOString(),
    }

    saveReservation(reservation)
    setReservations(getReservations())

    // Reset form
    setReservationForm({
      productId: "",
      batchNumber: "",
      quantity: "",
      warehouse: "",
    })

    toast({
      title: "Reserva criada!",
      description: `Reserva ${reservation.id} criada com sucesso.`,
    })
  }

  const getProductBatches = (productId: string, warehouse?: string) => {
    return stockLevels
      .filter((stock) => stock.productId === productId && (!warehouse || stock.warehouse === warehouse))
      .flatMap((stock) => stock.batches)
      .filter((batch) => batch.quantity > 0)
  }

  const filteredMovements = movements.filter((movement) => {
    const product = products.find((p) => p.id === movement.productId)
    const matchesSearch =
      !searchTerm ||
      product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product?.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      movement.batchNumber.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesType = filterType === "all" || movement.type === filterType
    const matchesWarehouse =
      filterWarehouse === "all" ||
      movement.fromWarehouse === filterWarehouse ||
      movement.toWarehouse === filterWarehouse

    return matchesSearch && matchesType && matchesWarehouse
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ArrowUpDown className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Gerenciar Movimentações</h1>
      </div>

      <Tabs defaultValue="movements" className="space-y-6">
        <TabsList>
          <TabsTrigger value="movements">Movimentações</TabsTrigger>
          <TabsTrigger value="reservations">Reservas</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="movements" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Movement Form */}
            <Card>
              <CardHeader>
                <CardTitle>Nova Movimentação</CardTitle>
                <CardDescription>Registre retiradas ou transferências de estoque</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleMovementSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Tipo de Movimentação</Label>
                    <Select
                      value={movementForm.type}
                      onValueChange={(value: any) => setMovementForm({ ...movementForm, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="entrada">Entrada</SelectItem>
                        <SelectItem value="retirada">Retirada</SelectItem>
                        <SelectItem value="transferencia">Transferência</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="productId">Produto</Label>
                    <Select
                      value={movementForm.productId}
                      onValueChange={(value) => setMovementForm({ ...movementForm, productId: value, batchNumber: "" })}
                    >
                      <SelectTrigger className={errors.productId ? "border-red-500" : ""}>
                        <SelectValue placeholder="Selecione um produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.code} - {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.productId && <p className="text-sm text-red-500">{errors.productId}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fromWarehouse">Depósito de Origem</Label>
                    <Select
                      value={movementForm.fromWarehouse}
                      onValueChange={(value) =>
                        setMovementForm({ ...movementForm, fromWarehouse: value, batchNumber: "" })
                      }
                    >
                      <SelectTrigger className={errors.fromWarehouse ? "border-red-500" : ""}>
                        <SelectValue placeholder="Selecione o depósito" />
                      </SelectTrigger>
                      <SelectContent>
                        {WAREHOUSES.map((warehouse) => (
                          <SelectItem key={warehouse} value={warehouse}>
                            {warehouse}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.fromWarehouse && <p className="text-sm text-red-500">{errors.fromWarehouse}</p>}
                  </div>

                  {movementForm.type === "transferencia" && (
                    <div className="space-y-2">
                      <Label htmlFor="toWarehouse">Depósito de Destino</Label>
                      <Select
                        value={movementForm.toWarehouse}
                        onValueChange={(value) => setMovementForm({ ...movementForm, toWarehouse: value })}
                      >
                        <SelectTrigger className={errors.toWarehouse ? "border-red-500" : ""}>
                          <SelectValue placeholder="Selecione o depósito" />
                        </SelectTrigger>
                        <SelectContent>
                          {WAREHOUSES.map((warehouse) => (
                            <SelectItem key={warehouse} value={warehouse}>
                              {warehouse}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.toWarehouse && <p className="text-sm text-red-500">{errors.toWarehouse}</p>}
                    </div>
                  )}

                  {movementForm.productId && movementForm.fromWarehouse && (
                    <div className="space-y-2">
                      <Label htmlFor="batchNumber">Lote</Label>
                      <Select
                        value={movementForm.batchNumber}
                        onValueChange={(value) => setMovementForm({ ...movementForm, batchNumber: value })}
                      >
                        <SelectTrigger className={errors.batchNumber ? "border-red-500" : ""}>
                          <SelectValue placeholder="Selecione um lote" />
                        </SelectTrigger>
                        <SelectContent>
                          {getProductBatches(movementForm.productId, movementForm.fromWarehouse).map((batch) => (
                            <SelectItem key={batch.batchNumber} value={batch.batchNumber}>
                              {batch.batchNumber} - {batch.quantity} disponível
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.batchNumber && <p className="text-sm text-red-500">{errors.batchNumber}</p>}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantidade</Label>
                    <Input
                      id="quantity"
                      type="number"
                      step="0.01"
                      min="0"
                      value={movementForm.quantity}
                      onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })}
                      className={errors.quantity ? "border-red-500" : ""}
                    />
                    {errors.quantity && <p className="text-sm text-red-500">{errors.quantity}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Observações (Opcional)</Label>
                    <Textarea
                      id="notes"
                      value={movementForm.notes}
                      onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Registrar Movimentação
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Recent Movements */}
            <Card>
              <CardHeader>
                <CardTitle>Movimentações Recentes</CardTitle>
                <CardDescription>Últimas 10 movimentações registradas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {movements
                    .slice(-10)
                    .reverse()
                    .map((movement) => {
                      const product = products.find((p) => p.id === movement.productId)
                      return (
                        <div key={movement.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-2 h-2 rounded-full ${movement.type === "entrada"
                                ? "bg-green-500"
                                : movement.type === "retirada"
                                  ? "bg-red-500"
                                  : "bg-blue-500"
                                }`}
                            />
                            <div>
                              <p className="font-medium">
                                {movement.type === "entrada"
                                  ? "Entrada"
                                  : movement.type === "retirada"
                                    ? "Retirada"
                                    : "Transferência"}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {product?.name} - {movement.batchNumber}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">
                              {movement.quantity} {product?.unit}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(movement.createdAt).toLocaleDateString("pt-BR")}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="reservations" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Reservation Form */}
            <Card>
              <CardHeader>
                <CardTitle>Nova Reserva</CardTitle>
                <CardDescription>Reserve produtos para uso futuro</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleReservationSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="productId">Produto</Label>
                    <Select
                      value={reservationForm.productId}
                      onValueChange={(value) => setReservationForm({ ...reservationForm, productId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.code} - {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="warehouse">Depósito</Label>
                    <Select
                      value={reservationForm.warehouse}
                      onValueChange={(value) => setReservationForm({ ...reservationForm, warehouse: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o depósito" />
                      </SelectTrigger>
                      <SelectContent>
                        {WAREHOUSES.map((warehouse) => (
                          <SelectItem key={warehouse} value={warehouse}>
                            {warehouse}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantidade</Label>
                    <Input
                      id="quantity"
                      type="number"
                      step="0.01"
                      min="0"
                      value={reservationForm.quantity}
                      onChange={(e) => setReservationForm({ ...reservationForm, quantity: e.target.value })}
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Reserva
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Active Reservations */}
            <Card>
              <CardHeader>
                <CardTitle>Reservas Ativas</CardTitle>
                <CardDescription>Reservas pendentes de utilização</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reservations
                    .filter((r) => r.status === "ativa")
                    .map((reservation) => {
                      const product = products.find((p) => p.id === reservation.productId)
                      return (
                        <div key={reservation.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{reservation.id}</p>
                            <p className="text-sm text-muted-foreground">
                              {product?.name} - {reservation.warehouse}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">
                              {reservation.quantity} {product?.unit}
                            </p>
                            <Badge variant="outline">Ativa</Badge>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Filtros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="entrada">Entrada</SelectItem>
                    <SelectItem value="retirada">Retirada</SelectItem>
                    <SelectItem value="transferencia">Transferência</SelectItem>
                    <SelectItem value="reserva">Reserva</SelectItem>
                  </SelectContent>
                </Select>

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

                <Button
                  variant="outline"
                  onClick={() => {
                    // Export functionality
                    const csvData = filteredMovements.map((movement) => {
                      const product = products.find((p) => p.id === movement.productId)
                      return {
                        ID: movement.id,
                        Tipo: movement.type,
                        Produto: product?.name || "",
                        Código: product?.code || "",
                        Lote: movement.batchNumber,
                        Quantidade: movement.quantity,
                        Unidade: product?.unit || "",
                        "Depósito Origem": movement.fromWarehouse || "",
                        "Depósito Destino": movement.toWarehouse || "",
                        Data: new Date(movement.createdAt).toLocaleDateString("pt-BR"),
                        Observações: movement.notes || "",
                      }
                    })

                    // Simple CSV export
                    const headers = Object.keys(csvData[0] || {})
                    const csvContent = [
                      headers.join(","),
                      ...csvData.map((row) =>
                        headers.map((header) => `"${row[header as keyof typeof row] || ""}"`).join(","),
                      ),
                    ].join("\n")

                    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
                    const link = document.createElement("a")
                    const url = URL.createObjectURL(blob)
                    link.setAttribute("href", url)
                    link.setAttribute("download", "movimentacoes.csv")
                    link.style.visibility = "hidden"
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Movements Table */}
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Movimentações ({filteredMovements.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>Lote</TableHead>
                      <TableHead>Quantidade</TableHead>
                      <TableHead>Origem</TableHead>
                      <TableHead>Destino</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMovements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          Nenhuma movimentação encontrada
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMovements
                        .slice()
                        .reverse()
                        .map((movement) => {
                          const product = products.find((p) => p.id === movement.productId)
                          return (
                            <TableRow key={movement.id}>
                              <TableCell>
                                <Badge
                                  variant={
                                    movement.type === "entrada"
                                      ? "default"
                                      : movement.type === "retirada"
                                        ? "destructive"
                                        : movement.type === "transferencia"
                                          ? "secondary"
                                          : "outline"
                                  }
                                >
                                  {movement.type === "entrada"
                                    ? "Entrada"
                                    : movement.type === "retirada"
                                      ? "Retirada"
                                      : movement.type === "transferencia"
                                        ? "Transferência"
                                        : "Reserva"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium">{product?.name}</p>
                                  <p className="text-sm text-muted-foreground">{product?.code}</p>
                                </div>
                              </TableCell>
                              <TableCell>{movement.batchNumber}</TableCell>
                              <TableCell>
                                {movement.quantity} {product?.unit}
                              </TableCell>
                              <TableCell>{movement.fromWarehouse || "-"}</TableCell>
                              <TableCell>{movement.toWarehouse || "-"}</TableCell>
                              <TableCell>
                                {new Date(movement.createdAt).toLocaleDateString("pt-BR", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
