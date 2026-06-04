"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Library,
    Download,
    FileText,
    ExternalLink,
    Package
} from "lucide-react"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared"

interface PurchasedProduct {
    _id: string
    name: string
    name_ar?: string
    category: string
    description?: string
    file_url?: string
}

export default function LibraryPage() {
    const { language, dir } = useLanguage()
    const [products, setProducts] = useState<PurchasedProduct[]>([])
    const [loading, setLoading] = useState(true)

    const fetchLibrary = useCallback(async () => {
        try {
            setLoading(true)
            const res = await api.get('/products/my-library')
            if (res.data.success) {
                setProducts(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch library", error)
            toast.error(language === 'ar' ? "فشل في تحميل المكتبة." : "Failed to load library.")
        } finally {
            setLoading(false)
        }
    }, [language])

    useEffect(() => {
        fetchLibrary()
    }, [fetchLibrary])

    return (
        <div className="p-6 space-y-6" dir={dir}>
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-2">
                    <Library className="w-8 h-8 text-primary" />
                    {language === 'ar' ? "مكتبتي" : "My Library"}
                </h1>
                <p className="text-muted-foreground mt-1">
                    {language === 'ar' ? "المنتجات والمواد التي قمت بشرائها." : "Products and materials you have purchased."}
                </p>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <LoadingSpinner />
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-20" />
                    <h3 className="text-xl font-semibold opacity-50">
                        {language === 'ar' ? "لا توجد منتجات حتى الآن" : "No products yet"}
                    </h3>
                    <p className="text-muted-foreground">
                        {language === 'ar' ? "المنتجات الرقمية التي تشتريها ستظهر هنا." : "Digital products you purchase will appear here."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                        <Card key={product._id} className="hover:shadow-md transition-shadow">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <Badge variant="outline" className="capitalize">
                                        {product.category}
                                    </Badge>
                                </div>
                                <CardTitle className="mt-2">
                                    {language === 'ar' ? (product.name_ar || product.name) : product.name}
                                </CardTitle>
                                <CardDescription className="line-clamp-2">
                                    {product.description || (language === 'ar' ? "لا يوجد وصف." : "No description.")}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="mt-auto">
                                {product.file_url ? (
                                    <Button asChild className="w-full gap-2">
                                        <a href={product.file_url} target="_blank" rel="noopener noreferrer">
                                            <Download className="w-4 h-4" />
                                            {language === 'ar' ? "تحميل / فتح" : "Download / Open"}
                                        </a>
                                    </Button>
                                ) : (
                                    <div className="text-center p-3 rounded-lg bg-muted text-muted-foreground text-sm flex items-center justify-center gap-2">
                                        <FileText className="w-4 h-4" />
                                        {language === 'ar' ? "منتج ملموس (استلمه من المدرسة)" : "Physical product (collect from school)"}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
