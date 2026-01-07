"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import axios from "axios";
import api from "@/lib/axios";

export interface Address {
    address_line: string;
    type: string;
}

export interface Phone {
    number: string;
    type: string;
}

export interface PersonalInfo {
    first_name: string;
    last_name: string;
    phones: Phone[];
    addresses: Address[];
}

export interface UserInfo {
    _id: string;
    username: string;
    email: string;
    personal_info: PersonalInfo;
}

export interface ClassInfo {
    _id: string;
    class_name: string;
    grade: string;
    section: string;
    academic_year: string;
}

export interface BaseSubject {
    _id: string;
    subject_name: string;
    subject_code: string;
    credits: number;
}

export interface Subject {
    _id: string;
    subject_id: BaseSubject;
    status: string;
    teachers?: unknown[];
    academic_year?: string;
}

export interface Student {
    _id: string;
    student_code: string;
    user_id: UserInfo;
    class_id: ClassInfo;
    academic_status: string;
    fee_status: string;
    enrollment_date: string;
    createdAt: string;
    total_absences?: number;
    days_present?: number;
}

export interface StudentStats {
    total: number;
    active: number;
    graduated: number;
    suspended: number;
}

export interface StudentFilters {
    status: string;
    fees: string;
    classId: string;
    search: string;
    page: number;
}

export interface StudentSubjects {
    [studentId: string]: Subject[]
}

interface StudentContextType {
    students: Student[];
    stats: StudentStats;
    loading: boolean;
    error: string | null;
    filters: StudentFilters;
    pageCount: number;
    setFilters: React.Dispatch<React.SetStateAction<StudentFilters>>;
    fetchStudents: (signal?: AbortSignal) => Promise<void>;
    createStudent: (userData: any, studentData: any) => Promise<void>;
    updateStudent: (id: string, data: any) => Promise<void>;
    deleteStudent: (id: string) => Promise<void>;
    setError: React.Dispatch<React.SetStateAction<string | null>>;
    refreshStats: () => void;
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export const StudentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [students, setStudents] = useState<Student[]>([]);
    const [stats, setStats] = useState<StudentStats>({ total: 0, active: 0, graduated: 0, suspended: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pageCount, setPageCount] = useState(1);
    const shouldFetchStatsRef = React.useRef(true);

    const [filters, setFilters] = useState<StudentFilters>({
        status: "",
        fees: "",
        classId: "",
        search: "",
        page: 1,
    });

    const fetchStudents = useCallback(async (signal?: AbortSignal) => {
        if (typeof window === "undefined") return;
        const token = localStorage.getItem("token");
        if (!token || token === "undefined" || token === "null") return;

        try {
            setLoading(true);
            setError(null);

            const params: any = {
                page: filters.page,
                limit: 10,
                search: filters.search,
                academic_status: filters.status,
                fee_status: filters.fees,
                class_id: filters.classId,
            };

            if (shouldFetchStatsRef.current) {
                params.include_stats = "true";
            }

            const response = await api.get("/students", { params, signal });

            if (response.data.success && response.data.data) {
                setStudents(response.data.data.students);
                setPageCount(response.data.data.pagination.total_pages);
                if (response.data.data.stats) {
                    setStats(response.data.data.stats);
                    shouldFetchStatsRef.current = false;
                }
            }
        } catch (err: any) {
            if (axios.isCancel(err)) return;
            setError(err.response?.data?.message || err.message || "Failed to fetch students");
        } finally {
            setLoading(false);
        }
    }, [filters]);

    const createStudent = async (userData: any, studentData: any) => {
        try {
            setLoading(true);
            // 1. Create User
            const userRes = await api.post("/users", userData);
            const newUser = userRes.data.data;

            // 2. Create Student Profile
            await api.post("/students", {
                ...studentData,
                user_id: newUser._id,
            });

            shouldFetchStatsRef.current = true;
            await fetchStudents();
        } catch (err: any) {
            setError(err.response?.data?.message || "Failed to create student");
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const updateStudent = async (id: string, data: any) => {
        try {
            setLoading(true);
            const response = await api.put(`/students/${id}`, data);
            if (response.data.success) {
                shouldFetchStatsRef.current = true;
                setStudents((prev) =>
                    prev.map((s) => (s._id === id ? response.data.data.student : s))
                );
            }
        } catch (err: any) {
            setError(err.response?.data?.message || "Failed to update student");
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const deleteStudent = async (id: string) => {
        try {
            setLoading(true);
            await api.delete(`/students/${id}`);
            shouldFetchStatsRef.current = true;
            setStudents((prev) => prev.filter((s) => s._id !== id));
        } catch (err: any) {
            setError(err.response?.data?.message || "Failed to delete student");
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const refreshStats = () => {
        shouldFetchStatsRef.current = true;
        fetchStudents();
    };

    // Initial fetch and fetch on filter change are handled by the component using the context
    // or we can add an effect here if we want it to be automatic.
    // Given the original code has a useEffect for fetchStudents, we'll keep it there for now
    // or move it here for better centralization.

    useEffect(() => {
        const controller = new AbortController();
        fetchStudents(controller.signal);
        return () => controller.abort();
    }, [fetchStudents]);

    return (
        <StudentContext.Provider
            value={{
                students,
                stats,
                loading,
                error,
                filters,
                pageCount,
                setFilters,
                fetchStudents,
                createStudent,
                updateStudent,
                deleteStudent,
                setError,
                refreshStats,
            }}
        >
            {children}
        </StudentContext.Provider>
    );
};

export const useStudents = () => {
    const context = useContext(StudentContext);
    if (context === undefined) {
        throw new Error("useStudents must be used within a StudentProvider");
    }
    return context;
};

