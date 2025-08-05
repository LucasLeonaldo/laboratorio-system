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
import { useToast } from "@/hooks/use-toast"
import { Package, Plus, Search } from "lucide-react"

// Definindo os tipos diretamente no arquivo
interface Product {
  id: string
  name: string
  code: string
  category: string
  description?: string
  unit: "Cx" | "KG" | "Lts" | "G"
  createdAt: string
}

const CATEGORIES = ["Químicos", "Matéria-Prima", "Produtos Acabados", "Reagentes", "Solventes"] as const

const UNITS = [
  { value: "Cx", label: "Caixa (Cx)", icon: "📦" },
  { value: "KG", label: "Quilograma (KG)", icon: "⚖️" },
  { value: "Lts", label: "Litros (Lts)", icon: "🧪" },
  { value: "G", label: "Grama (G)", icon: "⚗️" },
] as const

// Funções de storage
function getProducts(): Product[] {
  if (typeof window === "undefined") return []
  try {
    const products = localStorage.getItem("inventory_products")
    return products ? JSON.parse(products) : []
  } catch (error) {
    console.error("Erro ao carregar produtos:", error)
    return []
  }
}

function saveProduct(product: Product): void {
  try {
    const products = getProducts()
    const existingIndex = products.findIndex((p) => p.id === product.id)

    if (existingIndex >= 0) {
      products[existingIndex] = product
    } else {
      products.push(product)
    }

    localStorage.setItem("inventory_products", JSON.stringify(products))
  } catch (error) {
    console.error("Erro ao salvar produto:", error)
  }
}

function isProductCodeUnique(code: string, excludeId?: string): boolean {
  const products = getProducts()
  return !products.some((p) => p.code === code && p.id !== excludeId)
}

function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substr(2, 5)
  return `${prefix}-${timestamp}-${random}`.toUpperCase()
}

export default function RegisterProduct() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    category: "",
    description: "",
    unit: "Cx" as "Cx" | "KG" | "Lts" | "G",
  })
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Carregar produtos quando o componente montar
  useEffect(() => {
    try {
      const loadedProducts = getProducts()
      setProducts(loadedProducts)
      setIsLoading(false)
    } catch (error) {
      console.error("Erro ao carregar produtos:", error)
      setIsLoading(false)
    }
  }, [])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}

    if (!formData.name.trim()) {
      newErrors.name = "Nome do produto é obrigatório"
    }

    if (!formData.code.trim()) {
      newErrors.code = "Código do produto é obrigatório"
    } else if (formData.code.length < 5 || formData.code.length > 7) {
      newErrors.code = "Código deve ter entre 5 e 7 dígitos"
    } else if (!/^\d+$/.test(formData.code)) {
      newErrors.code = "Código deve conter apenas números"
    } else if (!isProductCodeUnique(formData.code)) {
      newErrors.code = "Este código já está em uso"
    }

    if (!formData.category) {
      newErrors.category = "Categoria é obrigatória"
    }

    if (!formData.unit) {
      newErrors.unit = "Unidade é obrigatória"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    try {
      const newProduct: Product = {
        id: generateId("PROD"),
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        category: formData.category,
        description: formData.description.trim(),
        unit: formData.unit,
        createdAt: new Date().toISOString(),
      }

      saveProduct(newProduct)
      setProducts(getProducts())

      // Reset form
      setFormData({
        name: "",
        code: "",
        category: "",
        description: "",
        unit: "Cx",
      })
      setErrors({})

      toast({
        title: "Produto cadastrado com sucesso!",
        description: `${newProduct.name} (${newProduct.code}) foi adicionado ao sistema.`,
      })
    } catch (error) {
      console.error("Erro ao cadastrar produto:", error)
      toast({
        title: "Erro ao cadastrar produto",
        description: "Ocorreu um erro ao salvar o produto. Tente novamente.",
        variant: "destructive",
      })
    }
  }

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Package className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Cadastro de Produtos</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Registration Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Novo Produto
            </CardTitle>
            <CardDescription>Cadastre um novo produto no sistema de inventário</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Produto *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Solução Detergente"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="code">Código do Produto * (5-7 dígitos)</Label>
                <Input
                  id="code"
                  placeholder="Ex: 12345"
                  type="text"
                  value={formData.code}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "") // Remove não-dígitos
                    if (value.length <= 7) {
                      setFormData({ ...formData, code: value })
                    }
                  }}
                  className={errors.code ? "border-red-500" : ""}
                />
                {errors.code && <p className="text-sm text-red-500">{errors.code}</p>}
                <p className="text-xs text-muted-foreground">Digite apenas números entre 5 e 7 dígitos</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoria *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger className={errors.category ? "border-red-500" : ""}>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && <p className="text-sm text-red-500">{errors.category}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">Unidade *</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value: "Cx" | "KG" | "Lts" | "G") => setFormData({ ...formData, unit: value })}
                >
                  <SelectTrigger className={errors.unit ? "border-red-500" : ""}>
                    <SelectValue placeholder="Selecione a unidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        <div className="flex items-center gap-2">
                          <span>{unit.icon}</span>
                          <span>{unit.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.unit && <p className="text-sm text-red-500">{errors.unit}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição (Opcional)</Label>
                <Textarea
                  id="description"
                  placeholder="Descrição detalhada do produto..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Produto
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Products List */}
        <Card>
          <CardHeader>
            <CardTitle>Produtos Cadastrados ({products.length})</CardTitle>
            <CardDescription>Lista de todos os produtos no sistema</CardDescription>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Unidade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                        {searchTerm ? "Nenhum produto encontrado" : "Nenhum produto cadastrado ainda"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{product.code}</Badge>
                        </TableCell>
                        <TableCell>{product.category}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <span>{UNITS.find((u) => u.value === product.unit)?.icon}</span>
                            <span>{product.unit}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
