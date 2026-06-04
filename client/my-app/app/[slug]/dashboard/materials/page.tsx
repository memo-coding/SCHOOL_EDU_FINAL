"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, File, Video, Link as LinkIcon, Trash, Download, Filter, X, Edit } from "lucide-react"
import { LoadingSpinner, EmptyState, FilterMenu } from "@/components/shared"
import api from "@/lib/axios"
import { toast } from "sonner"
import { useAppSelector } from "@/store/hooks"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function MaterialsPage() {
    const { user, token } = useAppSelector((state) => state.auth)
    const [materials, setMaterials] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isUploading, setIsUploading] = useState(false)
    const [open, setOpen] = useState(false)

    // Upload form state
    const [title, setTitle] = useState("")
    const [type, setType] = useState<"file" | "video" | "link">("file")
    const [file, setFile] = useState<File | null>(null)
    const [url, setUrl] = useState("")
    const [description, setDescription] = useState("")
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
    const [filterType, setFilterType] = useState<string>("")

    // Edit state
    const [editOpen, setEditOpen] = useState(false)
    const [editId, setEditId] = useState<string | null>(null)
    const [editTitle, setEditTitle] = useState("")
    const [editType, setEditType] = useState<"file" | "video" | "link">("file")
    const [editFile, setEditFile] = useState<File | null>(null)
    const [editUrl, setEditUrl] = useState("")
    const [editDescription, setEditDescription] = useState("")
    const [editThumbnailFile, setEditThumbnailFile] = useState<File | null>(null)
    const [isEditing, setIsEditing] = useState(false)

    useEffect(() => {
        fetchMaterials()
    }, [])

    const fetchMaterials = async () => {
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
    }

    const handleUpload = async () => {
        if (!title) return toast.error("Title is required")
        if (type !== 'link' && !file && !url) return toast.error("File or URL is required")

        const formData = new FormData()
        formData.append('title', title)
        formData.append('type', type)
        formData.append('description', description)
        if (file) formData.append('file', file)
        if (url) formData.append('url', url)
        if (thumbnailFile) formData.append('thumbnail', thumbnailFile)

        try {
            setIsUploading(true)
            const res = await api.post('/materials', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            if (res.data.success) {
                toast.success("Material uploaded successfully")
                setOpen(false)
                fetchMaterials()
                // Reset form
                setTitle("")
                setType("file")
                setFile(null)
                setUrl("")
                setDescription("")
                setThumbnailFile(null)
            }
        } catch (error) {
            toast.error("Failed to upload material")
        } finally {
            setIsUploading(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure?")) return
        try {
            const res = await api.delete(`/materials/${id}`)
            if (res.data.success) {
                toast.success("Deleted successfully")
                fetchMaterials()
            }
        } catch (error) {
            toast.error("Failed to delete")
        }
    }

    const openEditDialog = (material: any) => {
        setEditId(material._id)
        setEditTitle(material.title || "")
        setEditType(material.type || "file")
        setEditUrl(material.type === 'link' ? (material.url || "") : "")
        setEditDescription(material.description || "")
        setEditFile(null)
        setEditThumbnailFile(null)
        setEditOpen(true)
    }

    const handleEdit = async () => {
        if (!editTitle) return toast.error("Title is required")

        const formData = new FormData()
        formData.append('title', editTitle)
        formData.append('type', editType)
        formData.append('description', editDescription)
        if (editFile) formData.append('file', editFile)
        if (editType === 'link' && editUrl) formData.append('url', editUrl)
        if (editThumbnailFile) formData.append('thumbnail', editThumbnailFile)

        try {
            setIsEditing(true)
            const res = await api.put(`/materials/${editId}`, formData, {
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
    }

    const isAuthorized = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'system_owner'

    const filteredMaterials = materials.filter(m => !filterType || m.type === filterType)

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">General Materials</h1>
                    <p className="text-muted-foreground mt-2">
                        Global files and resources accessible to everyone.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <FilterMenu
                        label="Type"
                        options={[
                            { label: "Files", value: "file" },
                            { label: "Videos", value: "video" },
                            { label: "Links", value: "link" }
                        ]}
                        currentValue={filterType}
                        onSelect={setFilterType}
                        className="w-[150px]"
                    />
                    {isAuthorized && (
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button className="gap-2">
                                    <Plus className="w-4 h-4" /> Upload
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Upload Material</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label>Title</Label>
                                        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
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
                                    {type === 'link' ? (
                                        <div className="space-y-2">
                                            <Label>URL</Label>
                                            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Label>File</Label>
                                            <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                                        </div>
                                    )}
                                    <div className="space-y-2">
                                        <Label>Description</Label>
                                        <Input value={description} onChange={(e) => setDescription(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Thumbnail (Optional)</Label>
                                        <Input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                                    <Button onClick={handleUpload} disabled={isUploading}>
                                        {isUploading ? "Uploading..." : "Upload"}
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            {/* Edit Material Dialog */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Material</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Title</Label>
                            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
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
                        {editType === 'link' ? (
                            <div className="space-y-2">
                                <Label>URL</Label>
                                <Input value={editUrl} onChange={(e) => setEditUrl(e.target.value)} placeholder="https://..." />
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <Label>Replace File (Optional)</Label>
                                <Input type="file" onChange={(e) => setEditFile(e.target.files?.[0] || null)} />
                                <p className="text-xs text-muted-foreground">Leave empty to keep the current file.</p>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Replace Thumbnail (Optional)</Label>
                            <Input type="file" accept="image/*" onChange={(e) => setEditThumbnailFile(e.target.files?.[0] || null)} />
                            <p className="text-xs text-muted-foreground">Leave empty to keep the current thumbnail.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                        <Button onClick={handleEdit} disabled={isEditing}>
                            {isEditing ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {isLoading ? (
                <div className="flex justify-center p-12">
                    <LoadingSpinner text="Loading materials..." />
                </div>
            ) : filteredMaterials.length === 0 ? (
                <EmptyState
                    icon={File}
                    title="No materials found"
                    description={filterType ? `No ${filterType} resources available currently.` : "There are currently no general materials shared."}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMaterials.map((m) => (
                        <Card key={m._id} className="overflow-hidden hover:shadow-md transition-shadow">
                            <CardContent className="p-0">
                                <div className="p-4 flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                            {m.type === 'video' ? <Video className="w-5 h-5" /> : m.type === 'link' ? <LinkIcon className="w-5 h-5" /> : <File className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <h3 className="font-semibold truncate max-w-[150px]">{m.title}</h3>
                                            <div className="flex gap-1 items-center mt-1">
                                                {m.type && (
                                                    <Badge variant="outline" className="text-[10px] uppercase">{m.type}</Badge>
                                                )}
                                                {m.thumbnail && (
                                                    <Badge variant="secondary" className="text-[10px] uppercase">Image</Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    {isAuthorized && (
                                        <div className="flex gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => openEditDialog(m)} className="text-primary h-8 w-8">
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(m._id)} className="text-destructive h-8 w-8">
                                                <Trash className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                                {m.thumbnail && (
                                    <div className="aspect-video w-full overflow-hidden border-y bg-muted/30">
                                        <img
                                            src={`/api/download/view/${m.thumbnail.replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                                            alt={m.title}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                )}
                                <div className="p-4 pt-4">
                                    <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px]">
                                        {m.description || "No description provided."}
                                    </p>
                                    <div className="mt-4 flex items-center justify-between">
                                        <span className="text-[11px] text-muted-foreground">
                                            By {m.uploaded_by?.personal_info?.first_name || "Admin"}
                                        </span>
                                        <Button size="sm" variant="outline" className="gap-2" asChild>
                                            <a
                                                href={
                                                    m.type === 'link'
                                                        ? (m.url.startsWith('http') ? m.url : `https://${m.url}`)
                                                        : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${m.url.replace(/^\/uploads\//, '')}`
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {m.type === 'link' ? "Visit" : "Open"}
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}

