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
    clearAllNotifications,
} = notificationSlice.actions;

export default notificationSlice.reducer;
