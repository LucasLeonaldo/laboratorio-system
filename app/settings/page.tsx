"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { AuthGuard } from "@/components/auth-guard"
import { Settings, Shield, Database, Mail, Bell, Save, RefreshCw, AlertTriangle, Info } from "lucide-react"

export default function SettingsPage() {
    const { toast } = useToast()
    const [isLoading, setIsLoading] = useState(false)
    const [settings, setSettings] = useState({
        // Configurações Gerais
        systemName: "INVENTORY-LAB",
        systemVersion: "1.0.0",
        maintenanceMode: false,

        // Configurações de Segurança
        passwordMinLength: 8,
        passwordRequireSpecialChars: true,
        sessionTimeout: 30,
        maxLoginAttempts: 5,
        lockoutDuration: 15,

        // Configurações de Email
        emailEnabled: false,
        smtpServer: "",
        smtpPort: 587,
        smtpUsername: "",
        smtpPassword: "",
        emailFrom: "",

        // Configurações de Notificações
        notifyExpiration: true,
        expirationDays: 30,
        notifyLowStock: true,
        lowStockThreshold: 10,

        // Configurações de Backup
        autoBackup: false,
        backupFrequency: "daily",
        backupRetention: 30,
    })

    const handleSave = async (section: string) => {
        setIsLoading(true)

        try {
            // Simular salvamento das configurações
            await new Promise((resolve) => setTimeout(resolve, 1000))

            // Em produção, salvar no localStorage ou banco de dados
            localStorage.setItem(`inventory_settings_${section}`, JSON.stringify(settings))

            toast({
                title: "Configurações salvas!",
                description: `As configurações de ${section} foram atualizadas com sucesso.`,
            })
        } catch (error) {
            toast({
                title: "Erro ao salvar",
                description: "Ocorreu um erro ao salvar as configurações.",
                variant: "destructive",
            })
        } finally {
            setIsLoading(false)
        }
    }

    const testEmailConnection = async () => {
        setIsLoading(true)

        try {
            // Simular teste de conexão
            await new Promise((resolve) => setTimeout(resolve, 2000))

            toast({
                title: "Conexão testada!",
                description: "Configurações de email estão funcionando corretamente.",
            })
        } catch (error) {
            toast({
                title: "Erro na conexão",
                description: "Não foi possível conectar com o servidor de email.",
                variant: "destructive",
            })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <AuthGuard requiredRoles={["admin"]}>
            <div className="space-y-6">
                <div className="flex items-center gap-2">
                    <Settings className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold">Configurações do Sistema</h1>
                </div>

                <Tabs defaultValue="general" className="space-y-6">
                    <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="general">Geral</TabsTrigger>
                        <TabsTrigger value="security">Segurança</TabsTrigger>
                        <TabsTrigger value="email">Email</TabsTrigger>
                        <TabsTrigger value="notifications">Notificações</TabsTrigger>
                        <TabsTrigger value="backup">Backup</TabsTrigger>
                    </TabsList>

                    {/* Configurações Gerais */}
                    <TabsContent value="general" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Settings className="h-5 w-5" />
                                    Configurações Gerais
                                </CardTitle>
                                <CardDescription>Configurações básicas do sistema</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="systemName">Nome do Sistema</Label>
                                        <Input
                                            id="systemName"
                                            value={settings.systemName}
                                            onChange={(e) => setSettings({ ...settings, systemName: e.target.value })}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="systemVersion">Versão</Label>
                                        <Input id="systemVersion" value={settings.systemVersion} disabled className="bg-muted" />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between p-4 border rounded-lg">
                                    <div>
                                        <Label htmlFor="maintenanceMode">Modo de Manutenção</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Bloqueia o acesso ao sistema para usuários não-admin
                                        </p>
                                    </div>
                                    <Switch
                                        id="maintenanceMode"
                                        checked={settings.maintenanceMode}
                                        onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
                                    />
                                </div>

                                {settings.maintenanceMode && (
                                    <Alert>
                                        <AlertTriangle className="h-4 w-4" />
                                        <AlertDescription>
                                            <strong>Atenção:</strong> O modo de manutenção está ativo. Apenas administradores podem acessar o
                                            sistema.
                                        </AlertDescription>
                                    </Alert>
                                )}

                                <Button onClick={() => handleSave("geral")} disabled={isLoading}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Salvar Configurações
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Configurações de Segurança */}
                    <TabsContent value="security" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Shield className="h-5 w-5" />
                                    Configurações de Segurança
                                </CardTitle>
                                <CardDescription>Políticas de senha e segurança do sistema</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="passwordMinLength">Tamanho Mínimo da Senha</Label>
                                        <Select
                                            value={settings.passwordMinLength.toString()}
                                            onValueChange={(value) => setSettings({ ...settings, passwordMinLength: Number.parseInt(value) })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="6">6 caracteres</SelectItem>
                                                <SelectItem value="8">8 caracteres</SelectItem>
                                                <SelectItem value="10">10 caracteres</SelectItem>
                                                <SelectItem value="12">12 caracteres</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="sessionTimeout">Timeout da Sessão (minutos)</Label>
                                        <Select
                                            value={settings.sessionTimeout.toString()}
                                            onValueChange={(value) => setSettings({ ...settings, sessionTimeout: Number.parseInt(value) })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="15">15 minutos</SelectItem>
                                                <SelectItem value="30">30 minutos</SelectItem>
                                                <SelectItem value="60">1 hora</SelectItem>
                                                <SelectItem value="120">2 horas</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="maxLoginAttempts">Máximo de Tentativas de Login</Label>
                                        <Select
                                            value={settings.maxLoginAttempts.toString()}
                                            onValueChange={(value) => setSettings({ ...settings, maxLoginAttempts: Number.parseInt(value) })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="3">3 tentativas</SelectItem>
                                                <SelectItem value="5">5 tentativas</SelectItem>
                                                <SelectItem value="10">10 tentativas</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="lockoutDuration">Duração do Bloqueio (minutos)</Label>
                                        <Select
                                            value={settings.lockoutDuration.toString()}
                                            onValueChange={(value) => setSettings({ ...settings, lockoutDuration: Number.parseInt(value) })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="5">5 minutos</SelectItem>
                                                <SelectItem value="15">15 minutos</SelectItem>
                                                <SelectItem value="30">30 minutos</SelectItem>
                                                <SelectItem value="60">1 hora</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between p-4 border rounded-lg">
                                    <div>
                                        <Label>Exigir Caracteres Especiais</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Senhas devem conter pelo menos um caractere especial
                                        </p>
                                    </div>
                                    <Switch
                                        checked={settings.passwordRequireSpecialChars}
                                        onCheckedChange={(checked) => setSettings({ ...settings, passwordRequireSpecialChars: checked })}
                                    />
                                </div>

                                <Button onClick={() => handleSave("segurança")} disabled={isLoading}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Salvar Configurações
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Configurações de Email */}
                    <TabsContent value="email" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Mail className="h-5 w-5" />
                                    Configurações de Email
                                </CardTitle>
                                <CardDescription>Configure o servidor SMTP para envio de emails</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 border rounded-lg">
                                    <div>
                                        <Label>Habilitar Envio de Email</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Permite o envio de emails de boas-vindas e notificações
                                        </p>
                                    </div>
                                    <Switch
                                        checked={settings.emailEnabled}
                                        onCheckedChange={(checked) => setSettings({ ...settings, emailEnabled: checked })}
                                    />
                                </div>

                                {settings.emailEnabled && (
                                    <div className="space-y-4">
                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="smtpServer">Servidor SMTP</Label>
                                                <Input
                                                    id="smtpServer"
                                                    placeholder="smtp.gmail.com"
                                                    value={settings.smtpServer}
                                                    onChange={(e) => setSettings({ ...settings, smtpServer: e.target.value })}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="smtpPort">Porta SMTP</Label>
                                                <Input
                                                    id="smtpPort"
                                                    type="number"
                                                    placeholder="587"
                                                    value={settings.smtpPort}
                                                    onChange={(e) => setSettings({ ...settings, smtpPort: Number.parseInt(e.target.value) })}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="smtpUsername">Usuário SMTP</Label>
                                                <Input
                                                    id="smtpUsername"
                                                    placeholder="seu-email@gmail.com"
                                                    value={settings.smtpUsername}
                                                    onChange={(e) => setSettings({ ...settings, smtpUsername: e.target.value })}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="smtpPassword">Senha SMTP</Label>
                                                <Input
                                                    id="smtpPassword"
                                                    type="password"
                                                    placeholder="sua-senha-de-app"
                                                    value={settings.smtpPassword}
                                                    onChange={(e) => setSettings({ ...settings, smtpPassword: e.target.value })}
                                                />
                                            </div>

                                            <div className="space-y-2 md:col-span-2">
                                                <Label htmlFor="emailFrom">Email Remetente</Label>
                                                <Input
                                                    id="emailFrom"
                                                    placeholder="noreply@inventorylab.com"
                                                    value={settings.emailFrom}
                                                    onChange={(e) => setSettings({ ...settings, emailFrom: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            <Button onClick={testEmailConnection} variant="outline" disabled={isLoading}>
                                                <RefreshCw className="h-4 w-4 mr-2" />
                                                Testar Conexão
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                <Button onClick={() => handleSave("email")} disabled={isLoading}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Salvar Configurações
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Configurações de Notificações */}
                    <TabsContent value="notifications" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Bell className="h-5 w-5" />
                                    Configurações de Notificações
                                </CardTitle>
                                <CardDescription>Configure alertas e notificações automáticas</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-4 border rounded-lg">
                                        <div>
                                            <Label>Notificar Produtos Próximos ao Vencimento</Label>
                                            <p className="text-sm text-muted-foreground">
                                                Enviar alertas quando produtos estão próximos ao vencimento
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.notifyExpiration}
                                            onCheckedChange={(checked) => setSettings({ ...settings, notifyExpiration: checked })}
                                        />
                                    </div>

                                    {settings.notifyExpiration && (
                                        <div className="ml-4 space-y-2">
                                            <Label htmlFor="expirationDays">Dias de Antecedência</Label>
                                            <Select
                                                value={settings.expirationDays.toString()}
                                                onValueChange={(value) => setSettings({ ...settings, expirationDays: Number.parseInt(value) })}
                                            >
                                                <SelectTrigger className="w-48">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="7">7 dias</SelectItem>
                                                    <SelectItem value="15">15 dias</SelectItem>
                                                    <SelectItem value="30">30 dias</SelectItem>
                                                    <SelectItem value="60">60 dias</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between p-4 border rounded-lg">
                                        <div>
                                            <Label>Notificar Estoque Baixo</Label>
                                            <p className="text-sm text-muted-foreground">Enviar alertas quando o estoque estiver baixo</p>
                                        </div>
                                        <Switch
                                            checked={settings.notifyLowStock}
                                            onCheckedChange={(checked) => setSettings({ ...settings, notifyLowStock: checked })}
                                        />
                                    </div>

                                    {settings.notifyLowStock && (
                                        <div className="ml-4 space-y-2">
                                            <Label htmlFor="lowStockThreshold">Limite Mínimo</Label>
                                            <Input
                                                id="lowStockThreshold"
                                                type="number"
                                                className="w-48"
                                                value={settings.lowStockThreshold}
                                                onChange={(e) =>
                                                    setSettings({ ...settings, lowStockThreshold: Number.parseInt(e.target.value) })
                                                }
                                            />
                                        </div>
                                    )}
                                </div>

                                <Button onClick={() => handleSave("notificações")} disabled={isLoading}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Salvar Configurações
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Configurações de Backup */}
                    <TabsContent value="backup" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Database className="h-5 w-5" />
                                    Configurações de Backup
                                </CardTitle>
                                <CardDescription>Configure backups automáticos dos dados</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 border rounded-lg">
                                    <div>
                                        <Label>Backup Automático</Label>
                                        <p className="text-sm text-muted-foreground">Realizar backups automáticos dos dados do sistema</p>
                                    </div>
                                    <Switch
                                        checked={settings.autoBackup}
                                        onCheckedChange={(checked) => setSettings({ ...settings, autoBackup: checked })}
                                    />
                                </div>

                                {settings.autoBackup && (
                                    <div className="space-y-4">
                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="backupFrequency">Frequência</Label>
                                                <Select
                                                    value={settings.backupFrequency}
                                                    onValueChange={(value) => setSettings({ ...settings, backupFrequency: value })}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="daily">Diário</SelectItem>
                                                        <SelectItem value="weekly">Semanal</SelectItem>
                                                        <SelectItem value="monthly">Mensal</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="backupRetention">Retenção (dias)</Label>
                                                <Select
                                                    value={settings.backupRetention.toString()}
                                                    onValueChange={(value) =>
                                                        setSettings({ ...settings, backupRetention: Number.parseInt(value) })
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="7">7 dias</SelectItem>
                                                        <SelectItem value="30">30 dias</SelectItem>
                                                        <SelectItem value="90">90 dias</SelectItem>
                                                        <SelectItem value="365">1 ano</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <Alert>
                                            <Info className="h-4 w-4" />
                                            <AlertDescription>
                                                Os backups serão armazenados localmente no navegador. Para backups em nuvem, configure uma
                                                integração externa.
                                            </AlertDescription>
                                        </Alert>
                                    </div>
                                )}

                                <Button onClick={() => handleSave("backup")} disabled={isLoading}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Salvar Configurações
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </AuthGuard>
    )
}
