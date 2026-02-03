import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

interface DashboardStats {
    students: {
        total: number;
        active: number;
    };
    teachers: {
        total: number;
    };
    classes: {
        total: number;
    };
    users: {
        total: number;
    };
    fees?: any;
    classCapacity?: any[];
    recentActivity?: any[];
    hasScheduleUpdate?: boolean;
}

interface DashboardState {
    stats: DashboardStats | null;
    loading: boolean;
    error: string | null;
}

const initialState: DashboardState = {
    stats: null,
    loading: false,
    error: null,
};

export const fetchDashboardStats = createAsyncThunk(
    "dashboard/fetchStats",
    async (_, { rejectWithValue }) => {
        try {
            console.log("Fetching dashboard stats...");
            const response = await api.get("/dashboard/stats");
            console.log("Dashboard stats response:", response.data);
            return response.data.data;
        } catch (error: any) {
            console.error("Fetch dashboard stats failed:", error);
            return rejectWithValue(error.response?.data?.message || "Failed to fetch dashboard statistics");
        }
    }
);

const dashboardSlice = createSlice({
    name: "dashboard",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchDashboardStats.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchDashboardStats.fulfilled, (state, action: PayloadAction<DashboardStats>) => {
                state.loading = false;
                state.stats = action.payload;
            })
            .addCase(fetchDashboardStats.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            });
    },
});

export default dashboardSlice.reducer;
