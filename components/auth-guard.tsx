"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getCurrentUser, hasPermission } from "@/lib/auth"
import type { User, UserRole } from "@/lib/types"

interface AuthGuardProps {
    children: React.ReactNode
    requiredRoles?: UserRole[]
    requiredModule?: string
    requiredAction?: string
    fallback?: React.ReactNode
}

export function AuthGuard({
    children,
    requiredRoles,
    requiredModule,
    requiredAction = "view",
    fallback,
}: AuthGuardProps) {
    const router = useRouter()
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const currentUser = getCurrentUser()

        if (!currentUser) {
            router.push("/login")
            return
        }

        // Verificar roles se especificado
        if (requiredRoles && !requiredRoles.includes(currentUser.role)) {
            router.push("/unauthorized")
            return
        }

        // Verificar permissões se especificado
        if (requiredModule && !hasPermission(requiredModule, requiredAction)) {
            router.push("/unauthorized")
            return
        }

        setUser(currentUser)
        setIsLoading(false)
    }, [router, requiredRoles, requiredModule, requiredAction])

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Verificando permissões...</p>
                </div>
            </div>
        )
    }

    if (!user) {
        return fallback || null
    }

    return <>{children}</>
}
