"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AuthGuard } from "@/components/auth-guard"
import { getUsers, getActivityLogs, getLoginAttempts } from "@/lib/auth"
import type { User, ActivityLog, LoginAttempt } from "@/lib/types"
import { Shield, Users, Activity, AlertTriangle, TrendingUp } from "lucide-react"

export default function AdminDashboard() {
    const [users, setUsers] = useState<User[]>([])
    const [activities, setActivities] = useState<ActivityLog[]>([])
    const [loginAttempts, setLoginAttempts] = useState<LoginAttempt[]>([])
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        recentActivities: 0,
        failedLogins: 0,
        successfulLogins: 0,
    })

    useEffect(() => {
        const loadData = () => {
            const usersData = getUsers()
            const activitiesData = getActivityLogs()
            const attemptsData = getLoginAttempts()

            setUsers(usersData)
            setActivities(activitiesData)
            setLoginAttempts(attemptsData)

            // Calcular estatísticas
            const activeUsers = usersData.filter((u) => u.isActive).length
            const recentActivities = activitiesData.filter(
                (a) => new Date(a.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000,
            ).length

            const last24hAttempts = attemptsData.filter(
                (a) => new Date(a.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000,
            )

            setStats({
                totalUsers: usersData.length,
                activeUsers,
                inactiveUsers: usersData.length - activeUsers,
                recentActivities,
                failedLogins: last24hAttempts.filter((a) => !a.success).length,
                successfulLogins: last24hAttempts.filter((a) => a.success).length,
            })
        }

        loadData()
    }, [])

    return (
        <AuthGuard requiredRoles={["admin"]}>
            <div className="space-y-6">
                <div className="flex items-center gap-2">
                    <Shield className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold">Painel Administrativo</h1>
                </div>

                {/* Statistics Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalUsers}</div>
                            <div className="flex gap-2 mt-2">
                                <Badge variant="default" className="bg-green-100 text-green-800">
                                    {stats.activeUsers} ativos
                                </Badge>
                                <Badge variant="outline" className="bg-gray-100 text-gray-800">
                                    {stats.inactiveUsers} inativos
                                </Badge>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Atividades (24h)</CardTitle>
                            <Activity className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.recentActivities}</div>
                            <p className="text-xs text-muted-foreground">Ações realizadas nas últimas 24 horas</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Logins (24h)</CardTitle>
                            <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.successfulLogins}</div>
                            <div className="flex gap-2 mt-2">
                                <Badge variant="default" className="bg-green-100 text-green-800">
                                    {stats.successfulLogins} sucessos
                                </Badge>
                                <Badge variant="destructive">{stats.failedLogins} falhas</Badge>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Activities */}
                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Activity className="h-5 w-5" />
                                Atividades Recentes
                            </CardTitle>
                            <CardDescription>Últimas 10 ações realizadas no sistema</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {activities
                                    .slice(-10)
                                    .reverse()
                                    .map((activity) => (
                                        <div key={activity.id} className="flex items-center justify-between p-3 border rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-blue-500" />
                                                <div>
                                                    <p className="font-medium">{activity.action}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {activity.username} - {activity.module}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-muted-foreground">
                                                    {new Date(activity.timestamp).toLocaleDateString("pt-BR", {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                {activities.length === 0 && (
                                    <p className="text-center text-muted-foreground py-8">Nenhuma atividade registrada</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5" />
                                Tentativas de Login
                            </CardTitle>
                            <CardDescription>Últimas tentativas de acesso ao sistema</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {loginAttempts
                                    .slice(-10)
                                    .reverse()
                                    .map((attempt) => (
                                        <div key={attempt.id} className="flex items-center justify-between p-3 border rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full ${attempt.success ? "bg-green-500" : "bg-red-500"}`} />
                                                <div>
                                                    <p className="font-medium">{attempt.username}</p>
                                                    <p className="text-sm text-muted-foreground">{attempt.ipAddress}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Badge variant={attempt.success ? "default" : "destructive"}>
                                                    {attempt.success ? "Sucesso" : "Falha"}
                                                </Badge>
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    {new Date(attempt.timestamp).toLocaleDateString("pt-BR", {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                {loginAttempts.length === 0 && (
                                    <p className="text-center text-muted-foreground py-8">Nenhuma tentativa registrada</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Users by Role */}
                <Card>
                    <CardHeader>
                        <CardTitle>Usuários por Função</CardTitle>
                        <CardDescription>Distribuição de usuários por nível de acesso</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {["admin", "supervisor", "coordenador", "lider", "analista_iii", "analista_ii", "analista_i"].map(
                                (role) => {
                                    const count = users.filter((u) => u.role === role && u.isActive).length
                                    const roleInfo = {
                                        admin: { label: "Administradores", color: "bg-red-100 text-red-800" },
                                        supervisor: { label: "Supervisores", color: "bg-purple-100 text-purple-800" },
                                        coordenador: { label: "Coordenadores", color: "bg-blue-100 text-blue-800" },
                                        lider: { label: "Líderes", color: "bg-green-100 text-green-800" },
                                        analista_iii: { label: "Analistas III", color: "bg-yellow-100 text-yellow-800" },
                                        analista_ii: { label: "Analistas II", color: "bg-orange-100 text-orange-800" },
                                        analista_i: { label: "Analistas I", color: "bg-gray-100 text-gray-800" },
                                    }[role] || { label: role, color: "bg-gray-100 text-gray-800" }

                                    return (
                                        <div key={role} className="text-center p-4 border rounded-lg">
                                            <div className="text-2xl font-bold mb-2">{count}</div>
                                            <Badge className={roleInfo.color}>{roleInfo.label}</Badge>
                                        </div>
                                    )
                                },
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AuthGuard>
    )
}
