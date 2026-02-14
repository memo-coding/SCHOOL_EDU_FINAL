import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

export interface ScheduleEntry {
    _id: string;
    class_id: any;
    subject_id: any;
    teacher_id: any;
    day: string;
    start_time: string;
    end_time: string;
    room: string;
    academic_year: string;
}

interface ScheduleState {
    list: ScheduleEntry[];
    loading: boolean;
    error: string | null;
}

const initialState: ScheduleState = {
    list: [],
    loading: false,
    error: null,
};

export const fetchSchedules = createAsyncThunk(
    "schedules/fetchSchedules",
    async (classId: string, { rejectWithValue }) => {
        try {
            const response = await api.get(`/schedules?class_id=${classId}`);
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to fetch schedules");
        }
    }
);

export const createScheduleEntry = createAsyncThunk(
    "schedules/createEntry",
    async (data: any, { rejectWithValue, dispatch }) => {
        try {
            const response = await api.post("/schedules", data);
            return response.data.data;
        } catch (error: any) {
            const errorMessage = error.response?.data?.errors?.join(", ") || error.response?.data?.message || "Failed to create entry";
            return rejectWithValue(errorMessage);
        }
    }
);

export const deleteScheduleEntry = createAsyncThunk(
    "schedules/deleteEntry",
    async (id: string, { rejectWithValue }) => {
        try {
            await api.delete(`/schedules/${id}`);
            return id;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to delete entry");
        }
    }
);

const scheduleSlice = createSlice({
    name: "schedules",
    initialState,
    reducers: {
        clearSchedules: (state) => {
            state.list = [];
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchSchedules.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchSchedules.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload;
            })
            .addCase(fetchSchedules.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })
            .addCase(createScheduleEntry.fulfilled, (state, action) => {
                state.list.push(action.payload);
            })
            .addCase(deleteScheduleEntry.fulfilled, (state, action) => {
                state.list = state.list.filter((s) => s._id !== action.payload);
            });
    },
});

export const { clearSchedules } = scheduleSlice.actions;
export default scheduleSlice.reducer;
