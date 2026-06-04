"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Plus, Pencil, Trash2, Search, Building2, HelpCircle } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared/LoadingSpinner"

interface Department {
    _id: string;
    name: string;
    description?: string;
    createdAt: string;
}

export function StaffDepartments() {
    const { t, language, dir } = useLanguage()
    const [departments, setDepartments] = useState<Department[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [currentDept, setCurrentDept] = useState<Department | null>(null)
    const [formData, setFormData] = useState({ name: "", description: "" })
    const [searchQuery, setSearchQuery] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const fetchDepartments = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get("/departments")
            if (res.data.success) {
                setDepartments(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch departments", error)
            toast.error(t("failedToFetchDepartments") || "Failed to fetch departments")
        } finally {
            setIsLoading(false)
        }
    }, [t])

    useEffect(() => {
        fetchDepartments()
    }, [fetchDepartments])

    const handleOpenDialog = (dept?: Department) => {
        if (dept) {
            setCurrentDept(dept)
            setFormData({ name: dept.name, description: dept.description || "" })
        } else {
            setCurrentDept(null)
            setFormData({ name: "", description: "" })
        }
        setIsDialogOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.name.trim()) return

        setIsSubmitting(true)
        try {
            if (currentDept) {
                const res = await api.put(`/departments/${currentDept._id}`, formData)
                if (res.data.success) {
                    toast.success(t("departmentUpdated") || "Department updated successfully")
                    fetchDepartments()
                    setIsDialogOpen(false)
                }
            } else {
                const res = await api.post("/departments", formData)
                if (res.data.success) {
                    toast.success(t("departmentCreated") || "Department created successfully")
                    fetchDepartments()
                    setIsDialogOpen(false)
                }
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorOccurred"))
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async () => {
        if (!currentDept) return

        try {
            const res = await api.delete(`/departments/${currentDept._id}`)
            if (res.data.success) {
                toast.success(t("departmentDeleted") || "Department deleted successfully")
                fetchDepartments()
                setIsDeleteDialogOpen(false)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorOccurred"))
        }
    }

    const filteredDepartments = departments.filter(dept =>
        dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dept.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="relative w-full max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder={t("searchDepartments") || "Search departments..."}
                        className="pl-10 h-10 bg-background border-2 rounded-xl focus-visible:ring-primary"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Button className="gap-2 shadow-lg hover:shadow-primary/20 transition-all rounded-xl" onClick={() => handleOpenDialog()}>
                    <Plus className="w-4 h-4" />
                    {t("addDepartment") || "Add Department"}
                </Button>
            </div>

            <Card className="border-2 shadow-sm rounded-2xl overflow-hidden">
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="flex justify-center p-12">
                            <LoadingSpinner />
                        </div>
                    ) : filteredDepartments.length > 0 ? (
                        <Table>
                            <TableHeader className="bg-muted/20">
                                <TableRow>
                                    <TableHead className="font-bold py-4">{t("name") || "Name"}</TableHead>
                                    <TableHead className="font-bold py-4">{t("description") || "Description"}</TableHead>
                                    <TableHead className="font-bold py-4">{t("created") || "Created"}</TableHead>
                                    <TableHead className="text-right font-bold py-4">{t("actions") || "Actions"}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredDepartments.map((dept) => (
                                    <TableRow key={dept._id} className="group hover:bg-muted/10 transition-colors">
                                        <TableCell className="font-bold text-primary">{dept.name}</TableCell>
                                        <TableCell className="max-w-xs truncate text-muted-foreground">
                                            {dept.description || "—"}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {new Date(dept.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                                    onClick={() => handleOpenDialog(dept)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                    onClick={() => {
                                                        setCurrentDept(dept)
                                                        setIsDeleteDialogOpen(true)
                                                    }}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-20 text-center">
                            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                                <HelpCircle className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-lg font-bold">{t("noDepartmentsFound") || "No departments found"}</h3>
                            <p className="text-muted-foreground max-w-sm mt-1">
                                {searchQuery ? t("tryDifferentSearch") || "Try a different search query." : t("startByAddingDepartment") || "Start by adding your first department."}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Add/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-2 shadow-2xl">
                    <form onSubmit={handleSubmit}>
                        <DialogHeader className="p-6 bg-muted/30 border-b">
                            <DialogTitle className="text-xl font-bold">
                                {currentDept ? t("editDepartment") || "Edit Department" : t("addDepartment") || "Add Department"}
                            </DialogTitle>
                            <DialogDescription>
                                {t("fillDepartmentDetails") || "Provide a name and optional description for the department."}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="p-6 space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{t("name") || "Name"}</Label>
                                <Input
                                    id="name"
                                    required
                                    placeholder={t("enterDepartmentName") || "e.g. Finance"}
                                    className="h-11 border-2 focus-visible:ring-primary rounded-xl"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{t("description") || "Description"}</Label>
                                <Input
                                    id="description"
                                    placeholder={t("enterShortDescription") || "Short description..."}
                                    className="h-11 border-2 focus-visible:ring-primary rounded-xl"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                        </div>
                        <DialogFooter className="p-6 bg-muted/30 border-t gap-2 sm:gap-0">
                            <Button type="button" variant="outline" className="rounded-xl px-6" onClick={() => setIsDialogOpen(false)}>
                                {t("cancel") || "Cancel"}
                            </Button>
                            <Button type="submit" className="rounded-xl px-8 shadow-lg shadow-primary/20" loading={isSubmitting}>
                                {currentDept ? t("saveChanges") || "Save Changes" : t("create") || "Create"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent className="rounded-2xl border-2">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-bold text-destructive flex items-center gap-2">
                            <Trash2 className="w-5 h-5" />
                            {t("areYouSure") || "Are you absolute sure?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-base">
                            {t("deleteDepartmentWarning") || "This will permanently delete the department. This action cannot be undone."}
                            {currentDept && (
                                <div className="mt-2 p-2 bg-destructive/5 rounded-lg border border-destructive/20 text-destructive font-bold text-center">
                                    {currentDept.name}
                                </div>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-4 gap-2">
                        <AlertDialogCancel className="rounded-xl">{t("cancel") || "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction
                            className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-lg shadow-destructive/20"
                            onClick={handleDelete}
                        >
                            {t("delete") || "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
