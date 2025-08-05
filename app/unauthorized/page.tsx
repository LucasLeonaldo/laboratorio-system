"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { ShieldX, ArrowLeft } from "lucide-react"

export default function UnauthorizedPage() {
    const router = useRouter()

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-100 p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="bg-red-100 rounded-full p-3">
                            <ShieldX className="h-8 w-8 text-red-600" />
                        </div>
                    </div>
                    <CardTitle className="text-2xl font-bold text-red-600">Acesso Negado</CardTitle>
                    <CardDescription>
                        Você não tem permissão para acessar esta página.
                        <br />
                        Entre em contato com o administrador do sistema.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Button onClick={() => router.push("/dashboard")} className="w-full">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Voltar ao Dashboard
                    </Button>

                    <Button variant="outline" onClick={() => router.push("/login")} className="w-full">
                        Fazer Login Novamente
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
