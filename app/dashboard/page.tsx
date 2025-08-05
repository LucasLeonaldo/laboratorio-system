"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AuthGuard } from "@/components/auth-guard"
import { getUsers, getActivityLogs, getLoginAttempts } from "@/lib/auth"
import { getProducts, getStockMovements } from "@/lib/storage"
import type { ActivityLog } from "@/lib/types"
import {
  Shield,
  Users,
  Activity,
  AlertTriangle,
  TrendingUp,
  Package,
  Calendar,
  UserCheck,
  UserX,
  Database,
  BarChart3,
} from "lucide-react"

interface SystemStats {
  users: {
    total: number
    active: number
    inactive: number
    byRole: { [key: string]: number }
    newThisMonth: number
  }
  activities: {
    total: number
    last24h: number
    last7days: number
    byModule: { [key: string]: number }
  }
  logins: {
    successful: number
    failed: number
    uniqueUsers: number
    last24h: { successful: number; failed: number }
  }
  inventory: {
    totalProducts: number
    totalMovements: number
    recentMovements: number
  }
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<SystemStats>({
    users: { total: 0, active: 0, inactive: 0, byRole: {}, newThisMonth: 0 },
    activities: { total: 0, last24h: 0, last7days: 0, byModule: {} },
    logins: { successful: 0, failed: 0, uniqueUsers: 0, last24h: { successful: 0, failed: 0 } },
    inventory: { totalProducts: 0, totalMovements: 0, recentMovements: 0 },
  })
  const [recentActivities, setRecentActivities] = useState<ActivityLog[]>([])
  const [recentLogins, setRecentLogins] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = () => {
    try {
      const users = getUsers()
      const activities = getActivityLogs()
      const loginAttempts = getLoginAttempts()
      const products = getProducts()
      const movements = getStockMovements()

      // Calcular estatísticas de usuários
      const activeUsers = users.filter((u) => u.isActive).length
      const usersByRole = users.reduce(
        (acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1
          return acc
        },
        {} as { [key: string]: number },
      )

      const thisMonth = new Date()
      thisMonth.setDate(1)
      const newUsersThisMonth = users.filter((u) => new Date(u.createdAt) >= thisMonth).length

      // Calcular estatísticas de atividades
      const now = Date.now()
      const last24h = activities.filter((a) => new Date(a.timestamp).getTime() > now - 24 * 60 * 60 * 1000).length
      const last7days = activities.filter((a) => new Date(a.timestamp).getTime() > now - 7 * 24 * 60 * 60 * 1000).length

      const activitiesByModule = activities.reduce(
        (acc, activity) => {
          acc[activity.module] = (acc[activity.module] || 0) + 1
          return acc
        },
        {} as { [key: string]: number },
      )

      // Calcular estatísticas de login
      const successfulLogins = loginAttempts.filter((a) => a.success).length
      const failedLogins = loginAttempts.filter((a) => !a.success).length
      const uniqueUsers = new Set(loginAttempts.filter((a) => a.success).map((a) => a.username)).size

      const last24hLogins = loginAttempts.filter((a) => new Date(a.timestamp).getTime() > now - 24 * 60 * 60 * 1000)
      const last24hSuccessful = last24hLogins.filter((a) => a.success).length
      const last24hFailed = last24hLogins.filter((a) => !a.success).length

      // Calcular estatísticas de inventário
      const recentMovements = movements.filter(
        (m) => new Date(m.createdAt).getTime() > now - 7 * 24 * 60 * 60 * 1000,
      ).length

      setStats({
        users: {
          total: users.length,
          active: activeUsers,
          inactive: users.length - activeUsers,
          byRole: usersByRole,
          newThisMonth: newUsersThisMonth,
        },
        activities: {
          total: activities.length,
          last24h,
          last7days,
          byModule: activitiesByModule,
        },
        logins: {
          successful: successfulLogins,
          failed: failedLogins,
          uniqueUsers,
          last24h: { successful: last24hSuccessful, failed: last24hFailed },
        },
        inventory: {
          totalProducts: products.length,
          totalMovements: movements.length,
          recentMovements,
        },
      })

      setRecentActivities(activities.slice(-10).reverse())
      setRecentLogins(loginAttempts.slice(-10).reverse())
    } catch (error) {
      console.error("Erro ao carregar dados do dashboard:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <AuthGuard requiredRoles={["admin"]}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando dashboard...</p>
          </div>
        </div>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard requiredRoles={["admin"]}>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Dashboard Administrativo</h1>
        </div>

        {/* Cards de Estatísticas Principais */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.users.active}</div>
              <p className="text-xs text-muted-foreground">
                {stats.users.total} total • {stats.users.newThisMonth} novos este mês
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Atividades (24h)</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activities.last24h}</div>
              <p className="text-xs text-muted-foreground">{stats.activities.last7days} nos últimos 7 dias</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Logins (24h)</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.logins.last24h.successful}</div>
              <p className="text-xs text-muted-foreground">{stats.logins.last24h.failed} tentativas falharam</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Produtos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inventory.totalProducts}</div>
              <p className="text-xs text-muted-foreground">{stats.inventory.recentMovements} movimentações recentes</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs com Detalhes */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="activities">Atividades</TabsTrigger>
            <TabsTrigger value="security">Segurança</TabsTrigger>
          </TabsList>

          {/* Visão Geral */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Usuários por Função */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Usuários por Função
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(stats.users.byRole).map(([role, count]) => {
                      const roleLabels = {
                        admin: { label: "Administradores", color: "bg-red-100 text-red-800" },
                        supervisor: { label: "Supervisores", color: "bg-purple-100 text-purple-800" },
                        coordenador: { label: "Coordenadores", color: "bg-blue-100 text-blue-800" },
                        lider: { label: "Líderes", color: "bg-green-100 text-green-800" },
                        analista_iii: { label: "Analistas III", color: "bg-yellow-100 text-yellow-800" },
                        analista_ii: { label: "Analistas II", color: "bg-orange-100 text-orange-800" },
                        analista_i: { label: "Analistas I", color: "bg-gray-100 text-gray-800" },
                      }
                      const roleInfo = roleLabels[role as keyof typeof roleLabels] || {
                        label: role,
                        color: "bg-gray-100 text-gray-800",
                      }

                      return (
                        <div key={role} className="flex items-center justify-between">
                          <Badge className={roleInfo.color}>{roleInfo.label}</Badge>
                          <span className="font-semibold">{count}</span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Atividades por Módulo */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Atividades por Módulo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(stats.activities.byModule)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 6)
                      .map(([module, count]) => (
                        <div key={module} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-primary"></div>
                            <span className="capitalize">{module}</span>
                          </div>
                          <span className="font-semibold">{count}</span>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Estatísticas de Sistema */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Estatísticas do Sistema
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{stats.activities.total}</div>
                    <p className="text-sm text-muted-foreground">Total de Atividades</p>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{stats.logins.successful}</div>
                    <p className="text-sm text-muted-foreground">Logins Bem-sucedidos</p>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">{stats.inventory.totalMovements}</div>
                    <p className="text-sm text-muted-foreground">Movimentações de Estoque</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Usuários */}
          <TabsContent value="users" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Status dos Usuários</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <UserCheck className="h-5 w-5 text-green-500" />
                        <div>
                          <p className="font-medium">Usuários Ativos</p>
                          <p className="text-sm text-muted-foreground">Contas habilitadas no sistema</p>
                        </div>
                      </div>
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        {stats.users.active}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <UserX className="h-5 w-5 text-red-500" />
                        <div>
                          <p className="font-medium">Usuários Inativos</p>
                          <p className="text-sm text-muted-foreground">Contas desabilitadas</p>
                        </div>
                      </div>
                      <Badge variant="secondary">{stats.users.inactive}</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-blue-500" />
                        <div>
                          <p className="font-medium">Novos Este Mês</p>
                          <p className="text-sm text-muted-foreground">Usuários criados recentemente</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-blue-100 text-blue-800">
                        {stats.users.newThisMonth}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Ações Rápidas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full justify-start" asChild>
                    <a href="/admin/users">
                      <Users className="h-4 w-4 mr-2" />
                      Gerenciar Usuários
                    </a>
                  </Button>
                  <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                    <a href="/admin/logs">
                      <Activity className="h-4 w-4 mr-2" />
                      Ver Logs de Atividade
                    </a>
                  </Button>
                  <Button variant="outline" className="w-full justify-start bg-transparent">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Relatório de Segurança
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Atividades */}
          <TabsContent value="activities" className="space-y-6">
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
                  {recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <div>
                          <p className="font-medium">{activity.action}</p>
                          <p className="text-sm text-muted-foreground">
                            {activity.username} • {activity.module}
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
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Segurança */}
          <TabsContent value="security" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" />
                    Tentativas de Login
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentLogins.slice(0, 5).map((attempt) => (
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
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Estatísticas de Segurança</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Logins Bem-sucedidos</p>
                        <p className="text-sm text-muted-foreground">Total histórico</p>
                      </div>
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        {stats.logins.successful}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Tentativas Falharam</p>
                        <p className="text-sm text-muted-foreground">Total histórico</p>
                      </div>
                      <Badge variant="destructive">{stats.logins.failed}</Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Usuários Únicos</p>
                        <p className="text-sm text-muted-foreground">Que fizeram login</p>
                      </div>
                      <Badge variant="outline">{stats.logins.uniqueUsers}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AuthGuard>
  )
}
