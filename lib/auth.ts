import type { User, UserRole, LoginAttempt, ActivityLog } from "./types"

// Simulação de usuário logado (em produção seria JWT/session)
let currentUser: User | null = null

// Usuário admin padrão
const DEFAULT_ADMIN: User = {
    id: "admin-001",
    employeeId: "ADM001",
    username: "admin",
    email: "admin@inventorylab.com",
    name: "Administrador do Sistema",
    role: "admin",
    department: "Administração",
    isActive: true,
    createdAt: new Date().toISOString(),
    createdBy: "system",
}

// Permissões por role
const ROLE_PERMISSIONS = {
    admin: {
        modules: ["*"],
        actions: ["*"],
    },
    supervisor: {
        modules: ["dashboard", "products", "stock", "movements", "inventory", "reports"],
        actions: ["view", "create", "edit", "delete", "export"],
    },
    coordenador: {
        modules: ["dashboard", "products", "stock", "movements", "inventory", "reports"],
        actions: ["view", "create", "edit", "delete", "export"],
    },
    lider: {
        modules: ["dashboard", "products", "stock", "movements", "inventory"],
        actions: ["view", "create", "edit", "export"],
    },
    analista_iii: {
        modules: ["dashboard", "products", "stock", "movements", "inventory"],
        actions: ["view", "create", "edit"],
    },
    analista_ii: {
        modules: ["dashboard", "products", "stock", "inventory"],
        actions: ["view", "create"],
    },
    analista_i: {
        modules: ["dashboard", "inventory"],
        actions: ["view"],
    },
}

// Funções de autenticação
export function getCurrentUser(): User | null {
    if (typeof window === "undefined") return null

    if (!currentUser) {
        const stored = localStorage.getItem("inventory_current_user")
        if (stored) {
            currentUser = JSON.parse(stored)
        }
    }

    return currentUser
}

export function setCurrentUser(user: User | null): void {
    currentUser = user
    if (user) {
        localStorage.setItem("inventory_current_user", JSON.stringify(user))
    } else {
        localStorage.removeItem("inventory_current_user")
    }
}

export function login(username: string, password: string): { success: boolean; user?: User; error?: string } {
    const users = getUsers()

    // Verificar tentativas de login
    const attempts = getLoginAttempts()
    const recentAttempts = attempts.filter(
        (a) =>
            a.username === username &&
            new Date(a.timestamp).getTime() > Date.now() - 15 * 60 * 1000 && // 15 minutos
            !a.success,
    )

    if (recentAttempts.length >= 5) {
        logLoginAttempt(username, false)
        return { success: false, error: "Muitas tentativas de login. Tente novamente em 15 minutos." }
    }

    // Verificar credenciais
    const user = users.find((u) => u.username === username && u.isActive)
    const storedPassword = getStoredPassword(username)

    if (!user || storedPassword !== password) {
        logLoginAttempt(username, false)
        return { success: false, error: "Usuário ou senha inválidos" }
    }

    // Login bem-sucedido
    const updatedUser = { ...user, lastLogin: new Date().toISOString() }
    updateUser(updatedUser)
    setCurrentUser(updatedUser)
    logLoginAttempt(username, true)
    logActivity(user.id, "login", "auth", "Login realizado com sucesso")

    return { success: true, user: updatedUser }
}

export function logout(): void {
    const user = getCurrentUser()
    if (user) {
        logActivity(user.id, "logout", "auth", "Logout realizado")
    }
    setCurrentUser(null)
}

export function hasPermission(module: string, action: string): boolean {
    const user = getCurrentUser()
    if (!user) return false

    const permissions = ROLE_PERMISSIONS[user.role]
    if (!permissions) return false

    // Admin tem acesso total
    if (user.role === "admin") return true

    // Verificar módulo
    if (!permissions.modules.includes(module) && !permissions.modules.includes("*")) {
        return false
    }

    // Verificar ação
    if (!permissions.actions.includes(action) && !permissions.actions.includes("*")) {
        return false
    }

    return true
}

export function requireAuth(): User | null {
    const user = getCurrentUser()
    if (!user) {
        window.location.href = "/login"
        return null
    }
    return user
}

export function requireRole(roles: UserRole[]): boolean {
    const user = getCurrentUser()
    if (!user) return false
    return roles.includes(user.role)
}

// Funções de gerenciamento de usuários
export function getUsers(): User[] {
    if (typeof window === "undefined") return [DEFAULT_ADMIN]

    const users = localStorage.getItem("inventory_users")
    const parsed = users ? JSON.parse(users) : []

    // Garantir que sempre existe um admin
    if (!parsed.find((u: User) => u.role === "admin")) {
        parsed.unshift(DEFAULT_ADMIN)
    }

    return parsed
}

export function saveUser(user: User): void {
    const users = getUsers()
    const existingIndex = users.findIndex((u) => u.id === user.id)

    if (existingIndex >= 0) {
        users[existingIndex] = user
    } else {
        users.push(user)
    }

    localStorage.setItem("inventory_users", JSON.stringify(users))
}

export function updateUser(user: User): void {
    saveUser(user)

    // Atualizar usuário atual se for o mesmo
    const current = getCurrentUser()
    if (current && current.id === user.id) {
        setCurrentUser(user)
    }
}

export function deleteUser(userId: string): void {
    const users = getUsers()
    const filtered = users.filter((u) => u.id !== userId)
    localStorage.setItem("inventory_users", JSON.stringify(filtered))
}

export function generatePassword(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%"
    let password = ""
    for (let i = 0; i < 12; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return password
}

export function generateEmployeeId(): string {
    const timestamp = Date.now().toString().slice(-6)
    const random = Math.random().toString(36).substr(2, 3).toUpperCase()
    return `EMP${timestamp}${random}`
}

export function setUserPassword(username: string, password: string): void {
    const passwords = getStoredPasswords()
    passwords[username] = password
    localStorage.setItem("inventory_passwords", JSON.stringify(passwords))
}

export function getStoredPassword(username: string): string | null {
    const passwords = getStoredPasswords()
    return passwords[username] || null
}

function getStoredPasswords(): { [username: string]: string } {
    if (typeof window === "undefined") return { admin: "admin123" }

    const stored = localStorage.getItem("inventory_passwords")
    const passwords = stored ? JSON.parse(stored) : {}

    // Senha padrão do admin
    if (!passwords.admin) {
        passwords.admin = "admin123"
    }

    return passwords
}

// Funções de log
export function logLoginAttempt(username: string, success: boolean): void {
    const attempt: LoginAttempt = {
        id: generateId("LOGIN"),
        username,
        success,
        ipAddress: "127.0.0.1", // Em produção, pegar IP real
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
    }

    const attempts = getLoginAttempts()
    attempts.push(attempt)

    // Manter apenas últimos 1000 registros
    if (attempts.length > 1000) {
        attempts.splice(0, attempts.length - 1000)
    }

    localStorage.setItem("inventory_login_attempts", JSON.stringify(attempts))
}

export function getLoginAttempts(): LoginAttempt[] {
    if (typeof window === "undefined") return []

    const stored = localStorage.getItem("inventory_login_attempts")
    return stored ? JSON.parse(stored) : []
}

export function logActivity(userId: string, action: string, module: string, details: string): void {
    const user = getUsers().find((u) => u.id === userId)
    if (!user) return

    const activity: ActivityLog = {
        id: generateId("ACT"),
        userId,
        username: user.username,
        action,
        module,
        details,
        timestamp: new Date().toISOString(),
    }

    const activities = getActivityLogs()
    activities.push(activity)

    // Manter apenas últimos 5000 registros
    if (activities.length > 5000) {
        activities.splice(0, activities.length - 5000)
    }

    localStorage.setItem("inventory_activity_logs", JSON.stringify(activities))
}

export function getActivityLogs(): ActivityLog[] {
    if (typeof window === "undefined") return []

    const stored = localStorage.getItem("inventory_activity_logs")
    return stored ? JSON.parse(stored) : []
}

// Função auxiliar
function generateId(prefix: string): string {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substr(2, 5)
    return `${prefix}-${timestamp}-${random}`.toUpperCase()
}

// Simulação de envio de email
export async function sendWelcomeEmail(user: User, password: string): Promise<boolean> {
    // Em produção, integrar com serviço de email real
    console.log(`
📧 EMAIL ENVIADO PARA: ${user.email}
👤 Usuário: ${user.name}
🆔 ID Colaborador: ${user.employeeId}
🔑 Login: ${user.username}
🔒 Senha: ${password}
🌐 Sistema: INVENTORY-LAB
  `)

    // Simular delay de envio
    await new Promise((resolve) => setTimeout(resolve, 1000))

    return true
}

// Validações
export function isEmployeeIdUnique(employeeId: string, excludeId?: string): boolean {
    const users = getUsers()
    return !users.some((u) => u.employeeId === employeeId && u.id !== excludeId)
}

export function isUsernameUnique(username: string, excludeId?: string): boolean {
    const users = getUsers()
    return !users.some((u) => u.username === username && u.id !== excludeId)
}

export function isEmailUnique(email: string, excludeId?: string): boolean {
    const users = getUsers()
    return !users.some((u) => u.email === email && u.id !== excludeId)
}
