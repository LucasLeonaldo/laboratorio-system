"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AuthGuard } from "@/components/auth-guard"
import { getUsers, getActivityLogs, getLoginAttempts } from "@/lib/auth"
import { calculateStockLevels } from "@/lib/inventory-utils"
import { FileText, Download, Calendar, Users, Package, Activity, AlertTriangle } from "lucide-react"

export default function ReportsPage() {
    const [reportType, setReportType] = useState("users")
    const [dateRange, setDateRange] = useState("30")
    const [isGenerating, setIsGenerating] = useState(false)

    const generateReport = async (type: string) => {
        setIsGenerating(true)

        try {
            let data: any[] = []
            let filename = ""

            switch (type) {
                case "users":
                    data = getUsers().map((user) => ({
                        "ID Colaborador": user.employeeId,
                        Nome: user.name,
                        Usuário: user.username,
                        Email: user.email,
                        Função: user.role,
                        Departamento: user.department,
                        Status: user.isActive ? "Ativo" : "Inativo",
                        "Criado em": new Date(user.createdAt).toLocaleDateString("pt-BR"),
                        "Último Login": user.lastLogin ? new Date(user.lastLogin).toLocaleDateString("pt-BR") : "Nunca",
                    }))
                    filename = "relatorio_usuarios"
                    break

                case "activities":
                    const activities = getActivityLogs()
                    const daysAgo = Number.parseInt(dateRange)
                    const cutoffDate = new Date()
                    cutoffDate.setDate(cutoffDate.getDate() - daysAgo)

                    data = activities
                        .filter((a) => new Date(a.timestamp) >= cutoffDate)
                        .map((activity) => ({
                            "Data/Hora": new Date(activity.timestamp).toLocaleString("pt-BR"),
                            Usuário: activity.username,
                            Ação: activity.action,
                            Módulo: activity.module,
                            Detalhes: activity.details,
                        }))
                    filename = `relatorio_atividades_${dateRange}dias`
                    break

                case "inventory":
                    const stockLevels = calculateStockLevels()
                    data = stockLevels.flatMap((stock) =>
                        stock.batches.map((batch) => ({
                            "Código Produto": stock.productCode,
                            "Nome Produto": stock.productName,
                            Depósito: stock.warehouse,
                            Lote: batch.batchNumber,
                            Quantidade: batch.quantity,
                            Unidade: stock.unit,
                            Validade: new Date(batch.expirationDate).toLocaleDateString("pt-BR"),
                            Status:
                                batch.status === "seguro"
                                    ? "Seguro"
                                    : batch.status === "proximo_vencimento"
                                        ? "Próximo ao Vencimento"
                                        : "Vencido",
                        })),
                    )
                    filename = "relatorio_inventario"
                    break

                case "security":
                    const attempts = getLoginAttempts()
                    const securityDaysAgo = Number.parseInt(dateRange)
                    const securityCutoff = new Date()
                    securityCutoff.setDate(securityCutoff.getDate() - securityDaysAgo)

                    data = attempts
                        .filter((a) => new Date(a.timestamp) >= securityCutoff)
                        .map((attempt) => ({
                            "Data/Hora": new Date(attempt.timestamp).toLocaleString("pt-BR"),
                            Usuário: attempt.username,
                            IP: attempt.ipAddress,
                            Status: attempt.success ? "Sucesso" : "Falha",
                            "User Agent": attempt.userAgent,
                        }))
                    filename = `relatorio_seguranca_${dateRange}dias`
                    break
            }

            if (data.length === 0) {
                alert("Nenhum dado encontrado para o relatório selecionado")
                return
            }

            // Gerar CSV
            const headers = Object.keys(data[0])
            const csvContent = [
                headers.join(","),
                ...data.map((row) => headers.map((header) => `"${row[header] || ""}"`).join(",")),
            ].join("\n")

            // Download
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
            const link = document.createElement("a")
            const url = URL.createObjectURL(blob)
            link.setAttribute("href", url)
            link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`)
            link.style.visibility = "hidden"
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
        } catch (error) {
            console.error("Erro ao gerar relatório:", error)
            alert("Erro ao gerar relatório")
        } finally {
            setIsGenerating(false)
        }
    }

    return (
        <AuthGuard requiredRoles={["admin"]}>
            <div className="space-y-6">
                <div className="flex items-center gap-2">
                    <FileText className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold">Relatórios do Sistema</h1>
                </div>

                <Tabs defaultValue="generate" className="space-y-6">
                    <TabsList>
                        <TabsTrigger value="generate">Gerar Relatórios</TabsTrigger>
                        <TabsTrigger value="scheduled">Relatórios Agendados</TabsTrigger>
                    </TabsList>

                    <TabsContent value="generate" className="space-y-6">
                        {/* Gerador de Relatórios */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Gerador de Relatórios</CardTitle>
                                <CardDescription>Selecione o tipo de relatório e período para gerar</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-3">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Tipo de Relatório</label>
                                        <Select value={reportType} onValueChange={setReportType}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="users">Relatório de Usuários</SelectItem>
                                                <SelectItem value="activities">Log de Atividades</SelectItem>
                                                <SelectItem value="inventory">Relatório de Inventário</SelectItem>
                                                <SelectItem value="security">Relatório de Segurança</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Período</label>
                                        <Select value={dateRange} onValueChange={setDateRange}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="7">Últimos 7 dias</SelectItem>
                                                <SelectItem value="30">Últimos 30 dias</SelectItem>
                                                <SelectItem value="90">Últimos 90 dias</SelectItem>
                                                <SelectItem value="365">Último ano</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Ação</label>
                                        <Button onClick={() => generateReport(reportType)} disabled={isGenerating} className="w-full">
                                            {isGenerating ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                    Gerando...
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Download className="h-4 w-4" />
                                                    Gerar CSV
                                                </div>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Relatórios Disponíveis */}
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card
                                className="cursor-pointer hover:shadow-md transition-shadow"
                                onClick={() => {
                                    setReportType("users")
                                    generateReport("users")
                                }}
                            >
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Users className="h-5 w-5 text-blue-500" />
                                        Usuários
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Lista completa de usuários, funções e status</p>
                                    <Badge variant="outline" className="mt-2">
                                        {getUsers().length} registros
                                    </Badge>
                                </CardContent>
                            </Card>

                            <Card
                                className="cursor-pointer hover:shadow-md transition-shadow"
                                onClick={() => {
                                    setReportType("activities")
                                    generateReport("activities")
                                }}
                            >
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Activity className="h-5 w-5 text-green-500" />
                                        Atividades
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Log detalhado de todas as ações do sistema</p>
                                    <Badge variant="outline" className="mt-2">
                                        {getActivityLogs().length} registros
                                    </Badge>
                                </CardContent>
                            </Card>

                            <Card
                                className="cursor-pointer hover:shadow-md transition-shadow"
                                onClick={() => {
                                    setReportType("inventory")
                                    generateReport("inventory")
                                }}
                            >
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Package className="h-5 w-5 text-orange-500" />
                                        Inventário
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Relatório completo do estoque atual</p>
                                    <Badge variant="outline" className="mt-2">
                                        {calculateStockLevels().length} itens
                                    </Badge>
                                </CardContent>
                            </Card>

                            <Card
                                className="cursor-pointer hover:shadow-md transition-shadow"
                                onClick={() => {
                                    setReportType("security")
                                    generateReport("security")
                                }}
                            >
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <AlertTriangle className="h-5 w-5 text-red-500" />
                                        Segurança
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Tentativas de login e eventos de segurança</p>
                                    <Badge variant="outline" className="mt-2">
                                        {getLoginAttempts().length} eventos
                                    </Badge>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="scheduled" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Relatórios Agendados</CardTitle>
                                <CardDescription>Configure relatórios automáticos para serem enviados periodicamente</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-center py-8">
                                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                    <h3 className="text-lg font-semibold mb-2">Funcionalidade em Desenvolvimento</h3>
                                    <p className="text-muted-foreground mb-4">Em breve você poderá agendar relatórios automáticos</p>
                                    <Button variant="outline" disabled>
                                        <Calendar className="h-4 w-4 mr-2" />
                                        Agendar Relatório
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </AuthGuard>
    )
}
