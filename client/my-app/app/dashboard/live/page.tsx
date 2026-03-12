"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useChat } from "@/context/ChatContext"
import { useSelector, useDispatch } from "react-redux"
import { RootState } from "@/store"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchAllDashboardData } from "@/store/slices/dashboardDataSlice"
import api from "@/lib/axios"
import {
    Video,
    Plus,
    Calendar,
    Play,
    Square,
    Trash2,
    MessageCircle,
    ArrowLeft,
    ScrollText,
    Save,
    Lock
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { format } from "date-fns"
import LivePlayer from "@/components/dashboard/live/LivePlayer"

interface LiveSession {
    _id: string
    title: string
    description?: string
    status: 'scheduled' | 'live' | 'ended'
    link: string
    scheduled_start: string
    teacher_notes?: string
    teacher_id: {
        _id: string
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    class_id: {
        _id: string
        class_name: string
    }
    subject_id: {
        _id: string
        subject_name: string
    }
}

export default function LivePage() {
    const { t, dir, language } = useLanguage()
    const dispatch = useAppDispatch()
    const { classes, subjects } = useAppSelector((state) => state.dashboardData)
    const { user } = useSelector((state: RootState) => state.auth)
    const { socket } = useChat()
    const [sessions, setSessions] = useState<LiveSession[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isCreateOpen, setIsCreateOpen] = useState(false)

    // Live View State
    const [activeSession, setActiveSession] = useState<any>(null)
    const [teacherNotes, setTeacherNotes] = useState("")
    const [isSavingNotes, setIsSavingNotes] = useState(false)

    const fetchSessions = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get("/live")
            if (res.data.success) {
                setSessions(res.data.data)
            }
        } catch (error) {
            console.error(error)
            toast.error(t("errorFetchingSessions") || "Failed to load sessions")
        } finally {
            setIsLoading(false)
        }
    }, [t])


    useEffect(() => {
        fetchSessions()
        if (user?.role !== 'student') {
            dispatch(fetchAllDashboardData())
        }
    }, [fetchSessions, user?.role, dispatch])

    useEffect(() => {
        if (!socket) return;

        socket.on('live_session_created', (newSession: LiveSession) => {
            setSessions(prev => [newSession, ...prev]);

            // Only show toast if NOT the teacher who created it
            if (newSession.teacher_id?._id !== user?._id) {
                toast.info(t("newLiveSessionCreated") || "New live session scheduled");
            }
        });

        socket.on('live_session_started', (data: { id: string, roomId: string }) => {
            setSessions(prev => prev.map(session =>
                session._id === data.id
                    ? { ...session, status: 'live', link: data.roomId }
                    : session
            ));
        });

        socket.on('live_session_ended', (data: { id: string }) => {
            // Update session status in the list
            setSessions(prev => prev.map(session =>
                session._id === data.id
                    ? { ...session, status: 'ended' as const }
                    : session
            ));

            // If currently watching this session, show notification and close
            if (activeSession?.originalSession?._id === data.id) {
                toast.info(t("sessionEnded") || "The live session has ended");
                setActiveSession(null);
            }
        });

        socket.on('live_session_deleted', (data: { id: string }) => {
            const deletedSession = sessions.find(s => s._id === data.id);
            setSessions(prev => prev.filter(session => session._id !== data.id));

            // If currently watching this session, close it
            if (activeSession?.originalSession?._id === data.id) {
                setActiveSession(null);

                // Only show toast if NOT the teacher who deleted it
                if (deletedSession?.teacher_id?._id !== user?._id) {
                    toast.info(t("sessionDeleted") || "The live session was cancelled");
                }
            }
        });

        return () => {
            socket.off('live_session_created');
            socket.off('live_session_started');
            socket.off('live_session_ended');
            socket.off('live_session_deleted');
        };
    }, [socket, t, activeSession?.originalSession?._id]);

    const [isCreating, setIsCreating] = useState(false)

    const handleCreateSession = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (isCreating) return
        setIsCreating(true)

        const formData = new FormData(e.currentTarget)
        const data = {
            title: formData.get("title"),
            description: formData.get("description"),
            class_id: formData.get("class_id"),
            subject_id: formData.get("subject_id"),
            scheduled_start: formData.get("scheduled_start"),
            teacher_notes: formData.get("teacher_notes")
        }

        try {
            const res = await api.post("/live", data)
            if (res.data.success) {
                const sessionId = res.data.data._id
                toast.success(t("sessionCreated") || "Session created successfully")
                setIsCreateOpen(false)

                // Small delay to ensure DB consistency before starting
                setTimeout(() => {
                    handleAction(sessionId, 'start')
                }, 500)
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || (t && t("errorCreatingSession")) || "Failed to create session";
            toast.error(errorMessage)
            console.error("Failed to create session:", error)
        } finally {
            setIsCreating(false)
        }
    }

    const handleAction = async (id: string, action: 'start' | 'end' | 'delete') => {
        try {
            let res;
            if (action === 'start') res = await api.patch(`/live/${id}/start`)
            else if (action === 'end') res = await api.patch(`/live/${id}/end`)
            else res = await api.delete(`/live/${id}`)

            if (res.data.success) {
                const actionKey = action === 'delete' ? 'sessionDeleted' : `session${action.charAt(0).toUpperCase() + action.slice(1)}ed`
                toast.success(t(actionKey) || `Session ${action}ed`)

                if (action === 'start') {
                    // Automatically join — pass the start response data so we have token/roomId
                    handleJoin(id, res.data.data)
                } else {
                    fetchSessions()
                }
            }
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || error.message || "Action failed"
            toast.error(errorMessage)
            console.error(`Failed to ${action} session:`, error)
        }
    }

    const handleJoin = async (id: string, startData?: any) => {
        try {
            const res = await api.get(`/live/${id}/join`)
            if (res.data.success) {
                const session = sessions.find(s => s._id === id)
                const joinData = res.data.data
                setActiveSession({
                    ...joinData,
                    // Use start response data for agoraToken/roomId/appId if available (teacher flow)
                    agoraToken: startData?.agoraToken || joinData.agoraToken,
                    roomId: startData?.roomId || joinData.roomId,
                    appId: startData?.appId || joinData.appId,
                    sessionId: joinData.id || id, // Ensure we always have the MongoDB ID
                    originalSession: session || { _id: id, title: joinData.title } // Fallback if session not in list yet
                })
                setTeacherNotes(session?.teacher_notes || "")
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to join session")
        }
    }

    const saveNotes = async () => {
        if (!activeSession?.originalSession?._id) return
        try {
            setIsSavingNotes(true)
            await api.patch(`/live/${activeSession.originalSession._id}/notes`, {
                teacher_notes: teacherNotes
            })
            toast.success(t("notesSaved") || "Notes saved")
        } catch (error) {
            toast.error("Failed to save notes")
        } finally {
            setIsSavingNotes(false)
        }
    }

    const isTeacher = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin'

    if (activeSession) {
        return (
            <div className="p-4 md:p-8 min-h-screen bg-muted/10" dir={dir}>
                <div className="max-w-7xl mx-auto space-y-6">
                    <div className="flex items-center justify-between">
                        <Button variant="ghost" onClick={() => setActiveSession(null)} className="gap-2">
                            <ArrowLeft className="w-4 h-4" />
                            {t("back")}
                        </Button>
                        <div className="flex items-center gap-3">
                            <Badge className="bg-red-500 animate-pulse">{t("liveNow")}</Badge>
                            <h2 className="text-xl font-bold">{activeSession.title}</h2>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                        <div className="lg:col-span-3">
                            <LivePlayer
                                roomId={activeSession.roomId}
                                token={activeSession.agoraToken}
                                appId={activeSession.appId}
                                displayName={activeSession.displayName}
                                title={activeSession.title}
                                isTeacher={isTeacher}
                                onClose={() => setActiveSession(null)}
                                sessionId={activeSession.originalSession?._id}
                            />
                        </div>

                        {/* Teacher Notes Sidebar */}
                        {isTeacher && (
                            <div className="space-y-4">
                                <Card className="h-[600px] flex flex-col shadow-xl border-2 border-primary/20">
                                    <CardHeader className="bg-primary/5 border-b py-4">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-lg flex items-center gap-2">
                                                <ScrollText className="w-5 h-5 text-primary" />
                                                {t("teachingNotes") || "Teaching Notes"}
                                            </CardTitle>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={saveNotes}
                                                disabled={isSavingNotes}
                                            >
                                                <Save className={`w-4 h-4 ${isSavingNotes ? "animate-spin" : ""}`} />
                                            </Button>
                                        </div>
                                        <CardDescription className="text-[10px] uppercase tracking-tighter">
                                            {t("notesPrivateDesc") || "Only visible to you"}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="flex-1 p-0">
                                        <Textarea
                                            value={teacherNotes}
                                            onChange={(e) => setTeacherNotes(e.target.value)}
                                            placeholder={t("startWritingNotes") || "Summarize your lesson points here..."}
                                            className="w-full h-full border-0 focus-visible:ring-0 resize-none p-6 text-sm leading-relaxed font-medium bg-transparent"
                                        />
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {!isTeacher && (
                            <Card className="h-[600px] flex flex-col items-center justify-center p-8 text-center bg-white/50 backdrop-blur-sm border-2 border-dashed">
                                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                                    <Lock className="w-8 h-8 text-primary opacity-20" />
                                </div>
                                <h3 className="font-bold text-lg mb-2">{t("secureLearningEnvironment") || "Secure Environment"}</h3>
                                <p className="text-sm text-muted-foreground italic">
                                    {t("studentLiveFooterDesc") || "Participate and ask questions in the live chat within the player."}
                                </p>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <Video className="w-8 h-8 text-primary" />
                        {t("liveSessions")}
                    </h1>
                    <p className="text-muted-foreground">{t("liveSessionsDesc")}</p>
                </div>

                {isTeacher && (
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 shadow-lg shadow-primary/20">
                                <Plus className="w-4 h-4" />
                                {t("createLiveSession")}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                            <DialogHeader>
                                <DialogTitle>{t("createLiveSession")}</DialogTitle>
                                <DialogDescription>{t("fillSessionDetails") || "Fill in the details for the live class."}</DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateSession} className="space-y-4 pt-4">
                                <div className="space-y-2">
                                    <Label>{t("sessionTitle")}</Label>
                                    <Input name="title" required placeholder="e.g. Mathematics Chapter 5 Review" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>{t("class")}</Label>
                                        <select name="class_id" required className="w-full h-10 px-3 rounded-md border text-sm">
                                            {Array.isArray(classes) && classes.map(c => <option key={c._id} value={c._id}>{c.class_name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>{t("subject")}</Label>
                                        <select name="subject_id" required className="w-full h-10 px-3 rounded-md border text-sm">
                                            {Array.isArray(subjects) && subjects.map(s => <option key={s._id} value={s._id}>{s.subject_name}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>{t("scheduledStart")}</Label>
                                    <Input name="scheduled_start" type="datetime-local" required />
                                </div>
                                <div className="space-y-2">
                                    <Label>{t("sessionDescription") || "Description"}</Label>
                                    <Textarea name="description" placeholder="Short overview of the lesson..." className="h-20" />
                                </div>
                                <div className="space-y-2">
                                    <Label className="flex items-center gap-2">
                                        <ScrollText className="w-4 h-4" />
                                        {t("teacherNotes")}
                                    </Label>
                                    <Textarea name="teacher_notes" placeholder="Points to cover in this lesson..." className="h-24" />
                                </div>
                                <Button type="submit" className="w-full" disabled={isLoading}>{t("save") || "Save"}</Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center p-20"><LoadingSpinner /></div>
            ) : sessions.length === 0 ? (
                <EmptyState
                    title={t("noActiveSessions")}
                    description={t("noSessionsDesc") || "Stay tuned for upcoming live sessions from your teachers."}
                    icon={Video}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sessions.map((session) => (
                        <Card key={session._id} className="overflow-hidden border-2 hover:border-primary/30 transition-all group">
                            <CardHeader className="pb-3 border-b bg-muted/30">
                                <div className="flex justify-between items-start mb-2">
                                    <Badge
                                        variant={session.status === 'live' ? "default" : "secondary"}
                                        className={session.status === 'live' ? "bg-red-500 hover:bg-red-600 animate-pulse" : ""}
                                    >
                                        {session.status === 'live' ? t("liveNow") : t(session.status)}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {format(new Date(session.scheduled_start), 'PPp')}
                                    </span>
                                </div>
                                <CardTitle className="text-xl leading-tight">{session.title}</CardTitle>
                                <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1 min-h-[22px]">
                                    {session.class_id?.class_name && (
                                        <Badge variant="outline" className="text-[10px]">{session.class_id.class_name}</Badge>
                                    )}
                                    {session.subject_id?.subject_name && (
                                        <Badge variant="outline" className="text-[10px]">{session.subject_id.subject_name}</Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-4">
                                <div className="flex items-center gap-3 text-sm">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                        {session.teacher_id?.personal_info?.first_name?.[0]}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-semibold">
                                            {session.teacher_id?.personal_info?.first_name
                                                ? `${session.teacher_id.personal_info.first_name} ${session.teacher_id.personal_info.last_name || ''}`
                                                : t('unknownTeacher') || "Teacher"}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest">{t("teacher")}</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 pt-2">
                                    {session.status === 'live' ? (
                                        <Button
                                            onClick={() => handleJoin(session._id)}
                                            className="flex-1 bg-green-600 hover:bg-green-700 gap-2"
                                        >
                                            <Play className="w-4 h-4" />
                                            {t("joinSession")}
                                        </Button>
                                    ) : isTeacher && session.status === 'scheduled' ? (
                                        <Button
                                            onClick={() => handleAction(session._id, 'start')}
                                            className="flex-1 gap-2"
                                        >
                                            <Play className="w-4 h-4" />
                                            {t("start")}
                                        </Button>
                                    ) : (
                                        <Button disabled className="flex-1 gap-2 opacity-50">
                                            {session.status === 'ended' ? t("ended") : t("waiting")}
                                        </Button>
                                    )}

                                    {isTeacher && (
                                        <div className="flex gap-2">
                                            {session.status === 'live' && (
                                                <Button
                                                    variant="destructive"
                                                    size="icon"
                                                    onClick={() => handleAction(session._id, 'end')}
                                                    title={t("end")}
                                                >
                                                    <Square className="w-4 h-4" />
                                                </Button>
                                            )}
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => handleAction(session._id, 'delete')}
                                                className="text-destructive hover:bg-destructive/5"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
