"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { type Product, type StockEntry, WAREHOUSES, UNITS } from "@/lib/types"
import { getProducts, saveStockEntry, generateId, saveStockMovement } from "@/lib/storage"
import { PackagePlus, Hash, MapPin } from "lucide-react"
import type { StockMovement } from "@/lib/types"

export default function AddStock() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [formData, setFormData] = useState({
    productId: "",
    batchNumber: "",
    manufacturingDate: "",
    expirationDate: "",
    quantity: "",
    warehouse: "",
  })
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  useEffect(() => {
    setProducts(getProducts())
  }, [])

  useEffect(() => {
    if (formData.productId) {
      const product = products.find((p) => p.id === formData.productId)
      setSelectedProduct(product || null)
    } else {
      setSelectedProduct(null)
    }
  }, [formData.productId, products])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}

    if (!formData.productId) {
      newErrors.productId = "Selecione um produto"
    }

    if (!formData.batchNumber.trim()) {
      newErrors.batchNumber = "Número do lote é obrigatório"
    }

    if (!formData.manufacturingDate) {
      newErrors.manufacturingDate = "Data de fabricação é obrigatória"
    }

    if (!formData.expirationDate) {
      newErrors.expirationDate = "Data de validade é obrigatória"
    } else if (new Date(formData.expirationDate) <= new Date(formData.manufacturingDate)) {
      newErrors.expirationDate = "Data de validade deve ser posterior à data de fabricação"
    }

    if (!formData.quantity || Number.parseFloat(formData.quantity) <= 0) {
      newErrors.quantity = "Quantidade deve ser maior que zero"
    }

    if (!formData.warehouse) {
      newErrors.warehouse = "Selecione um depósito"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm() || !selectedProduct) return

    const stockEntry: StockEntry = {
      id: generateId("STOCK"),
      productId: formData.productId,
      batchNumber: formData.batchNumber.trim().toUpperCase(),
      manufacturingDate: formData.manufacturingDate,
      expirationDate: formData.expirationDate,
      quantity: Number.parseFloat(formData.quantity),
      unit: selectedProduct.unit,
      warehouse: formData.warehouse,
      createdAt: new Date().toISOString(),
    }

    // Save stock entry
    saveStockEntry(stockEntry)

    // Criar movimentação de entrada para histórico (sem afetar cálculo)
    const entryMovement: StockMovement = {
      id: generateId("MOV"),
      type: "entrada",
      productId: formData.productId,
      batchNumber: formData.batchNumber.trim().toUpperCase(),
      quantity: Number.parseFloat(formData.quantity),
      toWarehouse: formData.warehouse,
      notes: "Entrada inicial de estoque",
      createdAt: new Date().toISOString(),
    }

    saveStockMovement(entryMovement)

    // Reset form
    setFormData({
      productId: "",
      batchNumber: "",
      manufacturingDate: "",
      expirationDate: "",
      quantity: "",
      warehouse: "",
    })
    setErrors({})

    toast({
      title: "Estoque adicionado com sucesso!",
      description: `${stockEntry.quantity} ${selectedProduct.unit} de ${selectedProduct.name} adicionados ao ${formData.warehouse}.`,
    })
  }

  const generateBatchNumber = () => {
    const year = new Date().getFullYear()
    const month = String(new Date().getMonth() + 1).padStart(2, "0")
    const random = Math.random().toString(36).substr(2, 3).toUpperCase()
    return `LOT-${year}${month}-${random}`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <PackagePlus className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Adicionar Estoque</h1>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Entrada de Estoque</CardTitle>
          <CardDescription>Adicione produtos ao inventário especificando lote, datas e quantidade</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Product Selection */}
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <h3 className="font-semibold flex items-center gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm">
                  1
                </span>
                Selecione o Produto
              </h3>

              <div className="space-y-2">
                <Label htmlFor="productId">Produto *</Label>
                <Select
                  value={formData.productId}
                  onValueChange={(value) => setFormData({ ...formData, productId: value })}
                >
                  <SelectTrigger className={errors.productId ? "border-red-500" : ""}>
                    <SelectValue placeholder="Selecione um produto cadastrado" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.code} - {product.name} ({product.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.productId && <p className="text-sm text-red-500">{errors.productId}</p>}
              </div>

              {selectedProduct && (
                <div className="p-3 bg-background border rounded-md">
                  <p className="text-sm text-muted-foreground">
                    <strong>Produto selecionado:</strong> {selectedProduct.name}
                    <br />
                    <strong>Categoria:</strong> {selectedProduct.category}
                    <br />
                    <strong>Unidade:</strong> {selectedProduct.unit}
                  </p>
                </div>
              )}
            </div>

            {/* Step 2: Batch Information */}
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <h3 className="font-semibold flex items-center gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm">
                  2
                </span>
                Informações do Lote
              </h3>

              <div className="space-y-2">
                <Label htmlFor="batchNumber">Número do Lote *</Label>
                <div className="flex gap-2">
                  <Input
                    id="batchNumber"
                    placeholder="Ex: LOT-2025-001"
                    value={formData.batchNumber}
                    onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value.toUpperCase() })}
                    className={errors.batchNumber ? "border-red-500" : ""}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFormData({ ...formData, batchNumber: generateBatchNumber() })}
                  >
                    <Hash className="h-4 w-4" />
                  </Button>
                </div>
                {errors.batchNumber && <p className="text-sm text-red-500">{errors.batchNumber}</p>}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="manufacturingDate">Data de Fabricação *</Label>
                  <Input
                    id="manufacturingDate"
                    type="date"
                    value={formData.manufacturingDate}
                    onChange={(e) => setFormData({ ...formData, manufacturingDate: e.target.value })}
                    className={errors.manufacturingDate ? "border-red-500" : ""}
                  />
                  {errors.manufacturingDate && <p className="text-sm text-red-500">{errors.manufacturingDate}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expirationDate">Data de Validade *</Label>
                  <Input
                    id="expirationDate"
                    type="date"
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className={errors.expirationDate ? "border-red-500" : ""}
                  />
                  {errors.expirationDate && <p className="text-sm text-red-500">{errors.expirationDate}</p>}
                </div>
              </div>
            </div>

            {/* Step 3: Quantity and Location */}
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <h3 className="font-semibold flex items-center gap-2">
                <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm">
                  3
                </span>
                Quantidade e Localização
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantidade * {selectedProduct && `(${selectedProduct.unit})`}</Label>
                  <Input
                    id="quantity"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Digite a quantidade"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className={errors.quantity ? "border-red-500" : ""}
                  />
                  {errors.quantity && <p className="text-sm text-red-500">{errors.quantity}</p>}
                  {selectedProduct && (
                    <p className="text-xs text-muted-foreground">
                      Unidade: {UNITS.find((u) => u.value === selectedProduct.unit)?.label}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="warehouse">Depósito *</Label>
                  <Select
                    value={formData.warehouse}
                    onValueChange={(value) => setFormData({ ...formData, warehouse: value })}
                  >
                    <SelectTrigger className={errors.warehouse ? "border-red-500" : ""}>
                      <SelectValue placeholder="Selecione o depósito" />
                    </SelectTrigger>
                    <SelectContent>
                      {WAREHOUSES.map((warehouse) => (
                        <SelectItem key={warehouse} value={warehouse}>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            {warehouse}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.warehouse && <p className="text-sm text-red-500">{errors.warehouse}</p>}
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg">
              <PackagePlus className="h-4 w-4 mr-2" />
              Adicionar ao Estoque
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
