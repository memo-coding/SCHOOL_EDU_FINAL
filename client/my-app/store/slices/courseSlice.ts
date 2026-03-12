import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

export interface Course {
    _id: string;
    title: string;
    description: string;
    class_subject_id: {
        _id: string;
        academic_year: string;
        subject_id: {
            subject_name: string;
        };
        class_id: {
            class_name: string;
            grade: string;
        };
    };
    createdAt: string;
    teacher_id?: {
        _id: string;
        user_id: {
            personal_info: {
                first_name: string;
                last_name: string;
            };
        };
    };
    is_free: boolean;
    price: number;
    has_access?: boolean;
    thumbnail?: string;
}

interface CourseState {
    list: Course[];
    loading: boolean;
    error: string | null;
}

const initialState: CourseState = {
    list: [],
    loading: false,
    error: null,
};

export const fetchCourses = createAsyncThunk(
    "courses/fetchCourses",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.get("/courses");
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to fetch courses");
        }
    }
);

const courseSlice = createSlice({
    name: "courses",
    initialState,
    reducers: {
        resetCourses: (state) => {
            state.list = [];
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCourses.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchCourses.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload;
            })
            .addCase(fetchCourses.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            });
    },
});

export const { resetCourses } = courseSlice.actions;
export default courseSlice.reducer;
