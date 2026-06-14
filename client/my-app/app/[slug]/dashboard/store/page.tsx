"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useAppSelector } from "@/store/hooks"
import { useParams } from "next/navigation"
import api from "@/lib/axios"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardFooter,
    CardDescription
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Package,
    Search,
    ShoppingBag,
    BookOpen,
    Shirt,
    Boxes,
    Tag
} from "lucide-react"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"

interface Product {
    _id: string
    name: string
    name_ar?: string
    price: number
    category: 'books' | 'uniform' | 'supplies' | 'other'
    description?: string
    stock: number // -1 for unlimited
    is_active: boolean
    grade?: number
    subject_id?: {
        _id: string
        subject_name: string
        subject_name_ar?: string
    }
}

interface Subject {
    _id: string
    subject_name: string
    subject_name_ar?: string
}

export default function StorePage() {
    const { t, language, dir } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)
    const { slug } = useParams()

    const [products, setProducts] = useState<Product[]>([])
    const [subjects, setSubjects] = useState<Subject[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [categoryFilter, setCategoryFilter] = useState("all")
    const [subjectFilter, setSubjectFilter] = useState("all")
    const [gradeFilter, setGradeFilter] = useState("all")
    const [isPurchasing, setIsPurchasing] = useState<string | null>(null)

    const fetchSubjects = useCallback(async () => {
        try {
            const res = await api.get('/subjects')
            if (res.data.success) {
                setSubjects(Array.isArray(res.data.data) ? res.data.data : [])
            }
        } catch (error) {
            console.error("Failed to fetch subjects", error)
        }
    }, [])

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true)
            const params: any = {}
            if (categoryFilter !== "all") params.category = categoryFilter
            if (gradeFilter !== "all") params.grade = gradeFilter
            if (subjectFilter !== "all") params.subject_id = subjectFilter

            const res = await api.get('/products', { params })
            if (res.data.success) {
                setProducts(res.data.data)
            }
        } catch {
            toast.error(t("failedToFetchProducts"))
        } finally {
            setLoading(false)
        }
    }, [categoryFilter, gradeFilter, subjectFilter, t])

    useEffect(() => {
        fetchSubjects()
    }, [fetchSubjects])

    useEffect(() => {
        fetchProducts()
    }, [fetchProducts])

    const handlePurchase = async (productId: string) => {
        try {
            setIsPurchasing(productId)
            const res = await api.post('/products/checkout', { productId })
            if (res.data.success) {
                toast.success(
                    language === 'ar' ? "تم إنشاء طلب الشراء. يرجى مراجعة الرسوم لإتمام الدفع." : "Purchase request created. Please check your fees to complete payment.",
                    {
                        action: {
                            label: language === 'ar' ? "الدفع الآن" : "Pay Now",
                            onClick: () => window.location.href = `/${slug}/dashboard/fees`
                        }
                    }
                )
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("operationFailed"))
        } finally {
            setIsPurchasing(null)
        }
    }

    const filteredProducts = products.filter(product => {
        const name = language === 'ar' ? (product.name_ar || product.name) : product.name
        return name.toLowerCase().includes(searchQuery.toLowerCase())
    })

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'books': return <BookOpen className="w-4 h-4" />
            case 'uniform': return <Shirt className="w-4 h-4" />
            case 'supplies': return <Boxes className="w-4 h-4" />
            default: return <Tag className="w-4 h-4" />
        }
    }

    return (
        <div className="p-6 space-y-6" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <ShoppingBag className="w-8 h-8 text-primary" />
                        {language === 'ar' ? "المتجر المدرسي" : "School Store"}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {language === 'ar' ? "تصفح واشترِ الكتب والزي المدرسي والمستلزمات الأخرى." : "Browse and purchase books, uniforms, and other school supplies."}
                    </p>
                </div>
            </div>

            <Card className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder={language === 'ar' ? "البحث عن المنتجات..." : "Search products..."}
                            className="pl-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder={t("category")} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("allCategories")}</SelectItem>
                            <SelectItem value="books">{t("books")}</SelectItem>
                            <SelectItem value="uniform">{t("uniform")}</SelectItem>
                            <SelectItem value="supplies">{t("supplies")}</SelectItem>
                            <SelectItem value="other">{t("other")}</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder={t("subjects")} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("allSubjects")}</SelectItem>
                            {Array.isArray(subjects) && subjects.map(s => (
                                <SelectItem key={s._id} value={s._id}>
                                    {language === 'ar' ? (s.subject_name_ar || s.subject_name) : s.subject_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={gradeFilter} onValueChange={setGradeFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder={t("grade")} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("allGrades")}</SelectItem>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(g => (
                                <SelectItem key={g} value={g.toString()}>{t("grade")} {g}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </Card>

            {loading ? (
                <div className="flex justify-center py-20">
                    <LoadingSpinner />
                </div>
            ) : filteredProducts.length === 0 ? (
                <div className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-20" />
                    <h3 className="text-xl font-semibold opacity-50">{t("noProductsFound")}</h3>
                    <p className="text-muted-foreground">{t("noProductsDesc")}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredProducts.map((product) => (
                        <Card key={product._id} className="flex flex-col h-full hover:shadow-lg transition-all border-2 hover:border-primary/20">
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                    <Badge variant="secondary" className="gap-1 mb-2">
                                        {getCategoryIcon(product.category)}
                                        {t(product.category)}
                                    </Badge>
                                    <span className="text-xl font-bold text-primary">
                                        {product.price} {dir === 'rtl' ? 'ج.م' : 'LE'}
                                    </span>
                                </div>
                                <CardTitle className="text-lg line-clamp-1">
                                    {language === 'ar' ? (product.name_ar || product.name) : product.name}
                                </CardTitle>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {product.grade && (
                                        <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/50">
                                            {t("grade")} {product.grade}
                                        </Badge>
                                    )}
                                    {product.subject_id && (
                                        <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                                            {language === 'ar' ? (product.subject_id.subject_name_ar || product.subject_id.subject_name) : product.subject_id.subject_name}
                                        </Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 py-2">
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                    {product.description || (language === 'ar' ? "لا يوجد وصف متاح." : "No description available.")}
                                </p>
                            </CardContent>
                            <CardFooter className="pt-4 border-t bg-muted/5">
                                <Button
                                    className="w-full gap-2"
                                    onClick={() => handlePurchase(product._id)}
                                    disabled={isPurchasing === product._id || (product.stock !== -1 && product.stock <= 0)}
                                >
                                    {isPurchasing === product._id ? (
                                        <LoadingSpinner className="w-4 h-4" />
                                    ) : (
                                        <>
                                            <ShoppingBag className="w-4 h-4" />
                                            {language === 'ar' ? "شراء المنتج" : "Purchase Product"}
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
