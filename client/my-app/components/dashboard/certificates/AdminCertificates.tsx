"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Award, CheckCircle, Clock, FileText, User, Search, RefreshCcw, Plus, Eye, Printer, Trash2, Filter } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { CertificateView } from "./CertificateView"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface Certificate {
    _id: string
    student_id: {
        _id: string
        username: string
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    exam_id?: {
        _id: string
        title: string
    }
    title?: string
    status: 'PENDING' | 'ISSUED'
    certificate_number?: string
    issued_at?: string
    createdAt: string
    metadata?: {
        grade_achieved?: string
        score_percentage?: number
        department?: string
        job_title?: string
        template?: 'classic' | 'modern' | 'luxury'
    }
}

interface Student {
    _id: string
    user_id: {
        personal_info: {
            first_name: string
            last_name: string
        }
        username: string
    }
}

export function AdminCertificates() {
    const { t, language } = useLanguage()
    const [pending, setPending] = useState<Certificate[]>([])
    const [issued, setIssued] = useState<Certificate[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [students, setStudents] = useState<Student[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Form state
    const [formData, setFormData] = useState({
        student_id: "",
        title: "",
        grade_achieved: "",
        score_percentage: "",
        department: "",
        job_title: "",
        template: "classic"
    })

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true)
            const [pRes, iRes] = await Promise.all([
                api.get("/certificates/pending"),
                api.get("/certificates/issued")
            ])
            if (pRes.data.success) setPending(pRes.data.data)
            if (iRes.data.success) setIssued(iRes.data.data)
        } catch (error) {
            console.error(error)
            toast.error("Failed to load certificates")
        } finally {
            setIsLoading(false)
        }
    }, [])

    const fetchStudents = async () => {
        try {
            const res = await api.get("/students?limit=100")
            if (res.data.success) {
                setStudents(res.data.data.students)
            }
        } catch (error) {
            console.error("Failed to fetch students", error)
        }
    }

    useEffect(() => {
        fetchData()
        fetchStudents()
    }, [fetchData])

    const handleIssue = async (id: string) => {
        try {
            const res = await api.post(`/certificates/${id}/issue`)
            if (res.data.success) {
                toast.success("Certificate issued successfully")
                fetchData()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to issue")
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this certificate? This action cannot be undone.")) return
        try {
            const res = await api.delete(`/certificates/${id}`)
            if (res.data.success) {
                toast.success("Certificate deleted successfully")
                fetchData()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to delete")
        }
    }

    const handleCreateManual = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.student_id || !formData.title) {
            toast.error("Student and Title are required")
            return
        }

        try {
            setIsSubmitting(true)
            const res = await api.post("/certificates/manual", {
                ...formData,
                score_percentage: formData.score_percentage ? Number(formData.score_percentage) : undefined,
                grade_achieved: formData.grade_achieved === 'none' ? undefined : formData.grade_achieved,
                department: formData.department === 'none' ? undefined : formData.department,
                job_title: formData.job_title === 'none' ? undefined : formData.job_title
            })
            if (res.data.success) {
                toast.success("Manual certificate created successfully")
                setIsCreateModalOpen(false)
                setFormData({
                    student_id: "",
                    title: "",
                    grade_achieved: "",
                    score_percentage: "",
                    department: "",
                    job_title: "",
                    template: "classic"
                })
                fetchData()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to create certificate")
        } finally {
            setIsSubmitting(false)
        }
    }

    const filteredPending = pending.filter(c =>
        (c.student_id?.personal_info?.first_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (c.exam_id?.title || c.title || '').toLowerCase().includes(search.toLowerCase())
    )

    const filteredIssued = issued.filter(c =>
        (c.student_id?.personal_info?.first_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (c.exam_id?.title || c.title || '').toLowerCase().includes(search.toLowerCase()) ||
        c.certificate_number?.toLowerCase().includes(search.toLowerCase())
    )

    if (isLoading) return <div className="flex justify-center p-12"><LoadingSpinner /></div>

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-primary/5 p-6 rounded-2xl border border-primary/10">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Certificate Management</h2>
                    <p className="text-muted-foreground">Approve and issue certificates for students.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search students or exams..."
                            className="pl-8 w-[250px] bg-background"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" size="icon" onClick={fetchData}><RefreshCcw className="h-4 w-4" /></Button>

                    <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2">
                                <Plus className="h-4 w-4" /> Manual Certificate
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Create manual certificate</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleCreateManual} className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Student</Label>
                                    <Select
                                        value={formData.student_id}
                                        onValueChange={(v) => setFormData(prev => ({ ...prev, student_id: v }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a student" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {students.map((student) => (
                                                <SelectItem key={student._id} value={student._id}>
                                                    {student.user_id.personal_info.first_name} {student.user_id.personal_info.last_name} (@{student.user_id.username})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Certificate Title</Label>
                                    <Input
                                        placeholder="e.g. Course Completion, Appreciation"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Grade (Optional)</Label>
                                        <Select
                                            value={formData.grade_achieved}
                                            onValueChange={(v) => setFormData(prev => ({ ...prev, grade_achieved: v }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Grade" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                <SelectItem value="Excellent">Excellent</SelectItem>
                                                <SelectItem value="Very Good">Very Good</SelectItem>
                                                <SelectItem value="Good">Good</SelectItem>
                                                <SelectItem value="Pass">Pass</SelectItem>
                                                <SelectItem value="A+">A+</SelectItem>
                                                <SelectItem value="A">A</SelectItem>
                                                <SelectItem value="B">B</SelectItem>
                                                <SelectItem value="C">C</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Score % (Optional)</Label>
                                        <Input
                                            type="number"
                                            placeholder="100"
                                            value={formData.score_percentage}
                                            onChange={(e) => setFormData(prev => ({ ...prev, score_percentage: e.target.value }))}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Department (Optional)</Label>
                                        <Select
                                            value={formData.department}
                                            onValueChange={(v) => setFormData(prev => ({ ...prev, department: v }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Dept" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                <SelectItem value="Academic">Academic</SelectItem>
                                                <SelectItem value="Administration">Administration</SelectItem>
                                                <SelectItem value="Finance">Finance</SelectItem>
                                                <SelectItem value="IT">IT</SelectItem>
                                                <SelectItem value="Operations">Operations</SelectItem>
                                                <SelectItem value="HR">HR</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Job Title (Optional)</Label>
                                        <Select
                                            value={formData.job_title}
                                            onValueChange={(v) => setFormData(prev => ({ ...prev, job_title: v }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Title" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                <SelectItem value="Teacher">Teacher</SelectItem>
                                                <SelectItem value="Coordinator">Coordinator</SelectItem>
                                                <SelectItem value="Supervisor">Supervisor</SelectItem>
                                                <SelectItem value="Manager">Manager</SelectItem>
                                                <SelectItem value="Accountant">Accountant</SelectItem>
                                                <SelectItem value="Assistant">Assistant</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Certificate Template</Label>
                                    <Select
                                        value={formData.template}
                                        onValueChange={(v) => setFormData(prev => ({ ...prev, template: v }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Template" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="classic">Classic (Gold)</SelectItem>
                                            <SelectItem value="modern">Modern (Blue/Silver)</SelectItem>
                                            <SelectItem value="luxury">Luxury (Navy/Silver)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <DialogFooter>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? <LoadingSpinner size="sm" className="mr-2" /> : null}
                                        Create Certificate
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <Tabs defaultValue="pending" className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
                    <TabsTrigger value="pending" className="gap-2">
                        Pending
                        <Badge variant="secondary" className="px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center">
                            {pending.length}
                        </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="issued">Issued</TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="mt-6">
                    {filteredPending.length === 0 ? (
                        <EmptyState title="No pending certificates" description="No new students need certificates at this time." icon={Award} />
                    ) : (
                        <Card>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Exam / Title</TableHead>
                                        <TableHead className="text-center">Score</TableHead>
                                        <TableHead className="text-center">Date</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredPending.map((cert) => (
                                        <TableRow key={cert._id}>
                                            <TableCell>
                                                <div className="flex flex-col font-medium">
                                                    {(cert.student_id?.personal_info?.first_name || 'N/A')} {(cert.student_id?.personal_info?.last_name || '')}
                                                    <span className="text-xs text-muted-foreground">@{cert.student_id?.username || 'unknown'}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>{cert.exam_id?.title || cert.title}</TableCell>
                                            <TableCell className="text-center">
                                                <div className="flex flex-col items-center">
                                                    <span className="font-bold text-green-600">{cert.metadata?.score_percentage}%</span>
                                                    {cert.metadata?.grade_achieved && (
                                                        <Badge variant="outline" className="text-[10px] h-4">Grade {cert.metadata?.grade_achieved}</Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center text-sm text-muted-foreground">
                                                {new Date(cert.createdAt).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell className="text-right flex items-center justify-end gap-2 text-right">
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:text-primary/80 hover:bg-primary/10">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <CertificateView certificate={cert as any} />
                                                </Dialog>
                                                <Button size="sm" onClick={() => handleIssue(cert._id)} className="gap-2 font-bold whitespace-nowrap">
                                                    <CheckCircle className="h-4 w-4" /> Issue Certificate
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                                                    onClick={() => handleDelete(cert._id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="issued" className="mt-6">
                    {filteredIssued.length === 0 ? (
                        <EmptyState title="No certificates issued" description="Certificates will appear here once approved." icon={Award} />
                    ) : (
                        <Card>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Cert #</TableHead>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Exam / Title</TableHead>
                                        <TableHead className="text-center">Issued Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredIssued.map((cert) => (
                                        <TableRow key={cert._id}>
                                            <TableCell className="font-mono text-sm">{cert.certificate_number}</TableCell>
                                            <TableCell className="font-medium">
                                                {(cert.student_id?.personal_info?.first_name || 'N/A')} {(cert.student_id?.personal_info?.last_name || '')}
                                            </TableCell>
                                            <TableCell>{cert.exam_id?.title || cert.title}</TableCell>
                                            <TableCell className="text-center text-sm">
                                                {cert.issued_at ? new Date(cert.issued_at).toLocaleDateString() : "-"}
                                            </TableCell>
                                            <TableCell className="text-right flex items-center justify-end gap-2">
                                                <Badge className="bg-green-100 text-green-700 border-green-200">ISSUED</Badge>
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:text-primary/80 hover:bg-primary/10">
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <CertificateView certificate={cert as any} />
                                                </Dialog>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                                                    onClick={() => handleDelete(cert._id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div >
    )
}
