import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

export interface ClassInfo {
    _id: string;
    class_name: string;
    grade: string | number;
    section: string;
    academic_year: string;
    status: string;
    current_students: number;
    capacity: number;
    room_number?: string;
}

export interface BaseSubject {
    _id: string;
    subject_name: string;
    subject_code: string;
    credits: number;
}

interface DashboardDataState {
    classes: ClassInfo[];
    subjects: BaseSubject[];
    weekendDays: number[];
    loading: boolean;
    error: string | null;
}

const initialState: DashboardDataState = {
    classes: [],
    subjects: [],
    weekendDays: [0, 6],
    loading: false,
    error: null,
};

export const fetchAllDashboardData = createAsyncThunk(
    "dashboardData/fetchAll",
    async (_, { rejectWithValue }) => {
        try {
            const [classesRes, subjectsRes, settingsRes] = await Promise.all([
                api.get("/classes?limit=1000"),
                api.get("/subjects?limit=1000"),
                api.get("/dashboard/settings/weekend_days")
            ]);

            return {
                classes: classesRes.data.data?.classes || [],
                subjects: subjectsRes.data.data?.subjects || [],
                weekendDays: settingsRes.data.data?.value || [0, 6]
            };
        } catch (error: any) {
            return rejectWithValue("Failed to fetch dashboard data");
        }
    }
);

const dashboardDataSlice = createSlice({
    name: "dashboardData",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchAllDashboardData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchAllDashboardData.fulfilled, (state, action) => {
                state.loading = false;
                state.classes = action.payload.classes;
                state.subjects = action.payload.subjects;
                state.weekendDays = action.payload.weekendDays;
            })
            .addCase(fetchAllDashboardData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            });
    },
});

export default dashboardDataSlice.reducer;
