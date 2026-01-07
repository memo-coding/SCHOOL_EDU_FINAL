"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Calendar as CalendarIcon, Clock, MapPin, Plus, ListFilter, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/context/LanguageContext"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const hours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"]

export default function SchedulePage() {
    const { t, dir } = useLanguage()
    const [schedules, setSchedules] = useState<any[]>([])
    const [classes, setClasses] = useState<any[]>([])
    const [subjects, setSubjects] = useState<any[]>([])
    const [teachers, setTeachers] = useState<any[]>([])
    const [selectedClass, setSelectedClass] = useState<string>("")
    const [userRole, setUserRole] = useState<string>("")
    const [error, setError] = useState<string | null>(null)

    // Delete confirmation state
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [entryToDelete, setEntryToDelete] = useState<string | null>(null)

    const [form, setForm] = useState({
        class_id: "",
        subject_id: "",
        teacher_id: "",
        day: "Monday",
        start_time: "08:00",
        end_time: "09:00",
        room: "",
        academic_year: "2025/2026"
    })

    const isAuthorized = ["super_admin", "admin", "supervisor"].includes(userRole)

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem("user") || "{}")
        setUserRole(user.role || "")
        fetchInitialData()
    }, [])

    useEffect(() => {
        if (selectedClass) {
            fetchSchedules()
        }
    }, [selectedClass])

    const fetchInitialData = async () => {
        setIsLoading(true)
        try {
            const token = localStorage.getItem("token")
            const [classesRes, subjectsRes, teachersRes] = await Promise.all([
                fetch("/api/classes", { headers: { Authorization: `Bearer ${token}` } }),
                fetch("/api/subjects", { headers: { Authorization: `Bearer ${token}` } }),
                fetch("/api/teachers", { headers: { Authorization: `Bearer ${token}` } })
            ])

            const [classesData, subjectsData, teachersData] = await Promise.all([
                classesRes.json(),
                subjectsRes.json(),
                teachersRes.json()
            ])

            if (classesData.success && classesData.data.classes) {
                const classesList = classesData.data.classes
                setClasses(classesList)
                if (classesList.length > 0) setSelectedClass(classesList[0]._id)
            }
            if (subjectsData.success && subjectsData.data.subjects) setSubjects(subjectsData.data.subjects)
            if (teachersData.success && teachersData.data.teachers) setTeachers(teachersData.data.teachers)
        } catch (error) {
            console.error("Failed to fetch initial data", error)
        } finally {
            setIsLoading(false)
        }
    }

    const fetchSchedules = async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/schedules?class_id=${selectedClass}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            const result = await response.json()
            if (result.success) {
                setSchedules(result.data)
            }
        } catch (error) {
            console.error("Failed to fetch schedules", error)
        }
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        // Client-side validation
        if (!form.subject_id || !form.teacher_id || !form.academic_year) {
            setError("Please fill in all required fields")
            return
        }

        try {
            const token = localStorage.getItem("token")
            const response = await fetch("/api/schedules", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ ...form, class_id: selectedClass })
            })
            const result = await response.json()
            if (result.success) {
                setIsOpen(false)
                fetchSchedules()
                // Reset form optionally or keep some fields
                setForm(prev => ({ ...prev, subject_id: "", teacher_id: "", room: "" }))
            } else {
                const errorMessage = result.errors && result.errors.length > 0
                    ? result.errors.join(", ")
                    : (result.message || "Failed to create schedule entry")
                setError(errorMessage)
            }
        } catch (error) {
            console.error("Failed to create schedule entry", error)
            setError(error instanceof Error ? error.message : "An unexpected error occurred")
        }
    }

    const handleDeleteClick = (id: string) => {
        setEntryToDelete(id)
        setIsDeleteDialogOpen(true)
    }

    const handleConfirmDelete = async () => {
        if (!entryToDelete) return
        try {
            const token = localStorage.getItem("token")
            await fetch(`/api/schedules/${entryToDelete}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            })
            setIsDeleteDialogOpen(false)
            setEntryToDelete(null)
            fetchSchedules()
        } catch (error) {
            console.error("Failed to delete entry", error)
        }
    }

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("schedule")}</h1>
                    <p className="text-muted-foreground">{t("scheduleDesc") || "Detailed view of classes and academic activities."}</p>
                </div>
                {error && (
                    <div className="bg-destructive/15 text-destructive p-3 rounded-md text-sm border border-destructive/20 animate-in fade-in zoom-in duration-200">
                        {error}
                    </div>
                )}
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-muted/50 border rounded-md px-3 py-1.5 shadow-sm">
                        <ListFilter className="h-4 w-4 text-muted-foreground" />
                        <select
                            className="bg-transparent text-sm font-medium focus:outline-none min-w-[120px] dark:text-foreground"
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                        >
                            {Array.isArray(classes) && classes.map(c => (
                                <option key={c._id} value={c._id} className="bg-background text-foreground">
                                    {c.class_name} ({c.grade}-{c.section})
                                </option>
                            ))}
                        </select>
                    </div>

                    {isAuthorized && (
                        <Dialog open={isOpen} onOpenChange={setIsOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    Add Entry
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Add Schedule Entry</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleCreate} className="space-y-4 pt-4">
                                    <div className="grid gap-2">
                                        <Label>Subject <span className="text-destructive">*</span></Label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                                            value={form.subject_id}
                                            onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                                            required
                                        >
                                            <option value="" className="bg-background text-foreground">Select Subject</option>
                                            {Array.isArray(subjects) && subjects.map(s => <option key={s._id} value={s._id} className="bg-background text-foreground">{s.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Teacher <span className="text-destructive">*</span></Label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                                            value={form.teacher_id}
                                            onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                                            required
                                        >
                                            <option value="" className="bg-background text-foreground">Select Teacher</option>
                                            {Array.isArray(teachers) && teachers.map(t => (
                                                <option key={t._id} value={t._id} className="bg-background text-foreground">
                                                    {t.user_id?.personal_info?.first_name} {t.user_id?.personal_info?.last_name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="grid gap-2">
                                            <Label>Day <span className="text-destructive">*</span></Label>
                                            <select
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                                                value={form.day}
                                                onChange={(e) => setForm({ ...form, day: e.target.value })}
                                            >
                                                {days.map(d => <option key={d} value={d} className="bg-background text-foreground">{d}</option>)}
                                            </select>
                                        </div>
                                        <div className="grid gap-2">
                                            <Label>Room</Label>
                                            <Input
                                                value={form.room}
                                                onChange={(e) => setForm({ ...form, room: e.target.value })}
                                                placeholder="e.g. 101"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="grid gap-2">
                                            <Label>Start Time <span className="text-destructive">*</span></Label>
                                            <select
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                                                value={form.start_time}
                                                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                                            >
                                                {hours.map(h => <option key={h} value={h} className="bg-background text-foreground">{h}</option>)}
                                            </select>
                                        </div>
                                        <div className="grid gap-2">
                                            <Label>End Time <span className="text-destructive">*</span></Label>
                                            <select
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
                                                value={form.end_time}
                                                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                                            >
                                                {hours.map(h => <option key={h} value={h} className="bg-background text-foreground">{h}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button type="submit">Save Entry</Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            <Card className="overflow-hidden border-none shadow-xl bg-card/60 backdrop-blur-md dark:bg-card/40">
                <CardHeader className="bg-primary/10 border-b dark:bg-primary/5">
                    <CardTitle className="text-xl flex items-center gap-2">
                        <CalendarIcon className="h-5 w-5 text-primary" />
                        {t("weeklyPlanner") || "Weekly Planner"}
                    </CardTitle>
                    <CardDescription className="dark:text-muted-foreground">
                        {classes.find(c => c._id === selectedClass)?.class_name} | {t("academicYear") || "Academic Year"} 2025/2026
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <div className="min-w-[800px]">
                        <div className="grid grid-cols-7 border-b bg-primary/10 dark:bg-primary/5">
                            <div className="p-4 border-r font-bold text-center text-xs uppercase tracking-wider text-muted-foreground">{t("time") || "Time"}</div>
                            {days.map(day => (
                                <div key={day} className="p-4 border-r font-bold text-center text-xs uppercase tracking-wider text-muted-foreground">
                                    {day}
                                </div>
                            ))}
                        </div>

                        <div className="divide-y dark:divide-border/50">
                            {hours.map(hour => (
                                <div key={hour} className="grid grid-cols-7 min-h-[120px]">
                                    <div className="p-4 border-r bg-muted/10 flex items-center justify-center font-bold text-xs text-muted-foreground dark:bg-muted/5">
                                        {hour}
                                    </div>
                                    {days.map(day => {
                                        const entry = schedules.find(s => s.day === day && s.start_time === hour)
                                        return (
                                            <div key={`${day}-${hour}`} className="p-2 border-r relative group transition-all hover:bg-primary/10 dark:border-border/50 dark:hover:bg-primary/5">
                                                {entry ? (
                                                    <div className="h-full w-full bg-primary/10 border-l-4 border-primary rounded-lg p-3 space-y-2 relative group-hover:shadow-lg transition-transform duration-200 hover:-translate-y-1 dark:bg-primary/10">
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-sm font-bold text-primary truncate">{entry.subject_id?.name}</p>
                                                            {isAuthorized && (
                                                                <button
                                                                    onClick={() => handleDeleteClick(entry._id)}
                                                                    className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium dark:text-muted-foreground/80">
                                                                <Clock className="h-3 w-3" />
                                                                {entry.start_time} - {entry.end_time}
                                                            </div>
                                                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium dark:text-muted-foreground/80">
                                                                <MapPin className="h-3 w-3" />
                                                                Room {entry.room || "N/A"}
                                                            </div>
                                                            <div className="pt-1 flex items-center gap-2">
                                                                <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-[8px] font-bold text-primary">
                                                                    {entry.teacher_id?.user_id?.personal_info?.first_name?.charAt(0)}
                                                                </div>
                                                                <p className="text-[10px] font-semibold truncate dark:text-foreground/90">
                                                                    {entry.teacher_id?.user_id?.personal_info?.first_name} {entry.teacher_id?.user_id?.personal_info?.last_name}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : isAuthorized ? (
                                                    <div className="h-full w-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
                                                            onClick={() => {
                                                                setForm({ ...form, day, start_time: hour })
                                                                setIsOpen(true)
                                                            }}
                                                        >
                                                            <Plus className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                ) : null}
                                            </div>
                                        )
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to delete this entry?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the schedule entry from the database.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
