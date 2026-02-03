import { configureStore as rtkConfigureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import dashboardReducer from "./slices/dashboardSlice";
import studentReducer from "./slices/studentSlice";
import dashboardDataReducer from "./slices/dashboardDataSlice";
import scheduleReducer from "./slices/scheduleSlice";
import userReducer from "./slices/userSlice";
import courseReducer from "./slices/courseSlice";

import notificationReducer from "./slices/notificationSlice";

export const store = rtkConfigureStore({
    reducer: {
        auth: authReducer,
        dashboard: dashboardReducer,
        students: studentReducer,
        dashboardData: dashboardDataReducer,
        schedules: scheduleReducer,
        users: userReducer,
        notifications: notificationReducer,
        courses: courseReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
