"use client";

import React, { createContext, useContext, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { useChat } from './ChatContext';
import {
    incrementUnreadMessages,
    addNewExam,
    addNewCourse,
    addNewMaterial,
    setScheduleReminder
} from '@/store/slices/notificationSlice';
import { requestNotificationPermission, registerServiceWorker, showLocalNotification } from '@/lib/pushNotifications';
import api from '@/lib/axios';

const NotificationContext = createContext<any>(null);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { socket } = useChat();
    const { user } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const scheduleIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const setupNotifications = useCallback(async () => {
        const granted = await requestNotificationPermission();
        if (granted) {
            await registerServiceWorker();
        }

        // Check for offline schedule updates or other notifications on mount
        try {
            const res = await api.get('/dashboard/stats');
            if (res.data.success && res.data.data.hasScheduleUpdate) {
                dispatch(setScheduleReminder(true));
            }
        } catch (error) {
            console.error('Failed to fetch dashboard stats for notification check:', error);
        }
    }, [dispatch]);

    const startScheduleChecker = useCallback(() => {
        const checkSchedule = async () => {
            try {
                const res = await api.get('/schedules/my-schedule');
                if (res.data.success) {
                    const schedule = res.data.data;
                    const now = new Date();
                    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });

                    const todaysClasses = schedule.filter((s: any) => s.day === currentDay);

                    todaysClasses.forEach((cls: any) => {
                        const [hours, minutes] = cls.start_time.split(':').map(Number);
                        const classTime = new Date();
                        classTime.setHours(hours, minutes, 0, 0);

                        const diffInMinutes = (classTime.getTime() - now.getTime()) / (1000 * 60);

                        // Notify if class starts in exactly 10 minutes (or within the 5 min window)
                        if (diffInMinutes > 0 && diffInMinutes <= 10) {
                            dispatch(setScheduleReminder(true));
                            showLocalNotification(
                                'Class Reminder',
                                `Your ${cls.subject_id?.subject_name || 'class'} starts in ${Math.round(diffInMinutes)} minutes!`,
                                '/dashboard/schedule'
                            );
                        }
                    });
                }
            } catch (error) {
                console.error('Failed to check schedule:', error);
            }
        };

        checkSchedule(); // Check immediately
        scheduleIntervalRef.current = setInterval(checkSchedule, 5 * 60 * 1000); // Check every 5 mins
    }, [dispatch]);

    const stopScheduleChecker = useCallback(() => {
        if (scheduleIntervalRef.current) {
            clearInterval(scheduleIntervalRef.current);
            scheduleIntervalRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (user) {
            setupNotifications();
            startScheduleChecker();
        }
        return () => stopScheduleChecker();
    }, [user, setupNotifications, startScheduleChecker, stopScheduleChecker]);

    useEffect(() => {
        if (!socket) return;

        socket.on('new_message', (data: any) => {
            dispatch(incrementUnreadMessages());
            showLocalNotification(
                'New Message',
                `${data.sender.username}: ${data.message.content}`,
                '/dashboard/chat'
            );
        });

        socket.on('new_exam', (data: any) => {
            dispatch(addNewExam());
            showLocalNotification(
                'New Exam Available',
                `A new exam "${data.title}" has been posted.`,
                '/dashboard/exams'
            );
        });

        socket.on('new_course', (data: any) => {
            dispatch(addNewCourse());
            showLocalNotification(
                'New Course Added',
                `New course: ${data.title}`,
                '/dashboard/courses'
            );
        });

        socket.on('new_material', (data: any) => {
            dispatch(addNewMaterial());
            showLocalNotification(
                'New Material Uploaded',
                `A new file has been uploaded: ${data.title}`,
                '/dashboard/uploads'
            );
        });

        socket.on('schedule_update', (data: any) => {
            dispatch(setScheduleReminder(true));
            showLocalNotification(
                'Schedule Updated',
                'Your class schedule has been updated.',
                '/dashboard/schedule'
            );
        });

        return () => {
            socket.off('new_message');
            socket.off('new_exam');
            socket.off('new_course');
            socket.off('new_material');
            socket.off('schedule_update');
        };
    }, [socket, dispatch]);

    const value = useMemo(() => ({}), []);

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => useContext(NotificationContext);
