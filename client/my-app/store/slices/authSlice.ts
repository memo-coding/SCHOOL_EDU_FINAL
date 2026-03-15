import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

interface User {
    _id: string;
    username: string;
    email: string;
    role: string;
    name?: string;
    avatar?: string;
    personal_info?: {
        gender?: string;
        first_name: string;
        last_name: string;
        phones?: { number: string; type: string }[];
    };
}

interface AuthState {
    user: User | null;
    student?: any;
    teacher?: any;
    token: string | null;
    loading: boolean;
    error: string | null;
    initialized: boolean;
}

const initialState: AuthState = {
    user: null,
    token: null,
    loading: false,
    error: null,
    initialized: false,
};

export const login = createAsyncThunk(
    "auth/login",
    async (credentials: any, { rejectWithValue }) => {
        try {
            const response = await api.post("/auth/login", credentials);
            const { data } = response.data;
            if (typeof window !== "undefined") {
                localStorage.setItem("token", data.token);
                localStorage.setItem("user", JSON.stringify(data.user));
            }
            return data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Login failed");
        }
    }
);

export const fetchMe = createAsyncThunk(
    "auth/fetchMe",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.get("/auth/me");
            return response.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to fetch user profile");
        }
    }
);

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        initialize: (state) => {
            if (typeof window !== "undefined") {
                const token = localStorage.getItem("token");
                const user = localStorage.getItem("user");
                if (token && user) {
                    state.token = token;
                    state.user = JSON.parse(user);
                }
            }
            state.initialized = true;
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.student = null;
            state.teacher = null;
            if (typeof window !== "undefined") {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
            }
        },
        updateUser: (state, action: PayloadAction<User>) => {
            state.user = action.payload;
            if (typeof window !== "undefined") {
                localStorage.setItem("user", JSON.stringify(action.payload));
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(login.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(login.fulfilled, (state, action: PayloadAction<{ user: User; token: string }>) => {
                state.loading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
            })
            .addCase(login.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })
            .addCase(fetchMe.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchMe.fulfilled, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.user = action.payload.data.user;
                if (action.payload.data.student) state.student = action.payload.data.student;
                if (action.payload.data.teacher) state.teacher = action.payload.data.teacher;
            })
            .addCase(fetchMe.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            });
    },
});

export const { initialize, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;
