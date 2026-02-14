"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    ArrowLeft, FileText, Video, Link as LinkIcon, Download,
    Plus, PlayCircle, File as FileIcon, MoreVertical, Trash, FileCheck
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExamList } from "@/components/dashboard/courses/ExamList"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { VideoCommentSection } from "@/components/dashboard/courses/VideoCommentSection"

interface Material {
    _id: string
    title: string
    type: 'video' | 'file' | 'link'
    url: string
    file_path?: string
    description: string
    uploaded_at: string
}

interface Course {
    _id: string
    title: string
    description: string
    teacher_id: string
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

    // Form State
    const [materialTitle, setMaterialTitle] = useState("")
    const [materialType, setMaterialType] = useState<"video" | "file" | "link">("file")
    const [materialDesc, setMaterialDesc] = useState("")
    const [file, setFile] = useState<File | null>(null)
    const [url, setUrl] = useState("")

    useEffect(() => {
        if (id) fetchCourseDetails()
    }, [id])

    const fetchCourseDetails = async () => {
        try {
            // Since our getCourses endpoint is list-based, we might need a specific GET /courses/:id
            // Or we just filter from list if we didn't implement getById.
            // Oh, I only implemented getCourses (list). I should update backend to support GET /:id or just filter client side if list is small.
            // Wait, for scalability, GET /:id is better. I'll modify backend or adding a quick route right now?
            // Actually, I can just use the list endpoint and find it client side for now, 
            // BUT wait, I need the materials which might not be fully populated in the list view?
            // The list view populated everything. So I can just re-use GET /courses and find by ID.
            // Wait, I can't rely on getting ALL courses if I'm a student (I only get my classes).
            // Yes, I get my classes courses. So fetching all my courses and filtering by ID works.

            const res = await api.get('/courses')
            if (res.data.success) {
                const found = res.data.data.find((c: Course) => c._id === id)
                if (found) setCourse(found)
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

            const res = await api.post(`/courses/${course._id}/materials`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (res.data.success) {
                toast.success("Material added successfully")
                setIsAddOpen(false)
                // Refresh data manually or update state
                // Since response returns updated course, use it
                setCourse(res.data.data)

                // Reset form
                setMaterialTitle("")
                setMaterialType("file")
                setMaterialDesc("")
                setFile(null)
                setUrl("")
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to upload material")
        } finally {
            setIsUploading(false)
        }
    }

    if (isLoading) return (
        <div className="flex justify-center items-center h-[50vh]">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
    )

    if (!course) return (
        <div className="p-8 text-center text-muted-foreground">Course not found</div>
    )

    const isTeacher = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin'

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
                    {course.class_subject_id?.subject_id?.name && (
                        <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5">
                            {course.class_subject_id?.subject_id?.name}
                        </Badge>
                    )}
                    <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
                    <p className="text-muted-foreground max-w-2xl text-lg">{course.description}</p>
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
                                    <Input value={materialTitle} onChange={(e) => setMaterialTitle(e.target.value)} placeholder="Lesson title" />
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
                                    <Textarea value={materialDesc} onChange={(e) => setMaterialDesc(e.target.value)} />
                                </div>

                                {materialType === 'link' ? (
                                    <div className="space-y-2">
                                        <Label>URL</Label>
                                        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <Label>File Upload</Label>
                                        <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                                <Button onClick={handleUpload} disabled={isUploading || !materialTitle}>
                                    {isUploading ? "Uploading..." : "Add Content"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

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
                                                        href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${(item.file_path || item.url).replace(/^\/uploads\//, '')}?token=${token}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        View
                                                        <FileText className="w-3 h-3 ml-2" />
                                                    </a>
                                                </Button>
                                                <Button variant="outline" size="sm" asChild>
                                                    <a
                                                        href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/${(item.file_path || item.url).replace(/^\/uploads\//, '')}?token=${token}`}
                                                        download
                                                    >
                                                        Download
                                                        <Download className="w-3 h-3 ml-2" />
                                                    </a>
                                                </Button>
                                            </div>
                                        )}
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
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {videos.map((video) => (
                                <Card key={video._id} className="overflow-hidden group">
                                    <div className="aspect-video bg-black relative flex items-center justify-center group-hover:opacity-95 transition-opacity cursor-pointer">
                                        {/* Since we don't have thumbnails, we show a play button overlay on a placeholder or the actual video if we wanted to embed */}
                                        {/* Simplest: Native Video Player */}
                                        <video
                                            src={
                                                (video.file_path || video.url).startsWith('http')
                                                    ? (video.file_path || video.url)
                                                    : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${(video.file_path || video.url).replace(/^\/uploads\//, '')}?token=${token}`
                                            }
                                            className="w-full h-full object-cover"
                                            controls
                                            poster="/api/placeholder/400/320"
                                        />
                                    </div>
                                    <CardContent className="p-4">
                                        <h4 className="font-semibold mb-1 line-clamp-1">{video.title}</h4>
                                        <p className="text-sm text-muted-foreground line-clamp-2">{video.description}</p>
                                    </CardContent>

                                    {/* Video Comments */}
                                    <div className="px-4 pb-6 border-t pt-4">
                                        <VideoCommentSection
                                            courseId={course._id}
                                            materialId={video._id}
                                        />
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="exams" className="pt-6">
                    {course && <ExamList courseId={course._id} materials={course.materials} />}
                </TabsContent>
            </Tabs>
        </div>
    )
}
