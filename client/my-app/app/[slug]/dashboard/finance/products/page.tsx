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
    CardFooter
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog"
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
    Plus,
    Search,
    Edit,
    Trash2,
    BookOpen,
    Shirt,
    Boxes,
    MoreHorizontal,
    ArrowLeft,
    Upload,
    FileText
} from "lucide-react"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { Switch } from "@/components/ui/switch"
interface Product {
    _id: string
    name: string
    name_ar?: string
    price: number
    category: 'books' | 'uniform' | 'supplies' | 'other'
    description?: string
    stock: number // -1 for unlimited
    is_active: boolean
    is_digital: boolean
    file_url?: string
    grade?: number
    subject_id?: {
        _id: string
        subject_name: string
        subject_name_ar?: string
        subject_code: string
    }
    created_by?: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
}

interface Subject {
    _id: string
    subject_name: string
    subject_name_ar?: string
}

const CATEGORIES = ['books', 'uniform', 'supplies', 'other'] as const

export default function ProductsPage() {
    const { t, dir } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)
    const router = useRouter()

    const [products, setProducts] = useState<Product[]>([])
    const [subjects, setSubjects] = useState<Subject[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [categoryFilter, setCategoryFilter] = useState("all")
    const [gradeFilter, setGradeFilter] = useState("all")
    const [subjectFilter, setSubjectFilter] = useState("all")
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const [isUploading, setIsUploading] = useState(false)

    // Form
    const [formName, setFormName] = useState("")
    const [formNameAr, setFormNameAr] = useState("")
    const [formPrice, setFormPrice] = useState("")
    const [formCategory, setFormCategory] = useState("other")
    const [formDescription, setFormDescription] = useState("")
    const [formStock, setFormStock] = useState("-1")
    const [formGrade, setFormGrade] = useState("null")
    const [formSubjectId, setFormSubjectId] = useState("null")
    const [formIsDigital, setFormIsDigital] = useState(true)
    const [formFileUrl, setFormFileUrl] = useState("")

    const fetchSubjects = useCallback(async () => {
        try {
            const res = await api.get('/subjects')
            if (res.data.success) {
                // Correctly access the subjects from the nested structure
                const subjectsData = res.data.data?.subjects || []
                setSubjects(Array.isArray(subjectsData) ? subjectsData : [])
            }
        } catch (error) {
            console.error("Failed to fetch subjects", error)
        }
    }, [])

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true)
            const params: any = { active: 'all' }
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

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            setIsUploading(true)
            const formData = new FormData()
            formData.append('file', file)

            const res = await api.post('/products/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (res.data.success) {
                setFormFileUrl(res.data.data)
                toast.success(t("fileUploadedSuccessfully"))
            }
        } catch (error) {
            toast.error(t("failedToUploadFile"))
        } finally {
            setIsUploading(false)
        }
    }

    useEffect(() => {
        fetchSubjects()
    }, [fetchSubjects])

    useEffect(() => {
        fetchProducts()
    }, [fetchProducts])

    const resetForm = () => {
        setFormName("")
        setFormNameAr("")
        setFormPrice("")
        setFormCategory("other")
        setFormDescription("")
        setFormStock("-1")
        setFormGrade("null")
        setFormSubjectId("null")
        setFormIsDigital(true)
        setFormFileUrl("")
        setEditingProduct(null)
    }

    const openCreateModal = () => {
        resetForm()
        setIsModalOpen(true)
    }

    const openEditModal = (p: Product) => {
        setEditingProduct(p)
        setFormName(p.name)
        setFormNameAr(p.name_ar || "")
        setFormPrice(p.price.toString())
        setFormCategory(p.category)
        setFormDescription(p.description || "")
        setFormStock(p.stock.toString())
        setFormGrade(p.grade?.toString() || "null")
        setFormSubjectId(p.subject_id?._id || "null")
        setFormIsDigital(p.is_digital)
        setFormFileUrl(p.file_url || "")
        setIsModalOpen(true)
    }

    const handleSubmit = async () => {
        if (!formName || !formPrice) return
        try {
            setIsProcessing(true)
            const body = {
                name: formName,
                name_ar: formNameAr || undefined,
                price: parseFloat(formPrice),
                category: formCategory,
                description: formDescription || undefined,
                stock: parseInt(formStock),
                grade: formGrade !== "null" ? parseInt(formGrade) : "null",
                subject_id: formSubjectId !== "null" ? formSubjectId : "null",
                is_digital: formIsDigital,
                file_url: formFileUrl || undefined
            }
            if (editingProduct) {
                const res = await api.put(`/products/${editingProduct._id}`, body)
                if (res.data.success) {
                    toast.success(t("productUpdated"))
                    setIsModalOpen(false)
                    resetForm()
                    fetchProducts()
                }
            } else {
                const res = await api.post('/products', body)
                if (res.data.success) {
                    toast.success(t("productCreated"))
                    setIsModalOpen(false)
                    resetForm()
                    fetchProducts()
                }
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("operationFailed"))
        } finally {
            setIsProcessing(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!window.confirm(t("confirmDeleteProduct"))) return
        try {
            await api.delete(`/products/${id}`)
            toast.success(t("productDeleted"))
            fetchProducts()
        } catch {
            toast.error(t("operationFailed"))
        }
    }

    const getCategoryIcon = (cat: string) => {
        switch (cat) {
            case 'books': return <BookOpen className="w-4 h-4" />
            case 'uniform': return <Shirt className="w-4 h-4" />
            case 'supplies': return <Boxes className="w-4 h-4" />
            default: return <Package className="w-4 h-4" />
        }
    }

    const getCategoryColor = (cat: string) => {
        switch (cat) {
            case 'books': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 dark:border-blue-800/40'
            case 'uniform': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 dark:border-purple-800/40'
            case 'supplies': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 dark:border-amber-800/40'
            default: return 'bg-muted/10 text-muted-foreground border-muted/20'
        }
    }

    const filteredProducts = products.filter(p => {
        if (!searchQuery) return true
        const q = searchQuery.toLowerCase()
        return p.name.toLowerCase().includes(q) ||
            (p.name_ar || "").includes(q) ||
            p.category.includes(q)
    })

    const canManage = user?.role === 'super_admin' || user?.role === 'teacher'

    if (loading && products.length === 0) {
        return <div className="flex items-center justify-center min-h-[60vh]"><LoadingSpinner /></div>
    }

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <Button variant="ghost" className="mb-2 gap-2" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                        {t("back")}
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <Package className="w-8 h-8 text-primary" />
                        {t("productsManagement")}
                    </h1>
                    <p className="text-muted-foreground">{t("productsManagementDesc")}</p>
                </div>
                {canManage && (
                    <Button onClick={openCreateModal} className="gap-2">
                        <Plus className="w-4 h-4" />
                        {t("addProduct")}
                    </Button>
                )}
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t("searchProducts")}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="ps-10"
                    />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder={t("category")} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("allCategories")}</SelectItem>
                        {CATEGORIES.map(c => (
                            <SelectItem key={c} value={c}>{t(c) || c}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={gradeFilter} onValueChange={setGradeFilter}>
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder={t("grade")} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("allGrades")}</SelectItem>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(g => (
                            <SelectItem key={g} value={g.toString()}>{t("grade")} {g}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder={t("subject")} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("allSubjects")}</SelectItem>
                        {subjects.map(s => (
                            <SelectItem key={s._id} value={s._id}>
                                {dir === 'rtl' ? (s.subject_name_ar || s.subject_name) : s.subject_name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Products Grid */}
            {filteredProducts.length === 0 ? (
                <Card className="border-dashed py-20 text-center">
                    <CardContent>
                        <Package className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                        <h3 className="text-lg font-semibold">{t("noProductsFound")}</h3>
                        <p className="text-sm text-muted-foreground">{t("noProductsDesc")}</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredProducts.map(product => (
                        <Card
                            key={product._id}
                            className={cn(
                                "overflow-hidden group hover:shadow-lg transition-all border-2 hover:border-primary/30",
                                !product.is_active && "opacity-50"
                            )}
                        >
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <Badge className={cn("gap-1.5 font-medium", getCategoryColor(product.category))}>
                                        {getCategoryIcon(product.category)}
                                        {t(product.category) || product.category}
                                    </Badge>
                                    {!product.is_active && (
                                        <Badge variant="outline" className="text-[10px] text-red-500 border-red-200 dark:border-red-800/50">
                                            {t("inactive")}
                                        </Badge>
                                    )}
                                </div>
                                <CardTitle className="text-lg mt-3">
                                    {dir === 'rtl' ? (product.name_ar || product.name) : product.name}
                                </CardTitle>
                                {product.description && (
                                    <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>
                                )}
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {product.grade && (
                                        <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/50">
                                            {t("grade")} {product.grade}
                                        </Badge>
                                    )}
                                    {product.subject_id && (
                                        <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                                            {dir === 'rtl' ? (product.subject_id.subject_name_ar || product.subject_id.subject_name) : product.subject_id.subject_name}
                                        </Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-baseline justify-between">
                                    <span className="text-3xl font-bold text-primary">
                                        {product.price.toLocaleString()}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {dir === 'rtl' ? 'ج.م' : 'LE'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{t("stock")}:</span>
                                    <span className={cn("font-semibold", product.stock === 0 ? "text-red-600" : "text-foreground")}>
                                        {product.stock === -1 ? t("unlimited") : product.stock}
                                    </span>
                                </div>
                            </CardContent>
                            {canManage && (
                                <CardFooter className="border-t bg-muted/10 gap-2 pt-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 gap-1.5"
                                        onClick={() => openEditModal(product)}
                                    >
                                        <Edit className="w-3.5 h-3.5" />
                                        {t("edit")}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5 text-destructive hover:bg-destructive/10 border-destructive/30"
                                        onClick={() => handleDelete(product._id)}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </CardFooter>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            {/* Create/Edit Dialog */}
            <Dialog open={isModalOpen} onOpenChange={(open) => { if (!open) { setIsModalOpen(false); resetForm() } }}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <Package className="w-5 h-5 text-primary" />
                            {editingProduct ? t("editProduct") : t("addProduct")}
                        </DialogTitle>
                        <DialogDescription>
                            {editingProduct ? t("editProductDesc") : t("addProductDesc")}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="p-name">{t("productNameEN")}</Label>
                                <Input
                                    id="p-name"
                                    value={formName}
                                    onChange={(e) => setFormName(e.target.value)}
                                    placeholder="e.g. Math Book"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-name-ar">{t("productNameAR")}</Label>
                                <Input
                                    id="p-name-ar"
                                    value={formNameAr}
                                    onChange={(e) => setFormNameAr(e.target.value)}
                                    placeholder="مثال: كتاب رياضيات"
                                    dir="rtl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="p-price">{t("price")} ({dir === 'rtl' ? 'ج.م' : 'LE'})</Label>
                                <Input
                                    id="p-price"
                                    type="number"
                                    value={formPrice}
                                    onChange={(e) => setFormPrice(e.target.value)}
                                    placeholder="500"
                                    min={0}
                                    className="text-lg font-bold"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-cat">{t("category")}</Label>
                                <Select value={formCategory} onValueChange={setFormCategory}>
                                    <SelectTrigger id="p-cat">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CATEGORIES.map(c => (
                                            <SelectItem key={c} value={c}>{t(c) || c}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="p-stock">
                                {t("stock")} <span className="text-muted-foreground font-normal">(-1 = {t("unlimited")})</span>
                            </Label>
                            <Input
                                id="p-stock"
                                type="number"
                                value={formStock}
                                onChange={(e) => setFormStock(e.target.value)}
                                min={-1}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="p-desc">
                                {t("description")} <span className="text-muted-foreground font-normal">({t("optional")})</span>
                            </Label>
                            <Textarea
                                id="p-desc"
                                value={formDescription}
                                onChange={(e) => setFormDescription(e.target.value)}
                                rows={2}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="p-grade">{t("grade")}</Label>
                                <Select value={formGrade} onValueChange={setFormGrade}>
                                    <SelectTrigger id="p-grade">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="null">{t("none")}</SelectItem>
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(g => (
                                            <SelectItem key={g} value={g.toString()}>{t("grade")} {g}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-subject">{t("subject")}</Label>
                                <Select value={formSubjectId} onValueChange={setFormSubjectId}>
                                    <SelectTrigger id="p-subject">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="null">{t("none")}</SelectItem>
                                        {subjects.map(s => (
                                            <SelectItem key={s._id} value={s._id}>
                                                {dir === 'rtl' ? (s.subject_name_ar || s.subject_name) : s.subject_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="p-digital" className="text-base font-semibold">{t("isDigital")}</Label>
                                <p className="text-sm text-muted-foreground">{t("isDigitalDesc")}</p>
                            </div>
                            <Switch
                                id="p-digital"
                                checked={formIsDigital}
                                onCheckedChange={setFormIsDigital}
                            />
                        </div>

                        {formIsDigital && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-1 bg-muted/30 p-4 rounded-lg border border-primary/10">
                                <div className="space-y-2">
                                    <Label className="text-primary font-semibold flex items-center gap-2">
                                        <Upload className="w-4 h-4" />
                                        {t("uploadDigitalFile")}
                                    </Label>
                                    <div className="flex gap-2">
                                        <Input
                                            type="file"
                                            onChange={handleFileUpload}
                                            disabled={isUploading}
                                            className="bg-background cursor-pointer"
                                        />
                                        {isUploading && <LoadingSpinner className="w-4 h-4 mt-2" />}
                                    </div>
                                    <p className="text-[10px] text-muted-foreground">{t("uploadDesc")}</p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="p-file-url" className="text-xs">{t("fileUrl")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="p-file-url"
                                            value={formFileUrl}
                                            onChange={(e) => setFormFileUrl(e.target.value)}
                                            placeholder="https://example.com/download.pdf"
                                            className="pr-10"
                                        />
                                        <FileText className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground/50" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => { setIsModalOpen(false); resetForm() }} disabled={isProcessing}>
                            {t("cancel")}
                        </Button>
                        <Button
                            disabled={!formName || !formPrice || isProcessing}
                            onClick={handleSubmit}
                            className="gap-2"
                        >
                            {isProcessing ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                editingProduct ? t("save") : t("addProduct")
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
