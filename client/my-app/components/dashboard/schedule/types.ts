// Schedule Entry Types
export interface ScheduleEntryData {
    _id: string;
    class_id: {
        _id: string;
        class_name: string;
        grade: string;
        section: string;
    };
    subject_id: {
        _id: string;
        subject_name: string;
    };
    teacher_id: {
        _id: string;
        user_id: {
            _id: string;
            personal_info: {
                first_name: string;
                last_name: string;
            };
        };
    };
    day: string;
    start_time: string;
    end_time: string;
    room?: string;
    academic_year: string;
}

export interface ScheduleFormData {
    class_id: string;
    subject_id: string;
    teacher_id: string;
    day: string;
    start_time: string;
    end_time: string;
    room: string;
    academic_year: string;
}

export interface ClassOption {
    _id: string;
    class_name: string;
    grade: string;
    section: string;
}

export interface SubjectOption {
    _id: string;
    subject_name: string;
}

export interface TeacherOption {
    _id: string;
    user_id: {
        _id: string;
        personal_info: {
            first_name: string;
            last_name: string;
        };
    };
}

// Constants
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const HOURS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"] as const;

export type Day = typeof DAYS[number];
export type Hour = typeof HOURS[number];
