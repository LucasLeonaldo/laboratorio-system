export interface Product {
    id: string
    name: string
    code: string
    category: string
    description?: string
    unit: "Cx" | "KG" | "Lts" | "G"
    createdAt: string
}

export interface StockEntry {
    id: string
    productId: string
    batchNumber: string
    manufacturingDate: string
    expirationDate: string
    quantity: number
    unit: "Cx" | "KG" | "Lts" | "G"
    warehouse: string
    createdAt: string
}

export interface StockMovement {
    id: string
    type: "entrada" | "retirada" | "transferencia" | "reserva"
    productId: string
    batchNumber: string
    quantity: number
    fromWarehouse?: string
    toWarehouse?: string
    reservationId?: string
    notes?: string
    createdAt: string
}

export interface Reservation {
    id: string
    productId: string
    batchNumber: string
    quantity: number
    warehouse: string
    status: "ativa" | "utilizada" | "cancelada"
    createdAt: string
}

export interface StockLevel {
    productId: string
    productName: string
    productCode: string
    warehouse: string
    totalQuantity: number
    unit: string
    batches: {
        batchNumber: string
        quantity: number
        expirationDate: string
        status: "seguro" | "proximo_vencimento" | "vencido"
    }[]
}

// Tipos para autenticação
export interface User {
    id: string
    employeeId: string // Novo campo para ID do colaborador
    username: string
    email: string
    name: string
    role: UserRole
    department: string
    isActive: boolean
    lastLogin?: string
    createdAt: string
    createdBy: string
}

export type UserRole = "admin" | "supervisor" | "coordenador" | "lider" | "analista_iii" | "analista_ii" | "analista_i"

export interface Permission {
    module: string
    actions: string[]
}

export interface RolePermissions {
    role: UserRole
    permissions: Permission[]
}

export interface LoginAttempt {
    id: string
    username: string
    success: boolean
    ipAddress: string
    userAgent: string
    timestamp: string
}

export interface ActivityLog {
    id: string
    userId: string
    username: string
    action: string
    module: string
    details: string
    timestamp: string
}

export const WAREHOUSES = ["Laboratório", "Almoxarifado", "Indústria (COI)"] as const

export const CATEGORIES = ["Químicos", "Matéria-Prima", "Produtos Acabados", "Reagentes", "Solventes"] as const

export const UNITS = [
    { value: "Cx", label: "Caixa (Cx)", icon: "📦" },
    { value: "KG", label: "Quilograma (KG)", icon: "⚖️" },
    { value: "Lts", label: "Litros (Lts)", icon: "🧪" },
    { value: "G", label: "Grama (G)", icon: "⚗️" },
] as const

export const USER_ROLES = [
    { value: "admin", label: "Administrador", color: "bg-red-100 text-red-800 border-red-200" },
    { value: "supervisor", label: "Supervisor", color: "bg-purple-100 text-purple-800 border-purple-200" },
    { value: "coordenador", label: "Coordenador", color: "bg-blue-100 text-blue-800 border-blue-200" },
    { value: "lider", label: "Líder", color: "bg-green-100 text-green-800 border-green-200" },
    { value: "analista_iii", label: "Analista III", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    { value: "analista_ii", label: "Analista II", color: "bg-orange-100 text-orange-800 border-orange-200" },
    { value: "analista_i", label: "Analista I", color: "bg-gray-100 text-gray-800 border-gray-200" },
] as const

export const DEPARTMENTS = [
    "Laboratório de Controle de Qualidade",
    "Produção",
    "Almoxarifado",
    "Engenharia",
    "Administração",
    "Recursos Humanos",
    "Financeiro",
    "Compras",
    "Vendas",
    "Logística",
] as const
