import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

export interface User {
    _id: string;
    username: string;
    email: string;
    role: "student" | "teacher" | "admin" | "super_admin";
    personal_info: {
        first_name: string;
        last_name: string;
        phones: { number: string; type: string }[];
        addresses: { address_line: string; type: string }[];
    };
    teacher_profile?: {
        subjects: string[];
    };
    createdAt?: string;
}

export interface UserStats {
    totalUsers: number;
    students: number;
    teachers: number;
    admins: number;
}

interface UserState {
    list: User[];
    stats: UserStats;
    loading: boolean;
    error: string | null;
}

const initialState: UserState = {
    list: [],
    stats: { totalUsers: 0, students: 0, teachers: 0, admins: 0 },
    loading: false,
    error: null,
};

const calculateStats = (users: User[]): UserStats => {
    return {
        totalUsers: users.length,
        students: users.filter((u) => u.role === "student").length,
        teachers: users.filter((u) => u.role === "teacher").length,
        admins: users.filter((u) => u.role === "admin" || u.role === "super_admin").length,
    };
};

export const fetchUsers = createAsyncThunk(
    "users/fetchUsers",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.get("/users");
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to fetch users");
        }
    }
);

export const createUser = createAsyncThunk(
    "users/createUser",
    async (userData: any, { rejectWithValue }) => {
        try {
            const response = await api.post("/users", userData);
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to create user");
        }
    }
);

export const updateUser = createAsyncThunk(
    "users/updateUser",
    async ({ id, data }: { id: string; data: any }, { rejectWithValue }) => {
        try {
            const response = await api.put(`/users/${id}`, data);
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to update user");
        }
    }
);

export const deleteUser = createAsyncThunk(
    "users/deleteUser",
    async (id: string, { rejectWithValue }) => {
        try {
            await api.delete(`/users/${id}`);
            return id;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to delete user");
        }
    }
);

const userSlice = createSlice({
    name: "users",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchUsers.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload;
                state.stats = calculateStats(action.payload);
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })
            .addCase(createUser.fulfilled, (state, action) => {
                state.list.unshift(action.payload);
                state.stats = calculateStats(state.list);
            })
            .addCase(updateUser.fulfilled, (state, action) => {
                state.list = state.list.map((u) => (u._id === action.payload._id ? action.payload : u));
                state.stats = calculateStats(state.list);
            })
            .addCase(deleteUser.fulfilled, (state, action) => {
                state.list = state.list.filter((u) => u._id !== action.payload);
                state.stats = calculateStats(state.list);
            });
    },
});

export default userSlice.reducer;
