"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { AlertTriangle, Home, ArrowLeft } from "lucide-react"

export default function NotFound() {
    const router = useRouter()

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="bg-orange-100 rounded-full p-3">
                            <AlertTriangle className="h-8 w-8 text-orange-600" />
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold text-gray-800">404</CardTitle>
                    <CardDescription className="text-lg">
                        Página não encontrada
                        <br />
                        <span className="text-sm text-muted-foreground">
                            A página que você está procurando não existe ou foi movida.
                        </span>
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Button onClick={() => router.push("/dashboard")} className="w-full">
                            <Home className="h-4 w-4 mr-2" />
                            Ir para o Dashboard
                        </Button>

                        <Button variant="outline" onClick={() => router.back()} className="w-full">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Voltar à Página Anterior
                        </Button>

                        <Button variant="ghost" onClick={() => router.push("/login")} className="w-full">
                            Fazer Login
                        </Button>
                    </div>

                    <div className="mt-6 p-4 bg-muted rounded-lg text-sm text-muted-foreground">
                        <p>
                            <strong>Dica:</strong> Verifique se você fez login no sistema ou se a URL está correta.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
