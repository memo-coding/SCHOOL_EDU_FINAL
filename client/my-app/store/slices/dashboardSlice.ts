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
    financialHealth?: {
        paid: number;
        pending: number;
        overdue: number;
        partial: number;
        totalExpected: number;
        totalCollected: number;
        totalExpenses: number;
    };
    attendance?: {
        todayCount: number;
    };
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
        const MAX_RETRIES = 2;
        let attempt = 0;

        while (attempt <= MAX_RETRIES) {
            try {
                console.log(`[Dashboard] Fetching stats (Attempt ${attempt + 1})...`);
                const response = await api.get("/dashboard/stats");
                return response.data.data;
            } catch (error: any) {
                console.error(`[Dashboard] Attempt ${attempt + 1} failed:`, error.message);

                if (attempt === MAX_RETRIES) {
                    return rejectWithValue(error.response?.data?.message || "Failed to fetch dashboard statistics after multiple attempts");
                }

                // Wait before retrying (2s, 4s)
                attempt++;
                const delay = attempt * 2000;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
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
