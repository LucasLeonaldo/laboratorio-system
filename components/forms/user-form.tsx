"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import {
    generateEmployeeId,
    generatePassword,
    isUsernameUnique,
    isEmailUnique,
    isEmployeeIdUnique,
    saveUser,
    setUserPassword,
    sendWelcomeEmail,
    getCurrentUser,
    logActivity,
} from "@/lib/auth"
import type { User, UserRole } from "@/lib/types"
import { USER_ROLES, DEPARTMENTS } from "@/lib/types"
import {
    UserIcon,
    Mail,
    Building,
    Shield,
    Key,
    AlertCircle,
    CheckCircle,
    RefreshCw,
    Copy,
    Eye,
    EyeOff,
} from "lucide-react"

interface UserFormProps {
    user?: User | null
    onSuccess?: (user: User) => void
    onCancel?: () => void
    mode?: "create" | "edit"
}

export function UserForm({ user, onSuccess, onCancel, mode = "create" }: UserFormProps) {
    const { toast } = useToast()
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [generatedPassword, setGeneratedPassword] = useState("")
    const [formData, setFormData] = useState({
        employeeId: "",
        username: "",
        email: "",
        name: "",
        role: "analista_i" as UserRole,
        department: "",
        notes: "",
    })
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [validations, setValidations] = useState({
        employeeId: { isValid: false, message: "" },
        username: { isValid: false, message: "" },
        email: { isValid: false, message: "" },
    })

    // Inicializar formulário
    useEffect(() => {
        if (mode === "edit" && user) {
            setFormData({
                employeeId: user.employeeId,
                username: user.username,
                email: user.email,
                name: user.name,
                role: user.role,
                department: user.department,
                notes: "",
            })
        } else {
            // Gerar ID do colaborador automaticamente para novos usuários
            setFormData((prev) => ({
                ...prev,
                employeeId: generateEmployeeId(),
            }))
        }
    }, [user, mode])

    // Validações em tempo real
    useEffect(() => {
        validateField("employeeId", formData.employeeId)
    }, [formData.employeeId])

    useEffect(() => {
        validateField("username", formData.username)
    }, [formData.username])

    useEffect(() => {
        validateField("email", formData.email)
    }, [formData.email])

    const validateField = (field: string, value: string) => {
        const newValidations = { ...validations }

        switch (field) {
            case "employeeId":
                if (!value.trim()) {
                    newValidations.employeeId = { isValid: false, message: "ID do colaborador é obrigatório" }
                } else if (value.length < 6) {
                    newValidations.employeeId = { isValid: false, message: "ID deve ter pelo menos 6 caracteres" }
                } else if (!isEmployeeIdUnique(value, user?.id)) {
                    newValidations.employeeId = { isValid: false, message: "Este ID já está em uso" }
                } else {
                    newValidations.employeeId = { isValid: true, message: "ID disponível" }
                }
                break

            case "username":
                if (!value.trim()) {
                    newValidations.username = { isValid: false, message: "Nome de usuário é obrigatório" }
                } else if (value.length < 3) {
                    newValidations.username = { isValid: false, message: "Mínimo 3 caracteres" }
                } else if (!/^[a-zA-Z0-9._-]+$/.test(value)) {
                    newValidations.username = { isValid: false, message: "Apenas letras, números, . _ -" }
                } else if (!isUsernameUnique(value, user?.id)) {
                    newValidations.username = { isValid: false, message: "Nome de usuário já existe" }
                } else {
                    newValidations.username = { isValid: true, message: "Nome disponível" }
                }
                break

            case "email":
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
                if (!value.trim()) {
                    newValidations.email = { isValid: false, message: "Email é obrigatório" }
                } else if (!emailRegex.test(value)) {
                    newValidations.email = { isValid: false, message: "Email inválido" }
                } else if (!isEmailUnique(value, user?.id)) {
                    newValidations.email = { isValid: false, message: "Email já está em uso" }
                } else {
                    newValidations.email = { isValid: true, message: "Email válido" }
                }
                break
        }

        setValidations(newValidations)
    }

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {}

        if (!validations.employeeId.isValid) {
            newErrors.employeeId = validations.employeeId.message
        }

        if (!validations.username.isValid) {
            newErrors.username = validations.username.message
        }

        if (!validations.email.isValid) {
            newErrors.email = validations.email.message
        }

        if (!formData.name.trim()) {
            newErrors.name = "Nome completo é obrigatório"
        } else if (formData.name.trim().length < 2) {
            newErrors.name = "Nome deve ter pelo menos 2 caracteres"
        }

        if (!formData.department) {
            newErrors.department = "Departamento é obrigatório"
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleGeneratePassword = () => {
        const password = generatePassword()
        setGeneratedPassword(password)
        toast({
            title: "Senha gerada!",
            description: "Nova senha gerada com segurança",
        })
    }

    const handleCopyPassword = () => {
        if (generatedPassword) {
            navigator.clipboard.writeText(generatedPassword)
            toast({
                title: "Senha copiada!",
                description: "Senha copiada para a área de transferência",
            })
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!validateForm()) {
            toast({
                title: "Erro de validação",
                description: "Corrija os erros antes de continuar",
                variant: "destructive",
            })
            return
        }

        setIsLoading(true)

        try {
            const currentUser = getCurrentUser()
            if (!currentUser) throw new Error("Usuário não autenticado")

            const userData: User = {
                id: user?.id || `USER-${Date.now()}`,
                employeeId: formData.employeeId.trim(),
                username: formData.username.trim(),
                email: formData.email.trim(),
                name: formData.name.trim(),
                role: formData.role,
                department: formData.department,
                isActive: user?.isActive ?? true,
                createdAt: user?.createdAt || new Date().toISOString(),
                createdBy: user?.createdBy || currentUser.id,
                lastLogin: user?.lastLogin,
            }

            // Salvar usuário
            saveUser(userData)

            // Para novos usuários, definir senha e enviar email
            if (mode === "create") {
                const password = generatedPassword || generatePassword()
                setUserPassword(userData.username, password)

                try {
                    await sendWelcomeEmail(userData, password)
                    toast({
                        title: "Usuário criado com sucesso!",
                        description: `Credenciais enviadas para ${userData.email}`,
                    })
                } catch (emailError) {
                    toast({
                        title: "Usuário criado!",
                        description: `Senha: ${password} (anote esta senha)`,
                    })
                }

                logActivity(currentUser.id, "create_user", "admin", `Usuário ${userData.username} criado`)
            } else {
                toast({
                    title: "Usuário atualizado!",
                    description: `${userData.name} foi atualizado com sucesso`,
                })

                logActivity(currentUser.id, "edit_user", "admin", `Usuário ${userData.username} editado`)
            }

            onSuccess?.(userData)
        } catch (error) {
            console.error("Erro ao salvar usuário:", error)
            toast({
                title: "Erro ao salvar",
                description: "Ocorreu um erro ao salvar o usuário",
                variant: "destructive",
            })
        } finally {
            setIsLoading(false)
        }
    }

    const getValidationIcon = (field: keyof typeof validations) => {
        const validation = validations[field]
        if (!formData[field]) return null

        return validation.isValid ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
        ) : (
            <AlertCircle className="h-4 w-4 text-red-500" />
        )
    }

    const getValidationMessage = (field: keyof typeof validations) => {
        const validation = validations[field]
        if (!formData[field]) return null

        return <p className={`text-xs ${validation.isValid ? "text-green-600" : "text-red-500"}`}>{validation.message}</p>
    }

    const roleInfo = USER_ROLES.find((r) => r.value === formData.role)

    return (
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <UserIcon className="h-5 w-5" />
                    {mode === "create" ? "Criar Novo Usuário" : "Editar Usuário"}
                </CardTitle>
                <CardDescription>
                    {mode === "create"
                        ? "Preencha os dados para criar um novo usuário no sistema"
                        : "Atualize as informações do usuário selecionado"}
                </CardDescription>
            </CardHeader>

            <CardContent>
                <form onSubmit={handleSubmit}>
                    <Tabs defaultValue="basic" className="space-y-6">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="basic">Dados Básicos</TabsTrigger>
                            <TabsTrigger value="access">Acesso & Permissões</TabsTrigger>
                            <TabsTrigger value="security">Segurança</TabsTrigger>
                        </TabsList>

                        {/* Dados Básicos */}
                        <TabsContent value="basic" className="space-y-6">
                            <div className="grid gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="employeeId">ID do Colaborador *</Label>
                                    <div className="relative">
                                        <Input
                                            id="employeeId"
                                            value={formData.employeeId}
                                            onChange={(e) => setFormData({ ...formData, employeeId: e.target.value.toUpperCase() })}
                                            className={`pr-8 ${errors.employeeId ? "border-red-500" : validations.employeeId.isValid ? "border-green-500" : ""}`}
                                            placeholder="EMP123456ABC"
                                        />
                                        <div className="absolute right-2 top-1/2 -translate-y-1/2">{getValidationIcon("employeeId")}</div>
                                    </div>
                                    {getValidationMessage("employeeId")}
                                    {errors.employeeId && <p className="text-sm text-red-500">{errors.employeeId}</p>}
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setFormData({ ...formData, employeeId: generateEmployeeId() })}
                                        >
                                            <RefreshCw className="h-3 w-3 mr-1" />
                                            Gerar Novo
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="name">Nome Completo *</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className={errors.name ? "border-red-500" : ""}
                                        placeholder="João Silva Santos"
                                    />
                                    {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="username">Nome de Usuário *</Label>
                                    <div className="relative">
                                        <Input
                                            id="username"
                                            value={formData.username}
                                            onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
                                            className={`pr-8 ${errors.username ? "border-red-500" : validations.username.isValid ? "border-green-500" : ""}`}
                                            placeholder="joao.silva"
                                        />
                                        <div className="absolute right-2 top-1/2 -translate-y-1/2">{getValidationIcon("username")}</div>
                                    </div>
                                    {getValidationMessage("username")}
                                    {errors.username && <p className="text-sm text-red-500">{errors.username}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email">Email *</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                                            className={`pl-10 pr-8 ${errors.email ? "border-red-500" : validations.email.isValid ? "border-green-500" : ""}`}
                                            placeholder="joao.silva@empresa.com"
                                        />
                                        <div className="absolute right-2 top-1/2 -translate-y-1/2">{getValidationIcon("email")}</div>
                                    </div>
                                    {getValidationMessage("email")}
                                    {errors.email && <p className="text-sm text-red-500">{errors.email}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="department">Departamento *</Label>
                                    <div className="relative">
                                        <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Select
                                            value={formData.department}
                                            onValueChange={(value) => setFormData({ ...formData, department: value })}
                                        >
                                            <SelectTrigger className={`pl-10 ${errors.department ? "border-red-500" : ""}`}>
                                                <SelectValue placeholder="Selecione o departamento" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {DEPARTMENTS.map((dept) => (
                                                    <SelectItem key={dept} value={dept}>
                                                        {dept}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {errors.department && <p className="text-sm text-red-500">{errors.department}</p>}
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="notes">Observações (Opcional)</Label>
                                    <Textarea
                                        id="notes"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        placeholder="Informações adicionais sobre o usuário..."
                                        rows={3}
                                    />
                                </div>
                            </div>
                        </TabsContent>

                        {/* Acesso & Permissões */}
                        <TabsContent value="access" className="space-y-6">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="role">Função/Cargo *</Label>
                                    <div className="relative">
                                        <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Select
                                            value={formData.role}
                                            onValueChange={(value: UserRole) => setFormData({ ...formData, role: value })}
                                        >
                                            <SelectTrigger className="pl-10">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {USER_ROLES.map((role) => (
                                                    <SelectItem key={role.value} value={role.value}>
                                                        <div className="flex items-center gap-2">
                                                            <Badge className={role.color} variant="outline">
                                                                {role.label}
                                                            </Badge>
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {roleInfo && (
                                    <Alert>
                                        <Shield className="h-4 w-4" />
                                        <AlertDescription>
                                            <strong>Função selecionada:</strong> {roleInfo.label}
                                            <br />
                                            <span className="text-sm text-muted-foreground">
                                                Esta função determina as permissões e módulos que o usuário poderá acessar no sistema.
                                            </span>
                                        </AlertDescription>
                                    </Alert>
                                )}

                                {/* Preview de Permissões */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm">Permissões da Função</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid gap-2 text-sm">
                                            {formData.role === "admin" && (
                                                <div className="space-y-1">
                                                    <Badge variant="destructive">Acesso Total</Badge>
                                                    <p className="text-muted-foreground">Acesso completo a todos os módulos e funcionalidades</p>
                                                </div>
                                            )}
                                            {formData.role === "supervisor" && (
                                                <div className="space-y-1">
                                                    <div className="flex gap-1 flex-wrap">
                                                        <Badge variant="outline">Dashboard</Badge>
                                                        <Badge variant="outline">Produtos</Badge>
                                                        <Badge variant="outline">Estoque</Badge>
                                                        <Badge variant="outline">Movimentações</Badge>
                                                        <Badge variant="outline">Relatórios</Badge>
                                                    </div>
                                                    <p className="text-muted-foreground">Pode criar, editar, excluir e exportar dados</p>
                                                </div>
                                            )}
                                            {(formData.role === "analista_i" || formData.role === "analista_ii") && (
                                                <div className="space-y-1">
                                                    <div className="flex gap-1 flex-wrap">
                                                        <Badge variant="outline">Dashboard</Badge>
                                                        <Badge variant="outline">Inventário</Badge>
                                                    </div>
                                                    <p className="text-muted-foreground">Acesso apenas para visualização</p>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>

                        {/* Segurança */}
                        <TabsContent value="security" className="space-y-6">
                            {mode === "create" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <Label>Senha do Usuário</Label>
                                            <p className="text-sm text-muted-foreground">
                                                Uma senha será gerada automaticamente e enviada por email
                                            </p>
                                        </div>
                                        <Button type="button" variant="outline" onClick={handleGeneratePassword}>
                                            <Key className="h-4 w-4 mr-2" />
                                            Gerar Senha
                                        </Button>
                                    </div>

                                    {generatedPassword && (
                                        <Alert>
                                            <Key className="h-4 w-4" />
                                            <AlertDescription>
                                                <div className="space-y-2">
                                                    <strong>Senha gerada:</strong>
                                                    <div className="flex items-center gap-2">
                                                        <Input
                                                            type={showPassword ? "text" : "password"}
                                                            value={generatedPassword}
                                                            readOnly
                                                            className="font-mono"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => setShowPassword(!showPassword)}
                                                        >
                                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                        </Button>
                                                        <Button type="button" variant="outline" size="sm" onClick={handleCopyPassword}>
                                                            <Copy className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        Esta senha será enviada por email para o usuário
                                                    </p>
                                                </div>
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            )}

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">Configurações de Segurança</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Status da Conta</p>
                                            <p className="text-sm text-muted-foreground">
                                                {mode === "create"
                                                    ? "Nova conta será criada como ativa"
                                                    : user?.isActive
                                                        ? "Conta ativa"
                                                        : "Conta inativa"}
                                            </p>
                                        </div>
                                        <Badge variant={mode === "create" || user?.isActive ? "default" : "secondary"}>
                                            {mode === "create" || user?.isActive ? "Ativa" : "Inativa"}
                                        </Badge>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">Primeiro Login</p>
                                            <p className="text-sm text-muted-foreground">
                                                {mode === "create" ? "Usuário precisará alterar senha no primeiro login" : "Configurado"}
                                            </p>
                                        </div>
                                        <Badge variant="outline">{mode === "create" ? "Obrigatório" : "Configurado"}</Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    {/* Botões de Ação */}
                    <div className="flex gap-4 pt-6 border-t">
                        <Button type="submit" disabled={isLoading} className="flex-1">
                            {isLoading ? (
                                <div className="flex items-center gap-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    {mode === "create" ? "Criando..." : "Salvando..."}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <UserIcon className="h-4 w-4" />
                                    {mode === "create" ? "Criar Usuário" : "Salvar Alterações"}
                                </div>
                            )}
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isLoading}
                            className="flex-1 bg-transparent"
                        >
                            Cancelar
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}
