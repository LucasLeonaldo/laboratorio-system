"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AuthGuard } from "@/components/auth-guard"
import { getActivityLogs, getLoginAttempts } from "@/lib/auth"
import type { ActivityLog, LoginAttempt } from "@/lib/types"
import { FileText, Search, Download, Activity, Shield } from "lucide-react"

export default function LogsPage() {
    const [activities, setActivities] = useState<ActivityLog[]>([])
    const [loginAttempts, setLoginAttempts] = useState<LoginAttempt[]>([])
    const [activeTab, setActiveTab] = useState<"activities" | "logins">("activities")
    const [searchTerm, setSearchTerm] = useState("")
    const [filterModule, setFilterModule] = useState<string>("all")
    const [filterAction, setFilterAction] = useState<string>("all")

    useEffect(() => {
        setActivities(getActivityLogs())
        setLoginAttempts(getLoginAttempts())
    }, [])

    const filteredActivities = activities.filter((activity) => {
        const matchesSearch =
            !searchTerm ||
            activity.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            activity.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
            activity.details.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesModule = filterModule === "all" || activity.module === filterModule
        const matchesAction = filterAction === "all" || activity.action === filterAction

        return matchesSearch && matchesModule && matchesAction
    })

    const filteredLoginAttempts = loginAttempts.filter((attempt) => {
        const matchesSearch =
            !searchTerm ||
            attempt.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            attempt.ipAddress.includes(searchTerm)

        return matchesSearch
    })

    const exportLogs = () => {
        const data = activeTab === "activities" ? filteredActivities : filteredLoginAttempts

        if (data.length === 0) return

        const headers = Object.keys(data[0])
        const csvContent = [
            headers.join(","),
            ...data.map((row) => headers.map((header) => `"${(row as any)[header] || ""}"`).join(",")),
        ].join("\n")

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const link = document.createElement("a")
        const url = URL.createObjectURL(blob)
        link.setAttribute("href", url)
        link.setAttribute("download", `${activeTab}_${new Date().toISOString().split("T")[0]}.csv`)
        link.style.visibility = "hidden"
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const getUniqueModules = () => {
        const modules = [...new Set(activities.map((a) => a.module))]
        return modules.sort()
    }

    const getUniqueActions = () => {
        const actions = [...new Set(activities.map((a) => a.action))]
        return actions.sort()
    }

    return (
        <AuthGuard requiredRoles={["admin"]}>
            <div className="space-y-6">
                <div className="flex items-center gap-2">
                    <FileText className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold">Logs do Sistema</h1>
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-2">
                    <Button
                        variant={activeTab === "activities" ? "default" : "outline"}
                        onClick={() => setActiveTab("activities")}
                        className="flex items-center gap-2"
                    >
                        <Activity className="h-4 w-4" />
                        Atividades ({activities.length})
                    </Button>
                    <Button
                        variant={activeTab === "logins" ? "default" : "outline"}
                        onClick={() => setActiveTab("logins")}
                        className="flex items-center gap-2"
                    >
                        <Shield className="h-4 w-4" />
                        Tentativas de Login ({loginAttempts.length})
                    </Button>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle>Filtros</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-5">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Buscar..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>

                            {activeTab === "activities" && (
                                <>
                                    <Select value={filterModule} onValueChange={setFilterModule}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Módulo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todos os módulos</SelectItem>
                                            {getUniqueModules().map((module) => (
                                                <SelectItem key={module} value={module}>
                                                    {module}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select value={filterAction} onValueChange={setFilterAction}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Ação" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todas as ações</SelectItem>
                                            {getUniqueActions().map((action) => (
                                                <SelectItem key={action} value={action}>
                                                    {action}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </>
                            )}

                            <Button variant="outline" onClick={exportLogs}>
                                <Download className="h-4 w-4 mr-2" />
                                Exportar CSV
                            </Button>

                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearchTerm("")
                                    setFilterModule("all")
                                    setFilterAction("all")
                                }}
                            >
                                Limpar Filtros
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Activities Table */}
                {activeTab === "activities" && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Log de Atividades ({filteredActivities.length})</CardTitle>
                            <CardDescription>Registro de todas as ações realizadas no sistema</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Data/Hora</TableHead>
                                            <TableHead>Usuário</TableHead>
                                            <TableHead>Ação</TableHead>
                                            <TableHead>Módulo</TableHead>
                                            <TableHead>Detalhes</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredActivities.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                                                    Nenhuma atividade encontrada
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredActivities
                                                .slice()
                                                .reverse()
                                                .map((activity) => (
                                                    <TableRow key={activity.id}>
                                                        <TableCell>
                                                            {new Date(activity.timestamp).toLocaleDateString("pt-BR", {
                                                                day: "2-digit",
                                                                month: "2-digit",
                                                                year: "numeric",
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                                second: "2-digit",
                                                            })}
                                                        </TableCell>
                                                        <TableCell>
                                                            <div>
                                                                <p className="font-medium">{activity.username}</p>
                                                                <p className="text-sm text-muted-foreground">{activity.userId}</p>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline">{activity.action}</Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="secondary">{activity.module}</Badge>
                                                        </TableCell>
                                                        <TableCell className="max-w-xs truncate">{activity.details}</TableCell>
                                                    </TableRow>
                                                ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Login Attempts Table */}
                {activeTab === "logins" && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Tentativas de Login ({filteredLoginAttempts.length})</CardTitle>
                            <CardDescription>Registro de todas as tentativas de acesso ao sistema</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Data/Hora</TableHead>
                                            <TableHead>Usuário</TableHead>
                                            <TableHead>IP</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>User Agent</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredLoginAttempts.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                                                    Nenhuma tentativa encontrada
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredLoginAttempts
                                                .slice()
                                                .reverse()
                                                .map((attempt) => (
                                                    <TableRow key={attempt.id}>
                                                        <TableCell>
                                                            {new Date(attempt.timestamp).toLocaleDateString("pt-BR", {
                                                                day: "2-digit",
                                                                month: "2-digit",
                                                                year: "numeric",
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                                second: "2-digit",
                                                            })}
                                                        </TableCell>
                                                        <TableCell>
                                                            <p className="font-medium">{attempt.username}</p>
                                                        </TableCell>
                                                        <TableCell>
                                                            <code className="text-sm">{attempt.ipAddress}</code>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={attempt.success ? "default" : "destructive"}>
                                                                {attempt.success ? "Sucesso" : "Falha"}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                                                            {attempt.userAgent}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AuthGuard>
    )
}
