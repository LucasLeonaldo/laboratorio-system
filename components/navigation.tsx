"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { BarChart3, Package, PackagePlus, ArrowUpDown, Menu, Warehouse, Home, Shield, User, LogOut } from "lucide-react"
import { getCurrentUser, logout, hasPermission } from "@/lib/auth"
import { USER_ROLES } from "@/lib/types"

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home, module: "dashboard" },
  { name: "Cadastrar Produto", href: "/products/register", icon: Package, module: "products" },
  { name: "Adicionar Estoque", href: "/stock/add", icon: PackagePlus, module: "stock" },
  { name: "Movimentações", href: "/movements", icon: ArrowUpDown, module: "movements" },
  { name: "Visão Geral", href: "/inventory", icon: Warehouse, module: "inventory" },
]

export function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState<any>(null) // Tipo any para compatibilidade com getCurrentUser
  const [isLoading, setIsLoading] = useState(true)

  // Carrega o usuário apenas no cliente
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)
    setIsLoading(false)
  }, [])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const NavItems = ({ mobile = false }: { mobile?: boolean }) => {
    if (!user) return null

    return (
      <>
        {navigation.map((item) => {
          const Icon = item.icon
          const canAccess = hasPermission(item.module, "view")

          if (!canAccess) return null

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => mobile && setIsOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          )
        })}

        {/* Admin Menu */}
        {user?.role === "admin" && (
          <Link
            href="/admin"
            onClick={() => mobile && setIsOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-red-100 text-red-800 border border-red-200"
                : "text-muted-foreground hover:bg-red-50 hover:text-red-700 border border-transparent",
            )}
          >
            <Shield className="h-4 w-4" />
            Painel Admin
          </Link>
        )}
      </>
    )
  }

  // Exibe um estado de carregamento enquanto o usuário não é carregado
  if (isLoading) {
    return (
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl">
                <BarChart3 className="h-6 w-6 text-primary" />
                INVENTORY-LAB
              </Link>
            </div>
          </div>
        </div>
      </header>
    )
  }

  // Não mostra navegação se não houver usuário logado
  if (!user) {
    router.push("/login")
    return null
  }

  const roleInfo = USER_ROLES.find((r) => r.value === user.role)

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl">
              <BarChart3 className="h-6 w-6 text-primary" />
              INVENTORY-LAB
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              <NavItems />
            </nav>
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.username}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="p-2">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <div className="mt-2">
                    <Badge className={roleInfo?.color}>{roleInfo?.label}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{user.department}</p>
                </div>
                <DropdownMenuSeparator />
                {user.role === "admin" && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/admin" className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Painel Administrativo
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sair do Sistema
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Navigation */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Abrir menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64">
                <div className="flex flex-col gap-4 py-4">
                  <div className="flex items-center gap-2 font-bold text-xl px-3">
                    <BarChart3 className="h-6 w-6 text-primary" />
                    INVENTORY-LAB
                  </div>

                  {/* User Info Mobile */}
                  <div className="px-3 py-2 bg-muted rounded-lg">
                    <p className="text-sm font-medium">{user.name}</p>
                    <Badge className={`${roleInfo?.color} mt-1`} size="sm">
                      {roleInfo?.label}
                    </Badge>
                  </div>

                  <nav className="flex flex-col gap-2">
                    <NavItems mobile />
                  </nav>

                  <div className="mt-auto px-3">
                    <Button variant="outline" onClick={handleLogout} className="w-full text-red-600 bg-transparent">
                      <LogOut className="h-4 w-4 mr-2" />
                      Sair
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}