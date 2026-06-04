import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/axios";

export interface UserInfo {
    _id: string;
    email: string;
    username: string;
    personal_info?: {
        first_name: string;
        last_name: string;
        phones?: Array<{ number: string }>;
    };
}

export interface ClassInfo {
    _id: string;
    class_name: string;
    grade: number;
    section: string;
}

export interface Student {
    _id: string;
    student_code: string;
    user_id?: UserInfo;
    class_id?: ClassInfo;
    academic_status: string;
    fee_status: string;
    enrollment_date: string;
    createdAt: string;
    total_absences?: number;
    days_present?: number;
    deletion_request?: {
        status: 'none' | 'pending' | 'approved' | 'rejected';
        reason?: string;
        requested_by?: string | { username: string; _id: string };
        requested_at?: string;
    };
}

export interface StudentStats {
    total: number;
    active: number;
    graduated: number;
    suspended: number;
}

interface StudentState {
    list: Student[];
    stats: StudentStats;
    pagination: {
        current_page: number;
        total_pages: number;
        total_records: number;
    };
    loading: boolean;
    error: string | null;
    filters: {
        status: string;
        fees: string;
        classId: string;
        search: string;
        page: number;
    };
}

const initialState: StudentState = {
    list: [],
    stats: { total: 0, active: 0, graduated: 0, suspended: 0 },
    pagination: {
        current_page: 1,
        total_pages: 1,
        total_records: 0,
    },
    loading: false,
    error: null,
    filters: {
        status: "",
        fees: "",
        classId: "",
        search: "",
        page: 1,
    },
};

export const fetchStudents = createAsyncThunk(
    "students/fetchStudents",
    async (params: any, { rejectWithValue }) => {
        try {
            const response = await api.get("/students", { params });
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to fetch students");
        }
    }
);

export const createStudent = createAsyncThunk(
    "students/createStudent",
    async ({ userData, studentData }: { userData: any; studentData: any }, { rejectWithValue }) => {
        const userRes = await api.post("/users", userData);
        const newUser = userRes.data.data;
        try {
            await api.post("/students", { ...studentData, user_id: newUser._id });
            return null;
        } catch (error: any) {
            await api.delete(`/users/${newUser._id}`).catch(() => {});
            return rejectWithValue(error.response?.data?.message || "Failed to create student");
        }
    }
);

export const updateStudent = createAsyncThunk(
    "students/updateStudent",
    async ({ id, data }: { id: string; data: any }, { rejectWithValue }) => {
        try {
            const response = await api.put(`/students/${id}`, data);
            return response.data.data.student;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to update student");
        }
    }
);

export const deleteStudent = createAsyncThunk(
    "students/deleteStudent",
    async (id: string, { rejectWithValue }) => {
        try {
            await api.delete(`/students/${id}`);
            return id;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to delete student");
        }
    }
);

export const requestStudentDeletion = createAsyncThunk(
    "students/requestStudentDeletion",
    async ({ id, reason }: { id: string; reason: string }, { rejectWithValue }) => {
        try {
            const response = await api.post(`/students/${id}/request-deletion`, { reason });
            return response.data.data;
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to request deletion");
        }
    }
);

export const handleStudentDeletionRequest = createAsyncThunk(
    "students/handleStudentDeletionRequest",
    async ({ id, action }: { id: string; action: 'approved' | 'rejected' }, { rejectWithValue }) => {
        try {
            const response = await api.post(`/students/${id}/handle-deletion`, { action });
            return { id, action, data: response.data.data };
        } catch (error: any) {
            return rejectWithValue(error.response?.data?.message || "Failed to handle deletion request");
        }
    }
);

const studentSlice = createSlice({
    name: "students",
    initialState,
    reducers: {
        setFilters: (state, action: PayloadAction<Partial<StudentState["filters"]>>) => {
            state.filters = { ...state.filters, ...action.payload };
        },
        resetFilters: (state) => {
            state.filters = initialState.filters;
        },
    },
    extraReducers: (builder) => {
        builder
            // Fetch Students
            .addCase(fetchStudents.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchStudents.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload.students;
                state.pagination = action.payload.pagination;
                if (action.payload.stats) {
                    state.stats = action.payload.stats;
                }
            })
            .addCase(fetchStudents.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })
            // Create Student
            .addCase(createStudent.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createStudent.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(createStudent.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload as string;
            })
            // Update Student
            .addCase(updateStudent.pending, (state) => {
                state.loading = true;
            })
            .addCase(updateStudent.fulfilled, (state, action) => {
                state.loading = false;
                state.list = state.list.map((s) => (s._id === action.payload._id ? action.payload : s));
            })
            .addCase(updateStudent.rejected, (state) => {
                state.loading = false;
            })
            // Delete Student
            .addCase(deleteStudent.pending, (state) => {
                state.loading = true;
            })
            .addCase(deleteStudent.fulfilled, (state, action) => {
                state.loading = false;
                state.list = state.list.filter((s) => s._id !== action.payload);
            })
            .addCase(deleteStudent.rejected, (state) => {
                state.loading = false;
            })
            // Request Student Deletion
            .addCase(requestStudentDeletion.pending, (state) => {
                state.loading = true;
            })
            .addCase(requestStudentDeletion.fulfilled, (state, action) => {
                state.loading = false;
                state.list = state.list.map((s) => (s._id === action.payload._id ? action.payload : s));
            })
            .addCase(requestStudentDeletion.rejected, (state) => {
                state.loading = false;
            })
            // Handle Student Deletion Request
            .addCase(handleStudentDeletionRequest.pending, (state) => {
                state.loading = true;
            })
            .addCase(handleStudentDeletionRequest.fulfilled, (state, action) => {
                state.loading = false;
                if (action.payload.action === 'approved') {
                    state.list = state.list.filter((s) => s._id !== action.payload.id);
                } else {
                    state.list = state.list.map((s) => (s._id === action.payload.id ? action.payload.data : s));
                }
            })
            .addCase(handleStudentDeletionRequest.rejected, (state) => {
                state.loading = false;
            });
    },
});

export const { setFilters, resetFilters } = studentSlice.actions;
export default studentSlice.reducer;
