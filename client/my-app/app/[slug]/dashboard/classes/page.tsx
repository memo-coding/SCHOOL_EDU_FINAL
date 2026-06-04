"use client"

import { useEffect, useState, useMemo, useCallback } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LoadingSpinner, ErrorState } from "@/components/shared"
import { toast } from "sonner"
import api from "@/lib/axios"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchAllDashboardData } from "@/store/slices/dashboardDataSlice"
import { ROLES } from "@/config/constants"

import { ClassStats } from "@/components/dashboard/classes/ClassStats"
import { ClassFilters, ClassFilterKey } from "@/components/dashboard/classes/ClassFilters"
import { ClassTable } from "@/components/dashboard/classes/ClassTable"
import { ClassDialogs } from "@/components/dashboard/classes/ClassDialogs"

export default function ClassesPage() {
    const dispatch = useAppDispatch()
    const { classes, subjects: allAvailableSubjects, loading, error: reduxError } = useAppSelector((state) => state.dashboardData)
    const { user } = useAppSelector((state) => state.auth)
    const [error, setError] = useState<string | null>(null)
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set())

    const [filters, setFilters] = useState<Record<ClassFilterKey, string>>({
        grade: "",
        section: "",
        academic_year: "",
        status: ""
    })

    const filterOptions = useMemo(() => {
        const options = {
            grade: new Set<string>(),
            section: new Set<string>(),
            academic_year: new Set<string>(),
            status: new Set<string>()
        }

        classes.forEach(c => {
            if (c.grade) options.grade.add(c.grade.toString())
            if (c.section) options.section.add(c.section)
            if (c.academic_year) options.academic_year.add(c.academic_year)
            if (c.status) options.status.add(c.status)
        })

        return {
            grade: Array.from(options.grade).sort((a, b) => parseInt(a) - parseInt(b)),
            section: Array.from(options.section).sort(),
            academic_year: Array.from(options.academic_year).sort(),
            status: Array.from(options.status)
        }
    }, [classes])

    const filteredClasses = useMemo(() => {
        return classes.filter(classItem => {
            const matchesGrade = !filters.grade || classItem.grade.toString() === filters.grade
            const matchesSection = !filters.section || classItem.section === filters.section
            const matchesYear = !filters.academic_year || classItem.academic_year === filters.academic_year
            const matchesStatus = !filters.status || classItem.status === filters.status

            return matchesGrade && matchesSection && matchesYear && matchesStatus
        })
    }, [classes, filters])

    const stats = useMemo(() => {
        const totalClasses = classes.length
        const activeClasses = classes.filter(c => c.status === 'active').length
        const totalStudents = classes.reduce((sum, c) => sum + c.current_students, 0)
        const totalCapacity = classes.reduce((sum, c) => sum + c.capacity, 0)

        return { totalClasses, activeClasses, totalStudents, totalCapacity }
    }, [classes])

    const isTeacher = user?.role === ROLES.TEACHER

    const [editingClass, setEditingClass] = useState<any | null>(null)
    const [deletingClassId, setDeletingClassId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [formData, setFormData] = useState<any>({})

    const fetchInitialData = useCallback(() => {
        dispatch(fetchAllDashboardData())
    }, [dispatch])

    useEffect(() => {
        fetchInitialData()
    }, [fetchInitialData])

    const handleCreateClick = useCallback(() => {
        setIsCreating(true)
        setSelectedSubjectIds(new Set())
        setFormData({
            class_name: "",
            grade: 1,
            section: "",
            academic_year: new Date().getFullYear().toString(),
            capacity: 30,
            room_number: "",
            status: "active"
        })
    }, [])

    const handleUpdateClick = useCallback((classItem: any) => {
        setEditingClass(classItem)
        setFormData(JSON.parse(JSON.stringify(classItem)))
    }, [])

    const handleDeleteClick = useCallback((classId: string) => {
        setDeletingClassId(classId)
    }, [])

    const handleSaveCreate = useCallback(async () => {
        if (!formData.class_name || !formData.grade || !formData.section || !formData.academic_year || !formData.capacity) {
            toast.error("Please fill in all required fields marked with *")
            return
        }
        try {
            const response = await api.post('/classes', {
                class_name: formData.class_name,
                grade: formData.grade,
                section: formData.section,
                academic_year: formData.academic_year,
                capacity: formData.capacity,
                room_number: formData.room_number,
                subject_ids: Array.from(selectedSubjectIds)
            })

            if (response.data.success) {
                await fetchInitialData()
                setIsCreating(false)
                toast.success("Class created successfully")
            }
        } catch (error: any) {
            console.error(error)
            toast.error(error.response?.data?.message || "Failed to create class")
        }
    }, [formData, selectedSubjectIds, fetchInitialData])

    const handleSaveUpdate = useCallback(async () => {
        if (!editingClass) return

        try {
            const response = await api.put(`/classes/${editingClass._id}`, {
                class_name: formData.class_name,
                grade: formData.grade,
                section: formData.section,
                academic_year: formData.academic_year,
                capacity: formData.capacity,
                room_number: formData.room_number,
                status: formData.status
            })

            if (response.data.success) {
                await fetchInitialData()
                setEditingClass(null)
                toast.success("Class updated successfully")
            }
        } catch (error: any) {
            console.error(error)
            toast.error(error.response?.data?.message || "Failed to update class")
        }
    }, [editingClass, formData, fetchInitialData])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingClassId) return

        try {
            const response = await api.delete(`/classes/${deletingClassId}`)
            if (response.data.success) {
                fetchInitialData()
                setDeletingClassId(null)
                toast.success("Class deleted successfully")
            }
        } catch (error: any) {
            console.error(error)
            toast.error(error.response?.data?.message || "Failed to delete class")
        } finally {
            setDeletingClassId(null)
        }
    }, [deletingClassId, fetchInitialData])

    if (loading) {
        return <LoadingSpinner text="Loading classes..." fullScreen />
    }

    if (reduxError && classes.length === 0) {
        return (
            <div className="p-4">
                <ErrorState
                    title="Failed to load classes"
                    message={reduxError}
                    onRetry={fetchInitialData}
                />
            </div>
        )
    }

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Classes Dashboard</h1>
                {!isTeacher && (
                    <Button onClick={handleCreateClick}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Class
                    </Button>
                )}
            </div>

            <ClassStats stats={stats} />

            <ClassFilters
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={(key, val) => setFilters(prev => ({ ...prev, [key]: val }))}
                onReset={() => setFilters({ grade: "", section: "", academic_year: "", status: "" })}
            />

            <ClassTable
                data={filteredClasses}
                onUpdate={handleUpdateClick}
                onDelete={handleDeleteClick}
                isTeacher={isTeacher}
            />

            <ClassDialogs
                isCreating={isCreating}
                setIsCreating={setIsCreating}
                editingClass={editingClass}
                setEditingClass={setEditingClass}
                deletingClassId={deletingClassId}
                setDeletingClassId={setDeletingClassId}
                formData={formData}
                setFormData={setFormData}
                selectedSubjectIds={selectedSubjectIds}
                setSelectedSubjectIds={setSelectedSubjectIds}
                allAvailableSubjects={allAvailableSubjects}
                handleSaveCreate={handleSaveCreate}
                handleSaveUpdate={handleSaveUpdate}
                handleConfirmDelete={handleConfirmDelete}
            />
        </div>
    )
}
