"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import axios from "axios";
import api from "@/lib/axios";

export interface ClassInfo {
    _id: string;
    class_name: string;
    grade: string | number;
    section: string;
    academic_year?: string;
}

export interface BaseSubject {
    _id: string;
    subject_name: string;
    subject_code: string;
    credits: number;
}

interface DashboardDataContextType {
    classes: ClassInfo[];
    subjects: BaseSubject[];
    weekendDays: number[];
    loading: boolean;
    error: string | null;
    fetchClasses: () => Promise<void>;
    fetchSubjects: () => Promise<void>;
    fetchSettings: () => Promise<void>;
    refreshAll: () => Promise<void>;
}

const DashboardDataContext = createContext<DashboardDataContextType | undefined>(undefined);

export const DashboardDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [subjects, setSubjects] = useState<BaseSubject[]>([]);
    const [weekendDays, setWeekendDays] = useState<number[]>([0, 6]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchClasses = useCallback(async () => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (!token || token === "undefined" || token === "null") return;

        try {
            const response = await api.get("/classes?limit=1000");
            if (response.data.success && response.data.data?.classes) {
                setClasses(response.data.data.classes);
            }
        } catch (err: any) {
            console.error("Failed to fetch classes", err);
        }
    }, []);

    const fetchSubjects = useCallback(async () => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (!token || token === "undefined" || token === "null") return;

        try {
            const response = await api.get("/subjects?limit=1000");
            if (response.data.success && response.data.data?.subjects) {
                setSubjects(response.data.data.subjects);
            }
        } catch (err: any) {
            console.error("Failed to fetch available subjects", err);
        }
    }, []);

    const fetchSettings = useCallback(async () => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (!token || token === "undefined" || token === "null") return;

        try {
            const response = await api.get("/dashboard/settings/weekend_days");
            if (response.data.success && response.data.data?.value) {
                setWeekendDays(response.data.data.value);
            }
        } catch (err: any) {
            console.error("Failed to fetch weekend settings", err);
        }
    }, []);

    const refreshAll = useCallback(async () => {
        if (typeof window === "undefined") return;
        const token = localStorage.getItem("token");
        if (!token || token === "undefined" || token === "null") return;

        setLoading(true);
        setError(null);
        try {
            await Promise.all([fetchClasses(), fetchSubjects(), fetchSettings()]);
        } catch (err: any) {
            setError("Failed to refresh dashboard data");
        } finally {
            setLoading(false);
        }
    }, [fetchClasses, fetchSubjects, fetchSettings]);

    useEffect(() => {
        refreshAll();
    }, [refreshAll]);

    return (
        <DashboardDataContext.Provider
            value={{
                classes,
                subjects,
                weekendDays,
                loading,
                error,
                fetchClasses,
                fetchSubjects,
                fetchSettings,
                refreshAll
            }}
        >
            {children}
        </DashboardDataContext.Provider>
    );
};

export const useDashboardData = () => {
    const context = useContext(DashboardDataContext);
    if (context === undefined) {
        throw new Error("useDashboardData must be used within a DashboardDataProvider");
    }
    return context;
};
