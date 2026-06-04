module.exports = {
  ROLES: {
    SYSTEM_OWNER: 'system_owner',
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    TEACHER: 'teacher',
    STUDENT: 'student'
  },

  ACADEMIC_STATUS: {
    ACTIVE: 'active',
    TRANSFERRED: 'transferred',
    GRADUATED: 'graduated',
    SUSPENDED: 'suspended'
  },

  FEE_STATUS: {
    PAID: 'paid',
    PENDING: 'pending',
    OVERDUE: 'overdue',
    PARTIAL: 'partial',
    CANCELLED: 'cancelled'
  },

  FEE_TYPES: {
    TUITION: 'tuition',
    TRANSPORTATION: 'transportation',
    BOOKS: 'books',
    UNIFORM: 'uniform',
    ACTIVITIES: 'activities',
    OTHER: 'other'
  },

  PAYMENT_METHODS: {
    CASH: 'cash',
    BANK_TRANSFER: 'bank_transfer',
    CREDIT_CARD: 'credit_card',
    CHECK: 'check',
    ONLINE: 'online'
  },

  ABSENCE_STATUS: {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  },

  ABSENCE_REASONS: {
    SICKNESS: 'sickness',
    FAMILY: 'family',
    VACATION: 'vacation',
    OTHER: 'other'
  },

  TEACHER_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    ON_LEAVE: 'on_leave',
    TERMINATED: 'terminated'
  },

  CLASS_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive'
  },

  STAFF_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    ON_LEAVE: 'on_leave',
    RESIGNED: 'resigned',
    TERMINATED: 'terminated'
  },

  ADJUSTMENT_TYPES: {
    BONUS: 'bonus',
    PENALTY: 'penalty'
  },

  SUBSCRIPTION_PLANS: {
    FREE: {
      id: 'free',
      maxStudents: 50,
      maxClasses: 3,
      maxProducts: 5,
      price: 0
    },
    BASIC: {
      id: 'basic',
      maxStudents: 300,
      maxClasses: 15,
      maxProducts: 30,
      price: 29
    },
    PREMIUM: {
      id: 'premium',
      maxStudents: 1000,
      maxClasses: 50,
      maxProducts: 150,
      price: 79
    },
    UNLIMITED: {
      id: 'unlimited',
      maxStudents: Infinity,
      maxClasses: Infinity,
      maxProducts: Infinity,
      price: 199
    }
  },

  PAYMENT_SCHEDULE: {
    MONTHLY: 'monthly',
    PER_SESSION: 'per_session'
  },

  SUBJECT_CATEGORIES: {
    CORE: 'core',
    ELECTIVE: 'elective',
    EXTRACURRICULAR: 'extracurricular'
  },

  TERMS: {
    FIRST: 'first',
    SECOND: 'second',
    THIRD: 'third'
  },

  SESSIONS: {
    MORNING: 'morning',
    AFTERNOON: 'afternoon'
  },

  PERIODS: {
    FULL_DAY: 'full_day',
    FIRST: 'first_period',
    SECOND: 'second_period',
    THIRD: 'third_period',
    FOURTH: 'fourth_period',
    FIFTH: 'fifth_period'
  },

  DAYS: {
    MONDAY: 'Monday',
    TUESDAY: 'Tuesday',
    WEDNESDAY: 'Wednesday',
    THURSDAY: 'Thursday',
    FRIDAY: 'Friday',
    SATURDAY: 'Saturday',
    SUNDAY: 'Sunday'
  },

  JWT_EXPIRE: '7d',

  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 1000
  }
};
