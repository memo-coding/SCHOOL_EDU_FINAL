"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLanguage } from "@/context/LanguageContext";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
    fetchSchedules,
    createScheduleEntry,
    deleteScheduleEntry,
    clearSchedules
} from "@/store/slices/scheduleSlice";
import { fetchAllDashboardData } from "@/store/slices/dashboardDataSlice";
import {
    ScheduleHeader,
    ScheduleGrid,
    ScheduleEntryForm,
    ScheduleFormData,
    ClassOption,
    SubjectOption,
    TeacherOption
} from "@/components/dashboard/schedule";
import api from "@/lib/axios";

export default function SchedulePage() {
    const { dir } = useLanguage();
    const dispatch = useAppDispatch();

    const { list: schedules, error: scheduleError } = useAppSelector((state) => state.schedules);
    const { classes, subjects } = useAppSelector((state) => state.dashboardData);
    const { user, student, initialized } = useAppSelector((state) => state.auth);

    const [teachers, setTeachers] = useState<TeacherOption[]>([]);
    const [selectedClass, setSelectedClass] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);



    // Delete confirmation state
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [entryToDelete, setEntryToDelete] = useState<string | null>(null);

    const [form, setForm] = useState<ScheduleFormData>({
        class_id: "",
        subject_id: "",
        teacher_id: "",
        day: "Monday",
        start_time: "08:00",
        end_time: "09:00",
        room: "",
        academic_year: "2025/2026"
    });

    const isAuthorized = useMemo(
        () => ["super_admin", "admin"].includes(user?.role || ""),
        [user?.role]
    );

    const filteredSchedules = useMemo(() => {
        if (user?.role === 'teacher') {
            return schedules.filter(
                s => s.teacher_id?.user_id?._id === user._id || s.teacher_id?.user_id === user._id
            );
        }
        return schedules;
    }, [schedules, user]);

    const fetchTeachers = useCallback(async () => {
        try {
            const response = await api.get("/teachers");
            if (response.data.success) {
                setTeachers(response.data.data.teachers);
            }
        } catch (error) {
            console.error("Failed to fetch teachers", error);
        }
    }, []);

    // Initial data fetch
    useEffect(() => {

        dispatch(fetchAllDashboardData());
        fetchTeachers();
    }, [dispatch, fetchTeachers]);

    // Set default selected class once classes are loaded
    useEffect(() => {

        if (user?.role === 'student' && student?.class_id?._id) {
            if (selectedClass !== student.class_id._id) {

                setSelectedClass(student.class_id._id);
            }
        } else if (classes.length > 0 && !selectedClass) {

            setSelectedClass(classes[0]._id);
        }
    }, [classes, user?.role, student?.class_id?._id, selectedClass]);

    // Fetch schedules when class changes
    useEffect(() => {

        if (selectedClass) {
            dispatch(fetchSchedules(selectedClass));
            if (user?.role === 'student') {
                api.post("/schedules/mark-viewed").catch(err =>
                    console.error("Failed to mark schedule as viewed", err)
                );
            }
        } else {

            dispatch(clearSchedules());
        }
    }, [selectedClass, dispatch, user?._id, user?.role]);

    const handleCreate = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!form.class_id || !form.subject_id || !form.teacher_id || !form.academic_year) {
            setError("Please fill in all required fields");
            return;
        }

        try {
            setIsProcessing(true);
            await dispatch(createScheduleEntry(form)).unwrap();
            setIsOpen(false);
            setForm(prev => ({ ...prev, subject_id: "", teacher_id: "", room: "" }));
        } catch (err: any) {
            setError(err);
        } finally {
            setIsProcessing(false);
        }
    }, [form, dispatch]);

    const handleDeleteClick = useCallback((id: string) => {
        setEntryToDelete(id);
        setIsDeleteDialogOpen(true);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!entryToDelete) return;
        try {
            await dispatch(deleteScheduleEntry(entryToDelete)).unwrap();
            setIsDeleteDialogOpen(false);
            setEntryToDelete(null);
        } catch (error) {
            console.error("Failed to delete entry", error);
        }
    }, [entryToDelete, dispatch]);

    const handleAddClick = useCallback(() => {
        setError(null);
        if (!form.class_id && selectedClass) {
            setForm(prev => ({ ...prev, class_id: selectedClass }));
        }
        setIsOpen(true);
    }, [form.class_id, selectedClass]);

    const handleAddEntry = useCallback((day: string, hour: string) => {
        setForm({ ...form, class_id: selectedClass, day, start_time: hour });
        setIsOpen(true);
    }, [form, selectedClass]);

    return (
        <div className="w-full max-w-full overflow-hidden" dir={dir}>
            <div className="container mx-auto px-4 md:px-8 py-8 max-w-7xl space-y-8">
                {/* Page Header */}
                <ScheduleHeader
                    selectedClass={selectedClass}
                    onClassChange={setSelectedClass}
                    classes={classes as ClassOption[]}
                    isAuthorized={isAuthorized}
                    onAddClick={handleAddClick}
                    userRole={user?.role}
                />

                {/* Schedule Grid */}
                <ScheduleGrid
                    schedules={filteredSchedules}
                    selectedClass={selectedClass}
                    classes={classes}
                    isAuthorized={isAuthorized}
                    onDeleteEntry={handleDeleteClick}
                    onAddEntry={handleAddEntry}
                />
            </div>

            {/* Add/Edit Form Dialog */}
            <ScheduleEntryForm
                open={isOpen}
                onOpenChange={setIsOpen}
                onSubmit={handleCreate}
                form={form}
                setForm={setForm}
                classes={classes as ClassOption[]}
                subjects={subjects as SubjectOption[]}
                teachers={teachers}
                error={error || scheduleError}
                isProcessing={isProcessing}
            />

            {/* Delete Confirmation Dialog */}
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
                        <AlertDialogAction
                            onClick={handleConfirmDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
