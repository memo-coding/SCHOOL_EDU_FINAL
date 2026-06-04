"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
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
import { Plus, Pencil, Trash2, Search, Briefcase, HelpCircle } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared/LoadingSpinner"

interface JobTitle {
    _id: string;
    name: string;
    description?: string;
    createdAt: string;
}

export function StaffJobTitles() {
    const { t, language, dir } = useLanguage()
    const [jobTitles, setJobTitles] = useState<JobTitle[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [currentJob, setCurrentJob] = useState<JobTitle | null>(null)
    const [formData, setFormData] = useState({ name: "", description: "" })
    const [searchQuery, setSearchQuery] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const fetchJobTitles = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get("/job-titles")
            if (res.data.success) {
                setJobTitles(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch job titles", error)
            toast.error(t("failedToFetchJobTitles") || "Failed to fetch job titles")
        } finally {
            setIsLoading(false)
        }
    }, [t])

    useEffect(() => {
        fetchJobTitles()
    }, [fetchJobTitles])

    const handleOpenDialog = (job?: JobTitle) => {
        if (job) {
            setCurrentJob(job)
            setFormData({ name: job.name, description: job.description || "" })
        } else {
            setCurrentJob(null)
            setFormData({ name: "", description: "" })
        }
        setIsDialogOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.name.trim()) return

        setIsSubmitting(true)
        try {
            if (currentJob) {
                const res = await api.put(`/job-titles/${currentJob._id}`, formData)
                if (res.data.success) {
                    toast.success(t("jobTitleUpdated") || "Job title updated successfully")
                    fetchJobTitles()
                    setIsDialogOpen(false)
                }
            } else {
                const res = await api.post("/job-titles", formData)
                if (res.data.success) {
                    toast.success(t("jobTitleCreated") || "Job title created successfully")
                    fetchJobTitles()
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
        if (!currentJob) return

        try {
            const res = await api.delete(`/job-titles/${currentJob._id}`)
            if (res.data.success) {
                toast.success(t("jobTitleDeleted") || "Job title deleted successfully")
                fetchJobTitles()
                setIsDeleteDialogOpen(false)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorOccurred"))
        }
    }

    const filteredJobTitles = jobTitles.filter(job =>
        job.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="relative w-full max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder={t("searchJobTitles") || "Search job titles..."}
                        className="pl-10 h-10 bg-background border-2 rounded-xl focus-visible:ring-primary"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Button className="gap-2 shadow-lg hover:shadow-primary/20 transition-all rounded-xl" onClick={() => handleOpenDialog()}>
                    <Plus className="w-4 h-4" />
                    {t("addJobTitle") || "Add Job Title"}
                </Button>
            </div>

            <Card className="border-2 shadow-sm rounded-2xl overflow-hidden">
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="flex justify-center p-12">
                            <LoadingSpinner />
                        </div>
                    ) : filteredJobTitles.length > 0 ? (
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
                                {filteredJobTitles.map((job) => (
                                    <TableRow key={job._id} className="group hover:bg-muted/10 transition-colors">
                                        <TableCell className="font-bold text-primary">{job.name}</TableCell>
                                        <TableCell className="max-w-xs truncate text-muted-foreground">
                                            {job.description || "—"}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {new Date(job.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                                    onClick={() => handleOpenDialog(job)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                    onClick={() => {
                                                        setCurrentJob(job)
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
                            <h3 className="text-lg font-bold">{t("noJobTitlesFound") || "No job titles found"}</h3>
                            <p className="text-muted-foreground max-w-sm mt-1">
                                {searchQuery ? t("tryDifferentSearch") || "Try a different search query." : t("startByAddingJobTitle") || "Start by adding your first job title."}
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
                                {currentJob ? t("editJobTitle") || "Edit Job Title" : t("addJobTitle") || "Add Job Title"}
                            </DialogTitle>
                            <DialogDescription>
                                {t("fillJobTitleDetails") || "Provide a name and optional description for the job title."}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="p-6 space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{t("name") || "Name"}</Label>
                                <Input
                                    id="name"
                                    required
                                    placeholder={t("enterJobTitleName") || "e.g. Senior Accountant"}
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
                                {currentJob ? t("saveChanges") || "Save Changes" : t("create") || "Create"}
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
                            {t("deleteJobTitleWarning") || "This will permanently delete the job title. This action cannot be undone."}
                            {currentJob && (
                                <div className="mt-2 p-2 bg-destructive/5 rounded-lg border border-destructive/20 text-destructive font-bold text-center">
                                    {currentJob.name}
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
