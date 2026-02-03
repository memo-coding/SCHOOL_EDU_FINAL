/**
 * Common type definitions shared across the application
 * Consolidates duplicate types from multiple contexts
 */

// ============================================
// User & Personal Info Types
// ============================================

export interface Address {
    address_line: string;
    type: string;
}

export interface Phone {
    number: string;
    type: string;
}

export interface PersonalInfo {
    first_name?: string;
    last_name?: string;
    phones?: Phone[];
    addresses?: Address[];
    phone?: string;
    date_of_birth?: string;
    gender?: string;
}

export interface User {
    _id: string;
    username: string;
    email: string;
    role: string;
    personal_info?: PersonalInfo;
    createdAt?: string;
    updatedAt?: string;
}

// ============================================
// Class & Subject Types
// ============================================

export interface ClassInfo {
    _id: string;
    class_name: string;
    grade: string | number;
    section?: string;
    academic_year?: string;
    capacity?: number;
    current_students?: number;
    head_teacher?: User;
    room_number?: string;
    status?: string;
}

export interface BaseSubject {
    _id: string;
    subject_name: string;
    subject_code: string;
    credits?: number;
    description?: string;
}

export interface ClassSubject {
    _id: string;
    class_id: ClassInfo | string;
    subject_id: BaseSubject | string;
    academic_year?: string;
    status?: string;
}

// ============================================
// Student Types
// ============================================

export interface Student {
    _id: string;
    student_code: string;
    user_id: User | string;
    class_id: ClassInfo | string;
    academic_status: 'active' | 'graduated' | 'suspended' | 'withdrawn';
    fee_status: 'paid' | 'pending' | 'overdue';
    enrollment_date?: string;
    createdAt?: string;
    total_absences?: number;
    days_present?: number;
}

export interface StudentStats {
    total: number;
    active: number;
    graduated: number;
    suspended: number;
}

// ============================================
// Schedule Types
// ============================================

export interface Schedule {
    _id: string;
    day: string;
    start_time: string;
    end_time: string;
    subject_id?: BaseSubject | string;
    class_id?: ClassInfo | string;
    teacher_id?: User | string;
    room?: string;
}

// ============================================
// Course & Exam Types
// ============================================

export interface Course {
    _id: string;
    title: string;
    description?: string;
    class_subject_id: ClassSubject | string;
    createdAt?: string;
}

export interface Exam {
    _id: string;
    title: string;
    description?: string;
    class_subject_id: ClassSubject | string;
    start_time: string;
    end_time: string;
    total_marks?: number;
    passing_marks?: number;
    status?: string;
}

// ============================================
// Attendance Types
// ============================================

export interface Absence {
    _id: string;
    student_id: Student | string;
    subject_id: BaseSubject | string;
    date: string;
    session: 'morning' | 'afternoon';
    period?: string;
    reason?: string;
    reason_details?: string;
    status: 'pending' | 'approved' | 'rejected';
}

// ============================================
// Notification Types
// ============================================

export interface Notification {
    _id: string;
    user_id: string;
    type: string;
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
}

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

// ============================================
// Filter Types
// ============================================

export interface BaseFilters {
    search?: string;
    page?: number;
    limit?: number;
}

export interface StudentFilters extends BaseFilters {
    status?: string;
    fees?: string;
    classId?: string;
}

export interface UserFilters extends BaseFilters {
    role?: string;
}
