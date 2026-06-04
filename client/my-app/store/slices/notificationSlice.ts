import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface NotificationState {
    unreadMessages: number;
    newExams: number;
    newCourses: number;
    newMaterials: number;
    hasScheduleReminder: boolean;
    unreadNotifications: number;
}

const initialState: NotificationState = {
    unreadMessages: 0,
    unreadNotifications: 0,
    newExams: 0,
    newCourses: 0,
    newMaterials: 0,
    hasScheduleReminder: false,
};

const notificationSlice = createSlice({
    name: "notifications",
    initialState,
    reducers: {
        setUnreadMessages: (state, action: PayloadAction<number>) => {
            state.unreadMessages = action.payload;
        },
        incrementUnreadMessages: (state) => {
            state.unreadMessages += 1;
        },
        resetUnreadMessages: (state) => {
            state.unreadMessages = 0;
        },
        setUnreadNotifications: (state, action: PayloadAction<number>) => {
            state.unreadNotifications = action.payload;
        },
        incrementUnreadNotifications: (state) => {
            state.unreadNotifications += 1;
        },
        resetUnreadNotifications: (state) => {
            state.unreadNotifications = 0;
        },
        setNewExams: (state, action: PayloadAction<number>) => {
            state.newExams = action.payload;
        },
        addNewExam: (state) => {
            state.newExams += 1;
        },
        resetNewExams: (state) => {
            state.newExams = 0;
        },
        setNewCourses: (state, action: PayloadAction<number>) => {
            state.newCourses = action.payload;
        },
        addNewCourse: (state) => {
            state.newCourses += 1;
        },
        resetNewCourses: (state) => {
            state.newCourses = 0;
        },
        setNewMaterials: (state, action: PayloadAction<number>) => {
            state.newMaterials = action.payload;
        },
        addNewMaterial: (state) => {
            state.newMaterials += 1;
        },
        resetNewMaterials: (state) => {
            state.newMaterials = 0;
        },
        setScheduleReminder: (state, action: PayloadAction<boolean>) => {
            state.hasScheduleReminder = action.payload;
        },
        resetScheduleReminder: (state) => {
            state.hasScheduleReminder = false;
        },
        setAllCounts: (state, action: PayloadAction<{
            unreadMessages?: number;
            unreadNotifications?: number;
            newExams?: number;
            newCourses?: number;
            newMaterials?: number;
            hasScheduleReminder?: boolean;
        }>) => {
            if (action.payload.unreadMessages !== undefined) state.unreadMessages = action.payload.unreadMessages;
            if (action.payload.unreadNotifications !== undefined) state.unreadNotifications = action.payload.unreadNotifications;
            if (action.payload.newExams !== undefined) state.newExams = action.payload.newExams;
            if (action.payload.newCourses !== undefined) state.newCourses = action.payload.newCourses;
            if (action.payload.newMaterials !== undefined) state.newMaterials = action.payload.newMaterials;
            if (action.payload.hasScheduleReminder !== undefined) state.hasScheduleReminder = action.payload.hasScheduleReminder;
        },
        clearAllNotifications: (state) => {
            return initialState;
        },
    },
});

export const {
    setUnreadMessages,
    incrementUnreadMessages,
    resetUnreadMessages,
    setUnreadNotifications,
    incrementUnreadNotifications,
    resetUnreadNotifications,
    setNewExams,
    addNewExam,
    resetNewExams,
    setNewCourses,
    addNewCourse,
    resetNewCourses,
    setNewMaterials,
    addNewMaterial,
    resetNewMaterials,
    setScheduleReminder,
    resetScheduleReminder,
    setAllCounts,
    clearAllNotifications,
} = notificationSlice.actions;

export default notificationSlice.reducer;
