"use client";

import React, { createContext, useContext, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { useChat } from './ChatContext';
import {
    setAllCounts,
    incrementUnreadNotifications,
    incrementUnreadMessages,
    addNewExam,
    addNewCourse,
    addNewMaterial,
    setScheduleReminder
} from '@/store/slices/notificationSlice';
import { requestNotificationPermission, registerServiceWorker, showLocalNotification } from '@/lib/pushNotifications';
import api from '@/lib/axios';
import { toast } from 'sonner';
import { useLanguage } from './LanguageContext';

const NotificationContext = createContext<any>(null);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { socket } = useChat();
    const { user } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const { language } = useLanguage();
    const scheduleIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const setupNotifications = useCallback(async () => {
        const granted = await requestNotificationPermission();
        if (granted) {
            await registerServiceWorker();
        }

        // Check for offline updates or other notifications on mount
        try {
            const res = await api.get('/dashboard/stats');
            if (res.data.success) {
                const stats = res.data.data;
                dispatch(setAllCounts({
                    unreadNotifications: stats.unreadNotificationsCount,
                    newExams: stats.unreadExamsCount,
                    newCourses: stats.unreadCoursesCount,
                    newMaterials: stats.unreadMaterialsCount,
                    hasScheduleReminder: stats.hasScheduleUpdate
                }));
            }
        } catch (error: any) {
            // Silence 401 errors as they are handled by the global axios interceptor
            if (error.response?.status !== 401) {
                console.error('Failed to fetch dashboard stats for notification check:', error);
            }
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
            if (user.role === 'student') {
                startScheduleChecker();
            }
        }
        return () => stopScheduleChecker();
    }, [user, setupNotifications, startScheduleChecker, stopScheduleChecker]);

    useEffect(() => {
        if (!socket) return;

        socket.on('new_notification', (data: any) => {
            dispatch(incrementUnreadNotifications());
            const title = language === 'ar' ? (data.titleAr || data.titleEn) : (data.titleEn || data.titleAr);
            const message = language === 'ar' ? (data.messageAr || data.messageEn) : (data.messageEn || data.messageAr);

            toast(title || 'Notification', {
                description: message,
                action: {
                    label: language === 'ar' ? 'عرض' : 'View',
                    onClick: () => window.location.href = '/dashboard/notifications'
                }
            });

            showLocalNotification(
                data.titleEn || 'New Notification',
                data.messageEn || 'You have received a new notification.',
                '/dashboard/notifications'
            );
        });

        socket.on('new_message', (data: any) => {
            // Prevent self-notifications
            if (user && (data.sender._id?.toString() === user._id?.toString() || data.sender?.toString() === user._id?.toString())) {
                return;
            }

            dispatch(incrementUnreadMessages());

            toast(language === 'ar' ? 'رسالة جديدة' : 'New Message', {
                description: `${data.sender.username}: ${data.message.content}`,
                action: {
                    label: language === 'ar' ? 'رد' : 'Reply',
                    onClick: () => window.location.href = '/dashboard/chat'
                }
            });

            showLocalNotification(
                'New Message',
                `${data.sender.username}: ${data.message.content}`,
                '/dashboard/chat'
            );
        });

        socket.on('new_exam', (data: any) => {
            dispatch(addNewExam());

            toast(language === 'ar' ? 'امتحان جديد' : 'New Exam Available', {
                description: language === 'ar' ? `تم نشر امتحان جديد: "${data.title}"` : `A new exam "${data.title}" has been posted.`,
                action: {
                    label: language === 'ar' ? 'فتح' : 'Open',
                    onClick: () => window.location.href = '/dashboard/exams'
                }
            });

            showLocalNotification(
                'New Exam Available',
                `A new exam "${data.title}" has been posted.`,
                '/dashboard/exams'
            );
        });

        socket.on('new_course', (data: any) => {
            dispatch(addNewCourse());

            toast(language === 'ar' ? 'دورة تدريبية جديدة' : 'New Course Added', {
                description: language === 'ar' ? `دورة جديدة: ${data.title}` : `New course: ${data.title}`,
                action: {
                    label: language === 'ar' ? 'عرض' : 'View',
                    onClick: () => window.location.href = '/dashboard/courses'
                }
            });

            showLocalNotification(
                'New Course Added',
                `New course: ${data.title}`,
                '/dashboard/courses'
            );
        });

        socket.on('new_material', (data: any) => {
            dispatch(addNewMaterial());

            toast(language === 'ar' ? 'ملف جديد' : 'New Material Uploaded', {
                description: language === 'ar' ? `تم رفع ملف جديد: ${data.title}` : `A new file has been uploaded: ${data.title}`,
                action: {
                    label: language === 'ar' ? 'عرض' : 'View',
                    onClick: () => window.location.href = '/dashboard/uploads'
                }
            });

            showLocalNotification(
                'New Material Uploaded',
                `A new file has been uploaded: ${data.title}`,
                '/dashboard/uploads'
            );
        });

        socket.on('schedule_update', (data: any) => {
            dispatch(setScheduleReminder(true));

            toast(language === 'ar' ? 'تحديث الجدول' : 'Schedule Updated', {
                description: language === 'ar' ? 'تم تحديث جدول الحصص الخاص بك' : 'Your class schedule has been updated.',
                action: {
                    label: language === 'ar' ? 'عرض' : 'View',
                    onClick: () => window.location.href = '/dashboard/schedule'
                }
            });

            showLocalNotification(
                'Schedule Updated',
                'Your class schedule has been updated.',
                '/dashboard/schedule'
            );
        });

        return () => {
            socket.off('new_notification');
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
