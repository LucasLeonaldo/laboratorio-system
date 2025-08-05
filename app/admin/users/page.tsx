"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { AuthGuard } from "@/components/auth-guard"
import {
    getUsers,
    saveUser,
    generatePassword,
    setUserPassword,
    sendWelcomeEmail,
    getCurrentUser,
    logActivity,
} from "@/lib/auth"
import type { User, UserRole } from "@/lib/types"
import { USER_ROLES } from "@/lib/types"
import { Users, Plus, Edit, Key, Search, UserCheck, UserX } from "lucide-react"
import { UserForm } from "@/components/forms/user-form"

export default function UsersManagement() {
    const { toast } = useToast()
    const [users, setUsers] = useState<User[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [filterRole, setFilterRole] = useState<string>("all")
    const [filterStatus, setFilterStatus] = useState<string>("all")
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [selectedUser, setSelectedUser] = useState<User | null>(null)
    const [errors, setErrors] = useState<{ [key: string]: string }>({})

    useEffect(() => {
        loadUsers()
    }, [])

    const loadUsers = () => {
        setUsers(getUsers())
    }

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {}

        if (!formData.username.trim()) {
            newErrors.username = "Nome de usuário é obrigatório"
        } else if (formData.username.length < 3) {
            newErrors.username = "Nome de usuário deve ter pelo menos 3 caracteres"
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email é obrigatório"
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Email inválido"
        }

        if (!formData.name.trim()) {
            newErrors.name = "Nome completo é obrigatório"
        }

        if (!formData.department) {
            newErrors.department = "Departamento é obrigatório"
        }

        // Verificar se username já existe (apenas na criação)
        if (!selectedUser) {
            const existingUser = users.find((u) => u.username === formData.username)
            if (existingUser) {
                newErrors.username = "Nome de usuário já existe"
            }
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleToggleUserStatus = (user: User) => {
        const currentUser = getCurrentUser()
        if (!currentUser) return

        const updatedUser = { ...user, isActive: !user.isActive }
        saveUser(updatedUser)
        logActivity(
            currentUser.id,
            updatedUser.isActive ? "activate_user" : "deactivate_user",
            "admin",
            `Usuário ${user.username} ${updatedUser.isActive ? "ativado" : "desativado"}`,
        )

        toast({
            title: `Usuário ${updatedUser.isActive ? "ativado" : "desativado"}!`,
            description: `${user.name} foi ${updatedUser.isActive ? "ativado" : "desativado"} com sucesso`,
        })

        loadUsers()
    }

    const handleResetPassword = async (user: User) => {
        const currentUser = getCurrentUser()
        if (!currentUser) return

        const newPassword = generatePassword()
        setUserPassword(user.username, newPassword)

        try {
            const emailSent = await sendWelcomeEmail(user, newPassword)

            if (emailSent) {
                toast({
                    title: "Senha redefinida!",
                    description: `Nova senha enviada para ${user.email}`,
                })
            } else {
                toast({
                    title: "Senha redefinida!",
                    description: `Nova senha: ${newPassword} (anote esta senha)`,
                })
            }

            logActivity(currentUser.id, "reset_password", "admin", `Senha do usuário ${user.username} redefinida`)
        } catch (error) {
            toast({
                title: "Erro ao redefinir senha",
                description: "Tente novamente",
                variant: "destructive",
            })
        }
    }

    const openEditDialog = (user: User) => {
        setSelectedUser(user)
        setIsEditDialogOpen(true)
    }

    const resetForm = () => {
        setSelectedUser(null)
    }

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            !searchTerm ||
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesRole = filterRole === "all" || user.role === filterRole
        const matchesStatus = filterStatus === "all" || (filterStatus === "active" ? user.isActive : !user.isActive)

        return matchesSearch && matchesRole && matchesStatus
    })

    const [formData, setFormData] = useState({
        username: "",
        email: "",
        name: "",
        role: "analista_i" as UserRole,
        department: "",
    })

    return (
        <AuthGuard requiredRoles={["admin"]}>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users className="h-6 w-6 text-primary" />
                        <h1 className="text-3xl font-bold">Gerenciar Usuários</h1>
                    </div>

                    <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                        <DialogTrigger asChild>
                            <Button
                                onClick={() => {
                                    resetForm()
                                    setIsCreateDialogOpen(true)
                                }}
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Novo Usuário
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>Criar Novo Usuário</DialogTitle>
                                <DialogDescription>
                                    Preencha os dados do novo usuário. Uma senha será gerada automaticamente.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4"></div>
                        </DialogContent>
                    </Dialog>
                </div>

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
                                    placeholder="Buscar usuários..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>

                            <Select value={filterRole} onValueChange={setFilterRole}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Função" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas as funções</SelectItem>
                                    {USER_ROLES.map((role) => (
                                        <SelectItem key={role.value} value={role.value}>
                                            {role.label}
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
                                    <SelectItem value="active">Ativos</SelectItem>
                                    <SelectItem value="inactive">Inativos</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearchTerm("")
                                    setFilterRole("all")
                                    setFilterStatus("all")
                                }}
                            >
                                Limpar Filtros
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Users Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Usuários ({filteredUsers.length})</CardTitle>
                        <CardDescription>Gerencie usuários e suas permissões</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Usuário</TableHead>
                                        <TableHead>Função</TableHead>
                                        <TableHead>Departamento</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Último Login</TableHead>
                                        <TableHead>Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredUsers.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                                Nenhum usuário encontrado
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredUsers.map((user) => {
                                            const roleInfo = USER_ROLES.find((r) => r.value === user.role)
                                            return (
                                                <TableRow key={user.id}>
                                                    <TableCell>
                                                        <div>
                                                            <p className="font-medium">{user.name}</p>
                                                            <p className="text-sm text-muted-foreground">
                                                                {user.username} • {user.email}
                                                            </p>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className={roleInfo?.color}>{roleInfo?.label}</Badge>
                                                    </TableCell>
                                                    <TableCell>{user.department}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={user.isActive ? "default" : "secondary"}>
                                                            {user.isActive ? "Ativo" : "Inativo"}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {user.lastLogin
                                                            ? new Date(user.lastLogin).toLocaleDateString("pt-BR", {
                                                                day: "2-digit",
                                                                month: "2-digit",
                                                                year: "numeric",
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            })
                                                            : "Nunca"}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex gap-2">
                                                            <Button variant="outline" size="sm" onClick={() => openEditDialog(user)}>
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="outline" size="sm" onClick={() => handleToggleUserStatus(user)}>
                                                                {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                                                            </Button>
                                                            <Button variant="outline" size="sm" onClick={() => handleResetPassword(user)}>
                                                                <Key className="h-4 w-4" />
                                                            </Button>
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

                {/* Edit Dialog */}
                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Editar Usuário</DialogTitle>
                            <DialogDescription>Atualize os dados do usuário selecionado.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4"></div>
                    </DialogContent>
                </Dialog>

                {/* Formulário de Usuário */}
                {(isCreateDialogOpen || isEditDialogOpen) && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                        <div className="bg-background rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                            <UserForm
                                user={selectedUser}
                                mode={isCreateDialogOpen ? "create" : "edit"}
                                onSuccess={(user) => {
                                    loadUsers()
                                    setIsCreateDialogOpen(false)
                                    setIsEditDialogOpen(false)
                                    setSelectedUser(null)
                                }}
                                onCancel={() => {
                                    setIsCreateDialogOpen(false)
                                    setIsEditDialogOpen(false)
                                    setSelectedUser(null)
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </AuthGuard>
    )
}
