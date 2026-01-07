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

export interface User {
    _id: string;
    username: string;
    email: string;
    role: "student" | "teacher" | "admin" | "super_admin" | "supervisor";
    personal_info: PersonalInfo;
    createdAt?: string;
    updatedAt?: string;
}

export interface UserStats {
    totalUsers: number;
    students: number;
    teachers: number;
    admins: number;
}

export interface UserFilters {
    username: string;
    email: string;
    role: string;
    fullName: string;
    phone: string;
    address: string;
}

interface UserContextType {
    users: User[];
    stats: UserStats;
    loading: boolean;
    error: string | null;
    filters: UserFilters;
    setFilters: React.Dispatch<React.SetStateAction<UserFilters>>;
    fetchUsers: (signal?: AbortSignal) => Promise<void>;
    createUser: (userData: any) => Promise<User>;
    updateUser: (id: string, data: any) => Promise<User>;
    deleteUser: (id: string) => Promise<void>;
    setError: React.Dispatch<React.SetStateAction<string | null>>;
    refreshUsers: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [stats, setStats] = useState<UserStats>({
        totalUsers: 0,
        students: 0,
        teachers: 0,
        admins: 0
    });

    const [filters, setFilters] = useState<UserFilters>({
        username: "",
        email: "",
        role: "",
        fullName: "",
        phone: "",
        address: ""
    });

    const calculateStats = useCallback((userList: User[]) => {
        const totalUsers = userList.length;
        const students = userList.filter(u => u.role === 'student').length;
        const teachers = userList.filter(u => u.role === 'teacher').length;
        const admins = userList.filter(u => u.role === 'admin' || u.role === 'super_admin').length;

        setStats({ totalUsers, students, teachers, admins });
    }, []);

    const fetchUsers = useCallback(async (signal?: AbortSignal) => {
        if (typeof window === "undefined") return;
        const token = localStorage.getItem("token");
        if (!token || token === "undefined" || token === "null") return;

        try {
            setLoading(true);
            setError(null);

            const response = await api.get("/users", { signal });

            if (response.data.success && Array.isArray(response.data.data)) {
                setUsers(response.data.data);
                calculateStats(response.data.data);
            }
        } catch (err: any) {
            if (axios.isCancel(err)) return;
            setError(err.response?.data?.message || err.message || "Failed to fetch users");
        } finally {
            setLoading(false);
        }
    }, [calculateStats]);

    const createUser = async (userData: any) => {
        try {
            setLoading(true);
            setError(null);
            const response = await api.post("/users", userData);
            if (response.data.success) {
                const newUser = response.data.data;
                setUsers(prev => [newUser, ...prev]);
                calculateStats([newUser, ...users]);
                return newUser;
            }
            throw new Error(response.data.message || "Failed to create user");
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || "Failed to create user";
            setError(msg);
            throw new Error(msg);
        } finally {
            setLoading(false);
        }
    };

    const updateUser = async (id: string, data: any) => {
        try {
            setLoading(true);
            setError(null);
            const response = await api.put(`/users/${id}`, data);
            if (response.data.success) {
                const updatedUser = response.data.data;
                const newUsers = users.map(u => u._id === id ? updatedUser : u);
                setUsers(newUsers);
                calculateStats(newUsers);
                return updatedUser;
            }
            throw new Error(response.data.message || "Failed to update user");
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || "Failed to update user";
            setError(msg);
            throw new Error(msg);
        } finally {
            setLoading(false);
        }
    };

    const deleteUser = async (id: string) => {
        try {
            setLoading(true);
            setError(null);
            const response = await api.delete(`/users/${id}`);
            if (response.data.success) {
                const newUsers = users.filter(u => u._id !== id);
                setUsers(newUsers);
                calculateStats(newUsers);
            } else {
                throw new Error(response.data.message || "Failed to delete user");
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || "Failed to delete user";
            setError(msg);
            throw new Error(msg);
        } finally {
            setLoading(false);
        }
    };

    const refreshUsers = () => fetchUsers();

    useEffect(() => {
        const controller = new AbortController();
        fetchUsers(controller.signal);
        return () => controller.abort();
    }, [fetchUsers]);

    return (
        <UserContext.Provider
            value={{
                users,
                stats,
                loading,
                error,
                filters,
                setFilters,
                fetchUsers,
                createUser,
                updateUser,
                deleteUser,
                setError,
                refreshUsers
            }}
        >
            {children}
        </UserContext.Provider>
    );
};

export const useUsers = () => {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error("useUsers must be used within a UserProvider");
    }
    return context;
};
