"use client"

import { useState, useEffect, useCallback, useMemo, memo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, File, Video, Link as LinkIcon, Trash, Users, Download, GraduationCap, Edit, Pencil } from "lucide-react"
import api from "@/lib/axios"
import { toast } from "sonner"
import { useAppSelector, useAppDispatch } from "@/store/hooks"
import { resetNewMaterials } from "@/store/slices/notificationSlice"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LoadingSpinner, EmptyState, FilterMenu } from "@/components/shared"
import { Search, X } from "lucide-react"

const MaterialCard = memo(({
    material,
    isAuthorized,
    onDelete,
    onEdit,
    token
}: {
    material: any,
    isAuthorized: boolean,
    onDelete: (id: string) => void,
    onEdit: (material: any) => void,
    token: string | null
}) => {
    return (
        <Card className="overflow-hidden hover:border-primary/50 transition-all duration-300 group border-border/40 shadow-sm hover:shadow-md">
            <CardContent className="p-0">
                <div className="p-5">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                                {material.type === 'video' ? <Video className="w-6 h-6" /> : material.type === 'link' ? <LinkIcon className="w-6 h-6" /> : <File className="w-6 h-6" />}
                            </div>
                            <div>
                                <h3 className="font-bold text-lg leading-tight truncate max-w-[180px]">{material.title}</h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="secondary" className="text-[9px] uppercase tracking-wider py-0 h-4 bg-secondary/50 font-bold">{material.type}</Badge>
                                    {material.grade && (
                                        <Badge variant="outline" className="text-[9px] py-0 h-4 bg-blue-50/50 text-blue-600 border-blue-100 font-bold">Grade {material.grade}</Badge>
                                    )}
                                    {material.subject_id?.subject_name && (
                                        <Badge variant="outline" className="text-[9px] py-0 h-4 bg-purple-50/50 text-purple-600 border-purple-100 font-bold">{material.subject_id.subject_name}</Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                        {isAuthorized && (
                            <div className="flex gap-1">
                                <Button variant="ghost" size="icon" onClick={() => onEdit(material)} className="text-primary hover:bg-primary/10 h-9 w-9 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Edit className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => onDelete(material._id)} className="text-destructive hover:bg-destructive/10 h-9 w-9 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Trash className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 h-10 mb-4 font-medium">
                        {material.description || "Educational resource for study purpose."}
                    </p>

                    <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-border/40">
                        {material.class_id && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">
                                <Users className="w-3.5 h-3.5 text-primary" />
                                <span>Target: {material.class_id.class_name}</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold">
                                    {material.uploaded_by?.personal_info?.first_name?.charAt(0) || "A"}
                                </div>
                                <span className="text-[11px] font-bold text-muted-foreground uppercase">
                                    {material.uploaded_by?.personal_info?.first_name || "STaff"}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                {material.type === 'link' ? (
                                    <Button size="sm" variant="outline" className="gap-2 rounded-full px-4 h-8 text-xs font-bold ring-1 ring-primary/20" asChild>
                                        <a href={material.url} target="_blank" rel="noopener noreferrer">
                                            Go to Link
                                        </a>
                                    </Button>
                                ) : (
                                    <>
                                        <Button size="sm" variant="outline" className="gap-2 rounded-full px-4 h-8 text-xs font-bold ring-1 ring-primary/20" asChild>
                                            <a
                                                href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${material.url.replace(/^\/uploads\//, '')}?token=${token}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                View
                                            </a>
                                        </Button>
                                        {(material.allow_download !== false || isAuthorized) && (
                                            <Button size="sm" variant="default" className="gap-2 rounded-full px-4 h-8 text-xs font-bold" asChild>
                                                <a
                                                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/${material.url.replace(/^\/uploads\//, '')}?token=${token}`}
                                                    download
                                                >
                                                    <Download className="w-3.5 h-3.5" />
                                                    Download
                                                </a>
                                            </Button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
})

MaterialCard.displayName = "MaterialCard"

export default function UploadsPage() {
    const { user, token } = useAppSelector((state) => state.auth)
    const dispatch = useAppDispatch()

    useEffect(() => {
        const markViewed = async () => {
            try {
                await api.post('/materials/mark-viewed')
                dispatch(resetNewMaterials())
            } catch (error) {
                console.error("Failed to mark materials as viewed:", error)
            }
        }
        markViewed()
    }, [dispatch])

    const [materials, setMaterials] = useState<any[]>([])
    const [classes, setClasses] = useState<any[]>([])
    const [subjects, setSubjects] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isUploading, setIsUploading] = useState(false)
    const [open, setOpen] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [itemToDelete, setItemToDelete] = useState<string | null>(null)

    // Form state
    const [title, setTitle] = useState("")
    const [type, setType] = useState<"file" | "video" | "link">("file")
    const [file, setFile] = useState<File | null>(null)
    const [url, setUrl] = useState("")
    const [description, setDescription] = useState("")
    const [grade, setGrade] = useState<string>("1")
    const [classId, setClassId] = useState<string>("none")
    const [subjectId, setSubjectId] = useState<string>("none")
    const [isDragging, setIsDragging] = useState(false)
    const [allowDownload, setAllowDownload] = useState(true)
    const [filterGrade, setFilterGrade] = useState<string>("")
    const [filterType, setFilterType] = useState<string>("")
    const [search, setSearch] = useState("")

    // Edit state
    const [editOpen, setEditOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<any>(null)
    const [editTitle, setEditTitle] = useState("")
    const [editType, setEditType] = useState<"file" | "video" | "link">("file")
    const [editDescription, setEditDescription] = useState("")
    const [editGrade, setEditGrade] = useState<string>("1")
    const [editClassId, setEditClassId] = useState<string>("none")
    const [editSubjectId, setEditSubjectId] = useState<string>("none")
    const [editAllowDownload, setEditAllowDownload] = useState(true)
    const [editFile, setEditFile] = useState<File | null>(null)
    const [isEditing, setIsEditing] = useState(false)

    const isAuthorized = useMemo(() =>
        user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'system_owner'
        , [user?.role])

    const availableGrades = useMemo(() =>
        Array.from(new Set(classes.map(c => c.grade?.toString()))).filter(Boolean).sort((a, b) => Number(a) - Number(b)) as string[]
        , [classes])

    const fetchMaterials = useCallback(async () => {
        try {
            const res = await api.get('/materials')
            if (res.data.success) {
                setMaterials(res.data.data)
            }
        } catch (error) {
            toast.error("Failed to load materials")
        } finally {
            setIsLoading(false)
        }
    }, [])

    const fetchClasses = useCallback(async () => {
        try {
            const res = await api.get('/classes?limit=100')
            if (res.data.success) {
                const classesData = Array.isArray(res.data.data?.classes) ? res.data.data.classes : []
                setClasses(classesData)
            }
        } catch (error) {
            console.error("Failed to fetch classes")
        }
    }, [])

    const fetchSubjects = useCallback(async () => {
        try {
            const res = await api.get('/subjects?limit=100')
            if (res.data.success) {
                const subjectsData = Array.isArray(res.data.data?.subjects) ? res.data.data.subjects : []
                setSubjects(subjectsData)
            }
        } catch (error) {
            console.error("Failed to fetch subjects")
        }
    }, [])

    useEffect(() => {
        fetchMaterials()
        if (isAuthorized) {
            fetchClasses()
            fetchSubjects()
        }
    }, [isAuthorized, fetchMaterials, fetchClasses, fetchSubjects])

    const handleGradeChange = useCallback((newGrade: string) => {
        setGrade(newGrade)
        setClassId("none")
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
        const droppedFile = e.dataTransfer.files[0]
        if (droppedFile) {
            setFile(droppedFile)
            toast.success(`File "${droppedFile.name}" selected`)
        }
    }, [])

    const handleUpload = useCallback(async () => {
        if (!title) return toast.error("Title is required")
        if (type !== 'link' && !file && !url) return toast.error("File or URL is required")
        if (!grade) return toast.error("Grade is required")

        const formData = new FormData()
        formData.append('title', title)
        formData.append('type', type)
        formData.append('description', description)
        formData.append('grade', grade)
        if (classId !== "none") formData.append('class_id', classId)
        if (subjectId !== "none") formData.append('subject_id', subjectId)

        if (file) formData.append('file', file)
        if (url) formData.append('url', url)
        formData.append('allow_download', allowDownload.toString())

        try {
            setIsUploading(true)
            const res = await api.post('/materials', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            if (res.data.success) {
                toast.success("Material uploaded successfully")
                setOpen(false)
                fetchMaterials()
                setTitle("")
                setType("file")
                setFile(null)
                setUrl("")
                setDescription("")
                setGrade("1")
                setClassId("none")
                setSubjectId("none")
                setAllowDownload(true)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to upload material")
        } finally {
            setIsUploading(false)
        }
    }, [title, type, file, url, grade, classId, subjectId, description, allowDownload, fetchMaterials])

    const handleDeleteClick = useCallback((id: string) => {
        setItemToDelete(id)
        setDeleteDialogOpen(true)
    }, [])

    const confirmDelete = useCallback(async () => {
        if (!itemToDelete) return
        try {
            const res = await api.delete(`/materials/${itemToDelete}`)
            if (res.data.success) {
                toast.success("Deleted successfully")
                fetchMaterials()
                setDeleteDialogOpen(false)
                setItemToDelete(null)
            }
        } catch (error) {
            toast.error("Failed to delete")
        }
    }, [itemToDelete, fetchMaterials])

    const handleEditClick = useCallback((material: any) => {
        setEditingItem(material)
        setEditTitle(material.title || "")
        setEditType(material.type || "file")
        setEditDescription(material.description || "")
        setEditGrade(material.grade?.toString() || "1")
        setEditClassId(material.class_id?._id || "none")
        setEditSubjectId(material.subject_id?._id || "none")
        setEditAllowDownload(material.allow_download !== false)
        setEditFile(null)
        setEditOpen(true)
    }, [])

    const handleUpdate = useCallback(async () => {
        if (!editTitle) return toast.error("Title is required")

        const formData = new FormData()
        formData.append('title', editTitle)
        formData.append('type', editType)
        formData.append('description', editDescription)
        formData.append('grade', editGrade)
        if (editClassId !== "none") formData.append('class_id', editClassId)
        if (editSubjectId !== "none") formData.append('subject_id', editSubjectId)
        if (editFile) formData.append('file', editFile)
        formData.append('allow_download', editAllowDownload.toString())

        try {
            setIsEditing(true)
            const res = await api.put(`/materials/${editingItem._id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            if (res.data.success) {
                toast.success("Material updated successfully")
                setEditOpen(false)
                fetchMaterials()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to update material")
        } finally {
            setIsEditing(false)
        }
    }, [editTitle, editType, editDescription, editGrade, editClassId, editSubjectId, editFile, editAllowDownload, editingItem, fetchMaterials])

    const filteredMaterials = useMemo(() => {
        return materials.filter(m => {
            const matchesGrade = !filterGrade || m.grade?.toString() === filterGrade
            const matchesType = !filterType || m.type === filterType
            const matchesSearch = !search || m.title.toLowerCase().includes(search.toLowerCase()) || (m.description && m.description.toLowerCase().includes(search.toLowerCase()))
            return matchesGrade && matchesType && matchesSearch
        })
    }, [materials, filterGrade, filterType, search])

    return (
        <div className="container mx-auto py-8 px-6">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Uploads & Resources</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        {user?.role === 'student'
                            ? "View resources and files shared for your grade."
                            : "Share educational materials and files with students by grade or class."}
                    </p>
                </div>
                <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <div className="relative w-full md:w-[220px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search resources..."
                            className="pl-10 h-10 bg-muted/20 border-border/50"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <FilterMenu
                        label="Grade"
                        options={availableGrades}
                        currentValue={filterGrade}
                        onSelect={setFilterGrade}
                        className="w-full md:w-[120px]"
                    />
                    <FilterMenu
                        label="Type"
                        options={[
                            { label: "Files", value: "file" },
                            { label: "Videos", value: "video" },
                            { label: "Links", value: "link" }
                        ]}
                        currentValue={filterType}
                        onSelect={setFilterType}
                        className="w-full md:w-[120px]"
                    />
                    {isAuthorized && (
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button className="gap-2 shadow-lg shadow-primary/20 h-10">
                                    <Plus className="w-4 h-4" /> Upload
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Upload New Resource</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label>Title</Label>
                                        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Physics Chapter 1" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Target Grade</Label>
                                            <Select value={grade} onValueChange={handleGradeChange}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Grade" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {availableGrades.length === 0 ? (
                                                        <SelectItem value="none" disabled>No grades available</SelectItem>
                                                    ) : (
                                                        availableGrades.map((g) => (
                                                            <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                                                        ))
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Specific Class (Optional)</Label>
                                            <Select value={classId} onValueChange={setClassId}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">All Classes</SelectItem>
                                                    {Array.isArray(classes) && classes.filter(c => c.grade.toString() === grade).map(c => (
                                                        <SelectItem key={c._id} value={c._id}>{c.class_name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Subject (Optional)</Label>
                                        <Select value={subjectId} onValueChange={setSubjectId}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Subject" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">No Specific Subject</SelectItem>
                                                {Array.isArray(subjects) && subjects.map(s => (
                                                    <SelectItem key={s._id} value={s._id}>{s.subject_name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Type</Label>
                                        <Select value={type} onValueChange={(v: any) => setType(v)}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="file">File (PDF, Doc, etc.)</SelectItem>
                                                <SelectItem value="video">Video</SelectItem>
                                                <SelectItem value="link">External Link</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {type !== 'link' && (
                                        <div className="flex items-center space-x-2 py-2">
                                            <input
                                                type="checkbox"
                                                id="allow_download"
                                                checked={allowDownload}
                                                onChange={(e) => setAllowDownload(e.target.checked)}
className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                                            />
                                            <Label htmlFor="allow_download" className="cursor-pointer">Allow students to download this file</Label>
                                        </div>
                                    )}
                                    {type === 'link' ? (
                                        <div className="space-y-2">
                                            <Label>URL</Label>
                                            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Label>Select File</Label>
                                            <div
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                                className={`relative border-2 border-dashed rounded-lg p-6 transition-all cursor-pointer ${isDragging
                                                    ? 'border-primary bg-primary/5 scale-[1.02]'
                                                    : 'border-input hover:border-primary/50'
                                                    }`}
                                            >
                                                <input
                                                    type="file"
                                                    onChange={(e) => {
                                                        const selectedFile = e.target.files?.[0]
                                                        if (selectedFile) {
                                                            setFile(selectedFile)
                                                            toast.success(`File "${selectedFile.name}" selected`)
                                                        }
                                                    }}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                />
                                                <div className="text-center">
                                                    <File className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                                                    <p className="text-sm font-medium mb-1">
                                                        {file ? (
                                                            <span className="text-primary">📎 {file.name}</span>
                                                        ) : (
                                                            <>
                                                                <span className="text-primary">Click to browse</span> or drag and drop
                                                            </>
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {file ? `Size: ${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Drag your file here'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mt-2">
                                                <p className="text-xs font-semibold text-red-900 dark:text-red-100 mb-1.5">Allowed File Types:</p>
                                                <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
                                                    <span className="font-medium">Images:</span> JPG, PNG, GIF, WEBP<br />
                                                    <span className="font-medium">Documents:</span> PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT<br />
                                                    <span className="font-medium">Videos:</span> MP4, WEBM, MKV<br />
                                                    <span className="font-medium">Audio:</span> MP3
                                                </p>
                                                <p className="text-xs font-semibold text-red-900 dark:text-red-100 mt-2 mb-1">File Size Limit:</p>
                                                <p className="text-[11px] text-red-700 dark:text-red-300">Maximum 100 MB per file</p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="space-y-2">
                                        <Label>Description (Optional)</Label>
                                        <Input value={description} onChange={(e) => setDescription(e.target.value)} />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                                    <Button onClick={handleUpload} disabled={isUploading}>
                                        {isUploading ? "Uploading..." : "Publish Resource"}
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center p-12">
                    <LoadingSpinner />
                </div>
            ) : filteredMaterials.length === 0 ? (
                <EmptyState
                    title="No resources found"
                    description={search || filterGrade || filterType ? "No matches for your search criteria." : (user?.role === 'student'
                        ? "Your teachers haven't uploaded any resources for your grade yet."
                        : "Share materials with your students to see them listed here.")}
                    icon={GraduationCap}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMaterials.map((m) => (
                        <MaterialCard
                            key={m._id}
                            material={m}
                            isAuthorized={isAuthorized}
                            onDelete={handleDeleteClick}
                            onEdit={handleEditClick}
                            token={token}
                        />
                    ))}
                </div>
            )}
            {/* Edit Material Dialog */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Resource</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Title</Label>
                            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Grade</Label>
                                <Select value={editGrade} onValueChange={setEditGrade}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableGrades.map((g) => (
                                            <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Class (Optional)</Label>
                                <Select value={editClassId} onValueChange={setEditClassId}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">All Classes</SelectItem>
                                        {classes.filter(c => c.grade.toString() === editGrade).map(c => (
                                            <SelectItem key={c._id} value={c._id}>{c.class_name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Subject (Optional)</Label>
                            <Select value={editSubjectId} onValueChange={setEditSubjectId}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Specific Subject</SelectItem>
                                    {subjects.map(s => (
                                        <SelectItem key={s._id} value={s._id}>{s.subject_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Type</Label>
                            <Select value={editType} onValueChange={(v: any) => setEditType(v)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="file">File (PDF, Doc, etc.)</SelectItem>
                                    <SelectItem value="video">Video</SelectItem>
                                    <SelectItem value="link">External Link</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center space-x-2 py-2">
                            <input
                                type="checkbox"
                                id="edit_allow_download"
                                checked={editAllowDownload}
                                onChange={(e) => setEditAllowDownload(e.target.checked)}
                                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <Label htmlFor="edit_allow_download" className="cursor-pointer">Allow students to download this file</Label>
                        </div>
                        <div className="space-y-2">
                            <Label>Replace File (Optional)</Label>
                            <Input type="file" onChange={(e) => setEditFile(e.target.files?.[0] || null)} />
                            <p className="text-xs text-muted-foreground">Leave empty to keep current file.</p>
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdate} disabled={isEditing}>
                            {isEditing ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="max-w-[400px]">
                    <DialogHeader>
                        <DialogTitle>Confirm Deletion</DialogTitle>
                    </DialogHeader>
                    <div className="py-2 text-sm text-muted-foreground">
                        Are you sure you want to delete this resource? This action cannot be undone.
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={confirmDelete}>Delete Resource</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

