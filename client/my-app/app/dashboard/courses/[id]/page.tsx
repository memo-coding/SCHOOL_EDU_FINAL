"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    ArrowLeft, FileText, Video, Link as LinkIcon, Download, X,
    Plus, PlayCircle, File as FileIcon, MoreVertical, Trash, FileCheck, Lock,
    ListVideo, ChevronUp, ChevronDown, Edit, Loader2, Award, CheckCircle, SkipForward, ClipboardCheck, Unlock
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExamList } from "@/components/dashboard/courses/ExamList"
import { TakeExamDialog } from "@/components/dashboard/courses/TakeExamDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { VideoCommentSection } from "@/components/dashboard/courses/VideoCommentSection"
import { useLanguage } from "@/context/LanguageContext"
import { cn } from "@/lib/utils"

interface Material {
    _id: string
    title: string
    type: 'video' | 'file' | 'link'
    url: string
    file_path?: string
    description: string
    uploaded_at: string
    thumbnail?: string
}

interface LinkedExam {
    _id: string
    title: string
    type: 'exam' | 'homework'
    duration: number
    passingScore: number
    questions: any[]
    linked_material_id: string
    isCompleted?: boolean
    score?: number
    totalPoints?: number
}

interface Course {
    _id: string
    title: string
    description: string
    teacher_id: string
    is_free: boolean
    price: number
    has_access?: boolean
    thumbnail?: string
    materials: Material[]
    class_subject_id: {
        subject_id: { name: string }
        academic_year: string
    }
}

export default function CourseDetailsPage() {
    const { id } = useParams()
    const router = useRouter()
    const { user, token } = useAppSelector((state) => state.auth)
    const [course, setCourse] = useState<Course | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isAddOpen, setIsAddOpen] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [selectedVideoIndex, setSelectedVideoIndex] = useState(0)
    const [isPlaylistOpen, setIsPlaylistOpen] = useState(true)
    const { t, dir } = useLanguage()
    const playlistRef = useRef<HTMLDivElement>(null)

    // Exam data for indicators
    const [courseExams, setCourseExams] = useState<LinkedExam[]>([])

    // Form State
    const [materialTitle, setMaterialTitle] = useState("")
    const [materialType, setMaterialType] = useState<"video" | "file" | "link">("file")
    const [materialDesc, setMaterialDesc] = useState("")
    const [file, setFile] = useState<File | null>(null)
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
    const [fileKey, setFileKey] = useState(Date.now())
    const [url, setUrl] = useState("")

    // Edit State
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState<string | null>(null)

    // Purchase Dialog State
    const [isPurchaseOpen, setIsPurchaseOpen] = useState(false)

    useEffect(() => {
        if (id) {
            fetchCourseDetails()
            fetchCourseExams()
        }
    }, [id])

    // Fetch exams linked to this course
    const fetchCourseExams = async () => {
        try {
            const res = await api.get(`/exams/course/${id}`)
            if (res.data.success) {
                setCourseExams(res.data.data)
            }
        } catch (error) {
            console.error('Failed to load course exams:', error)
        }
    }

    // Build a map: material_id -> linked exam
    const examsByMaterialId = useCallback(() => {
        const map: Record<string, LinkedExam> = {}
        courseExams.forEach(exam => {
            if (exam.linked_material_id) {
                map[exam.linked_material_id] = exam
            }
        })
        return map
    }, [courseExams])

    const materialExamMap = examsByMaterialId()

    const fetchCourseDetails = async () => {
        try {
            const res = await api.get('/courses')
            if (res.data.success) {
                const found = res.data.data.find((c: Course) => c._id === id)
                if (found) {
                    // Redirect students who don't have access to paid courses
                    const isStudentLocked = user?.role === 'student' && !found.is_free && found.has_access === false;
                    if (isStudentLocked) {
                        router.replace('/dashboard/courses')
                        return;
                    }
                    setCourse(found)
                }
                else toast.error("Course not found")
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to load course details")
        } finally {
            setIsLoading(false)
        }
    }

    const handleUpload = async () => {
        if (!course) return

        try {
            setIsUploading(true)
            const formData = new FormData()
            formData.append('title', materialTitle)
            formData.append('type', materialType)
            formData.append('description', materialDesc)
            if (url) formData.append('url', url)
            if (file) formData.append('file', file)
            if (thumbnailFile) formData.append('thumbnail', thumbnailFile)

            const res = await api.post(`/courses/${course._id}/materials`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (res.data.success) {
                toast.success("Material added successfully")
                setIsAddOpen(false)
                setCourse(res.data.data)
                resetForm()
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to upload material")
        } finally {
            setIsUploading(false)
        }
    }

    const handleUpdate = async () => {
        if (!course || !editingMaterialId) return

        try {
            setIsUploading(true)
            const formData = new FormData()
            formData.append('title', materialTitle)
            formData.append('type', materialType)
            formData.append('description', materialDesc)
            if (url) formData.append('url', url)
            if (file) formData.append('file', file)
            if (thumbnailFile) formData.append('thumbnail', thumbnailFile)

            const res = await api.put(`/courses/${course._id}/materials/${editingMaterialId}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (res.data.success) {
                toast.success("Material updated successfully")
                setIsEditOpen(false)
                setCourse(res.data.data)
                resetForm()
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to update material")
        } finally {
            setIsUploading(false)
        }
    }

    const handleDelete = async (materialId: string) => {
        if (!course || !confirm("Are you sure you want to delete this material?")) return

        try {
            setIsDeleting(materialId)
            const res = await api.delete(`/courses/${course._id}/materials/${materialId}`)
            if (res.data.success) {
                toast.success("Material deleted successfully")
                setCourse(res.data.data)
                // If we deleted the currently selected video, reset selection
                if (selectedVideoIndex >= (res.data.data.materials.filter((m: Material) => m.type === 'video').length)) {
                    setSelectedVideoIndex(0)
                }
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to delete material")
        } finally {
            setIsDeleting(null)
        }
    }

    const openEditModal = (material: Material) => {
        setEditingMaterialId(material._id)
        setMaterialTitle(material.title)
        setMaterialType(material.type)
        setMaterialDesc(material.description || "")
        setUrl(material.url || "")
        setFile(null)
        setThumbnailFile(null)
        setFileKey(Date.now())
        setIsEditOpen(true)
    }

    const resetForm = () => {
        setMaterialTitle("")
        setMaterialType("file")
        setMaterialDesc("")
        setFile(null)
        setThumbnailFile(null)
        setFileKey(Date.now())
        setUrl("")
        setEditingMaterialId(null)
    }

    if (isLoading) return (
        <div className="flex justify-center items-center h-[50vh]">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
    )

    if (!course) return (
        <div className="p-8 text-center text-muted-foreground">Course not found</div>
    )

    const isTeacher = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'system_owner'
    const isStudent = user?.role === 'student'
    const isLocked = isStudent && !course.is_free && course.has_access === false

    // Group materials
    const videos = course.materials.filter(m => m.type === 'video')
    const files = course.materials.filter(m => m.type !== 'video')

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-6">
            <Button variant="ghost" onClick={() => router.back()} className="mb-4 pl-0 hover:pl-2 transition-all">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Courses
            </Button>

            <div className="flex justify-between items-start">
                <div className="space-y-2">
                    {(course.class_subject_id?.subject_id as any)?.subject_name && (
                        <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5">
                            {(course.class_subject_id?.subject_id as any)?.subject_name}
                        </Badge>
                    )}
                    <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
                    <p className="text-muted-foreground max-w-2xl text-lg">{course.description}</p>
                    {course.is_free ? (
                        <Badge variant="outline" className="mt-2 bg-green-500/10 text-green-600 border-green-500/20 text-sm">
                            <Unlock className="w-3.5 h-3.5 me-1" />
                            {t('freeCourse')}
                        </Badge>
                    ) : (
                        <Badge variant="outline" className="mt-2 bg-amber-500/10 text-amber-600 border-amber-500/20 text-sm">
                            <Lock className="w-3.5 h-3.5 me-1" />
                            {course.price} {dir === 'rtl' ? 'ج.م' : 'LE'}
                        </Badge>
                    )}
                </div>
                {isTeacher && (
                    <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 shadow-lg">
                                <Plus className="w-4 h-4" /> Add Material
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add Course Material</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Title</Label>
                                    <Input value={materialTitle || ""} onChange={(e) => setMaterialTitle(e.target.value)} placeholder="Lesson title" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <Select value={materialType} onValueChange={(v: any) => setMaterialType(v)}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="file">File (PDF, Doc)</SelectItem>
                                            <SelectItem value="video">Video</SelectItem>
                                            <SelectItem value="link">External Link</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <Textarea value={materialDesc || ""} onChange={(e) => setMaterialDesc(e.target.value)} />
                                </div>

                                {materialType === 'link' ? (
                                    <div key="link-input" className="space-y-2">
                                        <Label>URL</Label>
                                        <Input value={url || ""} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                                    </div>
                                ) : (
                                    <div key="file-input" className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>File Upload</Label>
                                            <Input type="file" key={fileKey} onChange={(e) => setFile(e.target.files?.[0] || null)} />
                                        </div>
                                        {materialType === 'video' && (
                                            <div className="space-y-2">
                                                <Label>Video Thumbnail (Optional)</Label>
                                                <Input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => { setIsAddOpen(false); resetForm(); }}>Cancel</Button>
                                <Button onClick={handleUpload} disabled={isUploading || !materialTitle}>
                                    {isUploading ? "Uploading..." : "Add Content"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
                {isTeacher && (
                    <Dialog open={isEditOpen} onOpenChange={(open) => {
                        setIsEditOpen(open);
                        if (!open) resetForm();
                    }}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Edit Course Material</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Title</Label>
                                    <Input value={materialTitle || ""} onChange={(e) => setMaterialTitle(e.target.value)} placeholder="Lesson title" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <Select value={materialType} onValueChange={(v: any) => setMaterialType(v)}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="file">File (PDF, Doc)</SelectItem>
                                            <SelectItem value="video">Video</SelectItem>
                                            <SelectItem value="link">External Link</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <Textarea value={materialDesc || ""} onChange={(e) => setMaterialDesc(e.target.value)} />
                                </div>

                                {materialType === 'link' ? (
                                    <div key="link-input" className="space-y-2">
                                        <Label>URL</Label>
                                        <Input value={url || ""} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                                    </div>
                                ) : (
                                    <div key="file-input" className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>File Upload (Leave empty to keep existing)</Label>
                                            <Input type="file" key={fileKey} onChange={(e) => setFile(e.target.files?.[0] || null)} />
                                        </div>
                                        {materialType === 'video' && (
                                            <div className="space-y-2">
                                                <Label>Video Thumbnail (Optional, leave empty to keep existing)</Label>
                                                <Input type="file" key={fileKey + 1} accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                                <Button onClick={handleUpdate} disabled={isUploading || !materialTitle}>
                                    {isUploading ? "Updating..." : "Save Changes"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {isLocked ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-6">
                    <div className="w-24 h-24 rounded-full bg-amber-500/10 flex items-center justify-center">
                        <Lock className="w-12 h-12 text-amber-500" />
                    </div>
                    <div className="text-center space-y-2 max-w-md">
                        <h2 className="text-2xl font-bold">{t('courseLockedTitle')}</h2>
                        <p className="text-muted-foreground">{t('courseLockedDesc')}</p>
                    </div>
                    <Dialog open={isPurchaseOpen} onOpenChange={setIsPurchaseOpen}>
                        <DialogTrigger asChild>
                            <Button size="lg" className="gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold px-8 py-6 rounded-xl shadow-lg shadow-amber-600/20 text-lg transition-all hover:scale-105">
                                <Lock className="w-5 h-5" />
                                {t('buyCourse')} - {course.price} {dir === 'rtl' ? 'ج.م' : 'LE'}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md text-center">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-bold text-center">{t('purchaseCourseTitle')}</DialogTitle>
                            </DialogHeader>
                            <div className="py-6 space-y-4">
                                <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                                    <Award className="w-8 h-8 text-amber-600" />
                                </div>
                                <p className="text-muted-foreground text-lg leading-relaxed">
                                    {t('purchaseInstructions')}
                                </p>
                            </div>
                            <DialogFooter className="sm:justify-center flex-col sm:flex-row gap-2">
                                <Button onClick={() => setIsPurchaseOpen(false)} className="w-full sm:w-auto px-8" size="lg">
                                    {t('close')}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            ) : (

                <Tabs defaultValue="materials" className="w-full">
                    <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
                        <TabsTrigger value="materials" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-base">
                            Materials & Files
                        </TabsTrigger>
                        <TabsTrigger value="videos" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-base">
                            Video Lessons
                        </TabsTrigger>
                        <TabsTrigger value="exams" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-base">
                            Exams & Quizzes
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="materials" className="pt-6">
                        {files.length === 0 ? (
                            <div className="text-center py-12 border rounded-xl border-dashed bg-secondary/20">
                                <FileIcon className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                                <p className="text-muted-foreground">No files uploaded yet.</p>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {files.map((item) => (
                                    <Card key={item._id} className="group hover:border-primary/50 transition-colors">
                                        <CardContent className="p-4 flex items-center justify-between">
                                            <div className="flex items-start gap-4">
                                                <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                                                    {item.type === 'link' ? <LinkIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                                                </div>
                                                <div>
                                                    <h4 className="font-semibold group-hover:text-blue-600 transition-colors">{item.title}</h4>
                                                    <p className="text-sm text-muted-foreground">{item.description}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {item.type === 'link' ? (
                                                    <Button variant="outline" size="sm" asChild>
                                                        <a href={item.url} target="_blank" rel="noopener noreferrer">
                                                            Visit Link
                                                            <LinkIcon className="w-3 h-3 ml-2" />
                                                        </a>
                                                    </Button>
                                                ) : (
                                                    <div className="flex gap-2">
                                                        <Button variant="outline" size="sm" asChild>
                                                            <a
                                                                href={`/api/download/view/${(item.file_path || item.url).replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                            >
                                                                View
                                                                <FileText className="w-3 h-3 ml-2" />
                                                            </a>
                                                        </Button>
                                                        <Button variant="outline" size="sm" asChild>
                                                            <a
                                                                href={`/api/download/${(item.file_path || item.url).replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                                                                download
                                                            >
                                                                Download
                                                                <Download className="w-3 h-3 ml-2" />
                                                            </a>
                                                        </Button>
                                                    </div>
                                                )}
                                                {isTeacher && (
                                                    <>
                                                        <Button variant="ghost" size="icon" onClick={() => openEditModal(item)}>
                                                            <Edit className="w-4 h-4 text-muted-foreground hover:text-primary" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(item._id)} disabled={isDeleting === item._id}>
                                                            {isDeleting === item._id ? <Loader2 className="w-4 h-4 animate-spin text-destructive" /> : <Trash className="w-4 h-4 text-muted-foreground hover:text-destructive" />}
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="videos" className="pt-6">
                        {videos.length === 0 ? (
                            <div className="text-center py-12 border rounded-xl border-dashed bg-secondary/20">
                                <Video className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                                <p className="text-muted-foreground">No videos uploaded yet.</p>
                            </div>
                        ) : (() => {
                            const currentVideo = videos[selectedVideoIndex] || videos[0];
                            const videoSrc = (currentVideo.file_path || currentVideo.url).startsWith('http')
                                ? (currentVideo.file_path || currentVideo.url)
                                : `/api/download/view/${(currentVideo.file_path || currentVideo.url).replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
                            return (
                                <div className="flex flex-col lg:flex-row gap-4">
                                    {/* Main Video Player Area */}
                                    <div className={cn("flex-1 min-w-0", isPlaylistOpen ? "lg:w-[65%]" : "lg:w-full")}>
                                        <div className="rounded-xl overflow-hidden bg-black shadow-2xl">
                                            <div className="aspect-video relative">
                                                <video
                                                    key={currentVideo._id}
                                                    src={videoSrc}
                                                    poster={currentVideo.thumbnail ? `/api/download/view/${currentVideo.thumbnail.replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}` : undefined}
                                                    className="w-full h-full object-contain bg-black"
                                                    controls
                                                    autoPlay
                                                />
                                            </div>
                                        </div>

                                        {/* Video Info */}
                                        <div className="mt-4 space-y-3">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="space-y-1 min-w-0">
                                                    <h2 className="text-xl font-bold leading-tight">{currentVideo.title}</h2>
                                                    <p className="text-sm text-muted-foreground">
                                                        {t('lesson')} {selectedVideoIndex + 1} {t('of') || 'of'} {videos.length}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {/* Take Quiz/Exam button aligned right of title */}
                                                    {materialExamMap[currentVideo._id] && (() => {
                                                        const linkedExam = materialExamMap[currentVideo._id];
                                                        const examLabel = linkedExam.type === 'homework' ? 'Homework' : 'Quiz';
                                                        return linkedExam.isCompleted ? (
                                                            <div className="px-5 py-2 rounded-xl bg-green-100 dark:bg-green-900 border border-green-300 dark:border-green-700 font-bold text-lg shadow-sm flex items-center gap-2" style={{ color: '#166534' /* Tailwind green-800 */ }}>
                                                                <CheckCircle className="w-5 h-5 flex-shrink-0" style={{ color: '#16a34a' /* Tailwind green-600 */ }} />
                                                                <span className="whitespace-nowrap flex-1" style={{ color: '#166534' }}>
                                                                    {examLabel} Score: {linkedExam.score}/{linkedExam.totalPoints}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <TakeExamDialog
                                                                key={linkedExam._id} // Fixes the bug where old exam was shown when video changed
                                                                examId={linkedExam._id}
                                                                courseId={course._id}
                                                                onSuccess={fetchCourseExams}
                                                                trigger={
                                                                    <Button className="gap-2 shadow-lg shadow-primary/20 font-bold px-5 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 transition-all">
                                                                        <ClipboardCheck className="w-4 h-4" />
                                                                        Take {examLabel}
                                                                    </Button>
                                                                }
                                                            />
                                                        );
                                                    })()}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="shrink-0 lg:hidden"
                                                        onClick={() => setIsPlaylistOpen(!isPlaylistOpen)}
                                                    >
                                                        <ListVideo className="w-5 h-5" />
                                                    </Button>
                                                </div>
                                            </div>
                                            {currentVideo.description && (
                                                <p className="text-sm text-muted-foreground leading-relaxed bg-secondary/30 rounded-lg p-3">
                                                    {currentVideo.description}
                                                </p>
                                            )}
                                        </div>
                                        {/* Comments Section */}
                                        <div className="mt-6 border-t pt-6">
                                            <VideoCommentSection
                                                courseId={course._id}
                                                materialId={currentVideo._id}
                                            />
                                        </div>
                                    </div>

                                    {/* Playlist Sidebar */}
                                    {isPlaylistOpen && (
                                        <div className="lg:w-[360px] shrink-0">
                                            <Card className="overflow-hidden border-border/60 shadow-lg sticky top-4">
                                                {/* Playlist Header */}
                                                <div className="p-4 border-b bg-secondary/30">
                                                    <div className="flex items-center justify-between">
                                                        <div className="min-w-0">
                                                            <h3 className="font-bold text-sm truncate">{course.title}</h3>
                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                {selectedVideoIndex + 1} / {videos.length} • {videos.length} {videos.length === 1 ? 'video' : 'videos'}
                                                            </p>
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="shrink-0 h-8 w-8 hidden lg:flex"
                                                            onClick={() => setIsPlaylistOpen(false)}
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                {/* Playlist Items */}
                                                <ScrollArea className="max-h-[65vh]" ref={playlistRef}>
                                                    <div className="flex flex-col">
                                                        {videos.map((video, index) => (
                                                            <button
                                                                key={video._id}
                                                                onClick={() => setSelectedVideoIndex(index)}
                                                                className={cn(
                                                                    "flex items-start gap-3 p-3 text-left transition-all duration-200 hover:bg-accent/60 group/item w-full",
                                                                    index === selectedVideoIndex
                                                                        ? "bg-primary/10 border-l-[3px] border-l-primary"
                                                                        : "border-l-[3px] border-l-transparent"
                                                                )}
                                                            >
                                                                {/* Index Number */}
                                                                <span className={cn(
                                                                    "text-xs font-medium mt-1 w-5 text-center shrink-0",
                                                                    index === selectedVideoIndex ? "text-primary" : "text-muted-foreground"
                                                                )}>
                                                                    {index === selectedVideoIndex ? (
                                                                        <PlayCircle className="w-4 h-4 text-primary" />
                                                                    ) : (
                                                                        index + 1
                                                                    )}
                                                                </span>
                                                                {/* Thumbnail Placeholder */}
                                                                <div className="w-[100px] h-[56px] rounded-md bg-secondary/60 shrink-0 overflow-hidden flex items-center justify-center relative group-hover/item:ring-1 group-hover/item:ring-primary/30 transition-all">
                                                                    {video.thumbnail ? (
                                                                        <img
                                                                            src={`/api/download/view/${video.thumbnail.replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                                                                            alt=""
                                                                            className="absolute inset-0 w-full h-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
                                                                    )}
                                                                    <PlayCircle className={cn(
                                                                        "z-10 w-7 h-7 transition-colors",
                                                                        index === selectedVideoIndex ? "text-primary" : "text-muted-foreground/40 group-hover/item:text-primary/60"
                                                                    )} />
                                                                </div>
                                                                {/* Video Info */}
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex justify-between items-start">
                                                                        <p className={cn(
                                                                            "text-sm font-medium line-clamp-2 leading-snug pe-2",
                                                                            index === selectedVideoIndex ? "text-primary" : "group-hover/item:text-foreground"
                                                                        )}>
                                                                            {video.title}
                                                                        </p>
                                                                        {isTeacher && (
                                                                            <div className="flex shrink-0 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); openEditModal(video); }}>
                                                                                    <Edit className="w-3 h-3 text-muted-foreground hover:text-primary" />
                                                                                </Button>
                                                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleDelete(video._id); }} disabled={isDeleting === video._id}>
                                                                                    {isDeleting === video._id ? <Loader2 className="w-3 h-3 animate-spin text-destructive" /> : <Trash className="w-3 h-3 text-muted-foreground hover:text-destructive" />}
                                                                                </Button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    {video.description && (
                                                                        <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                                                                            {video.description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                                {/* Prev/Next Navigation */}
                                                <div className="p-2 border-t flex gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="flex-1 text-xs"
                                                        disabled={selectedVideoIndex === 0}
                                                        onClick={() => setSelectedVideoIndex(i => Math.max(0, i - 1))}
                                                    >
                                                        <ChevronUp className="w-4 h-4 me-1" />
                                                        {t('previous') || 'Previous'}
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="flex-1 text-xs"
                                                        disabled={selectedVideoIndex === videos.length - 1}
                                                        onClick={() => setSelectedVideoIndex(i => Math.min(videos.length - 1, i + 1))}
                                                    >
                                                        {t('next') || 'Next'}
                                                        <ChevronDown className="w-4 h-4 ms-1" />
                                                    </Button>
                                                </div>
                                            </Card>
                                        </div>
                                    )}

                                    {/* Collapsed Playlist Toggle (Desktop only) */}
                                    {!isPlaylistOpen && (
                                        <div className="hidden lg:block">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="gap-2 sticky top-4"
                                                onClick={() => setIsPlaylistOpen(true)}
                                            >
                                                <ListVideo className="w-4 h-4" />
                                                {videos.length} videos
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </TabsContent>
                    <TabsContent value="exams" className="pt-6">
                        {course && <ExamList courseId={course._id} materials={course.materials} courseInfo={{
                            classId: (course.class_subject_id as any)?.class_id?._id,
                            subjectId: (course.class_subject_id as any)?.subject_id?._id,
                            grade: (course.class_subject_id as any)?.class_id?.grade,
                            className: (course.class_subject_id as any)?.class_id?.class_name,
                            subjectName: (course.class_subject_id as any)?.subject_id?.subject_name,
                        }} />}
                    </TabsContent>
                </Tabs>

            )}
        </div>
    )
}
