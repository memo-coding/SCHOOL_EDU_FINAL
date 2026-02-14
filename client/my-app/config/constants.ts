export const ROLES = {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    TEACHER: 'teacher',
    STUDENT: 'student'
};

export const ACADEMIC_STATUS = {
    ACTIVE: 'active',
    TRANSFERRED: 'transferred',
    GRADUATED: 'graduated',
    SUSPENDED: 'suspended'
};

export const FEE_STATUS = {
    PAID: 'paid',
    PENDING: 'pending',
    OVERDUE: 'overdue',
    PARTIAL: 'partial',
    CANCELLED: 'cancelled'
};

export const FEE_TYPES = {
    TUITION: 'tuition',
    TRANSPORTATION: 'transportation',
    BOOKS: 'books',
    UNIFORM: 'uniform',
    ACTIVITIES: 'activities',
    OTHER: 'other'
};

export const PAYMENT_METHODS = {
    CASH: 'cash',
    BANK_TRANSFER: 'bank_transfer',
    CREDIT_CARD: 'credit_card',
    CHECK: 'check',
    ONLINE: 'online'
};

export const ABSENCE_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
};

export const TEACHER_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    ON_LEAVE: 'on_leave',
    TERMINATED: 'terminated'
};

export const CLASS_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive'
};

export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 1000
};
