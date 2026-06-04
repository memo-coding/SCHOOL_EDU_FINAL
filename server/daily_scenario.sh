#!/bin/bash
# ============================================================
#  School Manager - سيناريو اختبار المحاكاة اليومية الكامل
#  Comprehensive Daily Simulation Test Scenario
#  يحاكي يوم عمل حقيقي في المدرسة بجميع الأدوار والمهام
# ============================================================
# تشغيل: تأكد من أن السيرفر يعمل على port 5001 ثم نفذ:
#   chmod +x daily_scenario.sh && ./daily_scenario.sh
# ============================================================

BASE="http://localhost:5001/api"
PASS=0; FAIL=0; TOTAL=0
SCENE=0

check() {
    TOTAL=$((TOTAL + 1))
    if [ "$1" = "200" ] || [ "$1" = "201" ]; then
        echo "  ✅ PASS ($1) $2"
        PASS=$((PASS + 1))
    else
        echo "  ❌ FAIL ($1) $2"
        FAIL=$((FAIL + 1))
    fi
}

section() {
    SCENE=$((SCENE + 1))
    echo ""
    echo "╔══════════════════════════════════════════════════════════╗"
    echo "║  [$SCENE] $1"
    echo "╚══════════════════════════════════════════════════════════╝"
    echo "  🕐 $2"
    echo ""
}

echo ""
echo "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓"
echo "  SCHOOL MANAGER - محاكاة يوم دراسي كامل"
echo "  Comprehensive Daily School Simulation"
echo "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓"

# ============================================================
# LOGIN ALL ROLES
# ============================================================
section "تسجيل الدخول" "6:00 صباحاً - تسجيل دخول جميع المستخدمين"

OWNER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"owner@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

SA_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"superadmin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"admin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

TEACHER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"john.doe@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

STUDENT_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"alice@student.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

echo "  🔑 System Owner: ${OWNER_TOKEN:0:20}..."
echo "  🔑 Super Admin:  ${SA_TOKEN:0:20}..."
echo "  🔑 Admin:        ${ADMIN_TOKEN:0:20}..."
echo "  🔑 Teacher:      ${TEACHER_TOKEN:0:20}..."
echo "  🔑 Student:      ${STUDENT_TOKEN:0:20}..."

if [ -z "$OWNER_TOKEN" ]; then
    echo "  ❌ فشل الاتصال بالسيرفر"
    exit 1
fi

# ============================================================
# PHASE 1: SYSTEM OWNER / SUPER ADMIN
# ============================================================
section "مالك المنصة (System Owner)" "6:30 صباحاً - فحص النظام والإعدادات"

echo "  1.1 فحص صحة النظام:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/health")" "GET /health"

echo "  1.2 بيانات الملف الشخصي (system_owner):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /auth/me (owner)"

echo "  1.3 عرض جميع المستخدمين (المنصة كاملة):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/users?limit=50" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /users (owner)"

echo "  1.4 عرض المؤسسات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/organizations" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /organizations"

echo "  1.5 عرض إحصائيات عالمية:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/organizations/global-stats" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /organizations/global-stats"

echo "  1.6 عرض الإعدادات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/settings" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /dashboard/settings"

echo "  1.7 إنشاء مستخدم مشرف جديد:"
RES=$(curl -s -X POST "$BASE/auth/register" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -d '{"username":"supervisor1","email":"supervisor1@school.com","password":"Pass@123","role":"admin","personal_info":{"first_name":"أحمد","last_name":"المشرف"}}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /auth/register - إنشاء مشرف"

echo "  1.8 عرض سجل النشاطات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/activities" -H "Authorization: Bearer $OWNER_TOKEN")" "GET /dashboard/activities"

# ============================================================
# PHASE 2: ADMIN - بيانات اليوم
# ============================================================
section "المدير - بداية الدوام" "8:00 صباحاً - إدارة الفصول والمواد"

echo "  2.1 لوحة التحكم - الإحصائيات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/stats" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /dashboard/stats"

echo "  2.2 عرض الفصول الدراسية:"
CLASSES=$(curl -s "$BASE/classes" -H "Authorization: Bearer $ADMIN_TOKEN")
CLASS_ID=$(echo "$CLASSES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الفصل الأول: $CLASS_ID"
check "$(echo "$CLASSES" | grep -co '"success":true')" "GET /classes"

echo "  2.3 عرض المواد:"
SUBJECTS=$(curl -s "$BASE/subjects" -H "Authorization: Bearer $ADMIN_TOKEN")
SUBJECT_ID=$(echo "$SUBJECTS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المادة الأولى: $SUBJECT_ID"
check "$(echo "$SUBJECTS" | grep -co '"success":true')" "GET /subjects"

echo "  2.4 عرض المعلمين:"
TEACHERS=$(curl -s "$BASE/teachers" -H "Authorization: Bearer $ADMIN_TOKEN")
TEACHER_ID=$(echo "$TEACHERS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
TEACHER_USER_ID=$(echo "$TEACHERS" | grep -o '"user_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المعلم الأول: $TEACHER_ID"
check "$(echo "$TEACHERS" | grep -co '"success":true')" "GET /teachers"

echo "  2.5 عرض الطلاب:"
STUDENTS=$(curl -s "$BASE/students?limit=10" -H "Authorization: Bearer $ADMIN_TOKEN")
STUDENT_ID=$(echo "$STUDENTS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الطالب الأول: $STUDENT_ID"
check "$(echo "$STUDENTS" | grep -co '"success":true')" "GET /students"

echo "  2.6 إنشاء فصل جديد:"
RES=$(curl -s -X POST "$BASE/classes" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"class_name":"الصف العاشر - أ","grade":10,"section":"A","academic_year":"2025-2026","capacity":30,"monthly_tuition_fee":500}')
NEW_CLASS_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الفصل الجديد: $NEW_CLASS_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /classes"

echo "  2.7 إنشاء مادة جديدة:"
RES=$(curl -s -X POST "$BASE/subjects" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"subject_name":"الذكاء الاصطناعي","subject_name_ar":"الذكاء الاصطناعي","subject_code":"AI101","category":"core","credits":3}')
NEW_SUBJECT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المادة الجديدة: $NEW_SUBJECT_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /subjects"

echo "  2.8 إنشاء قسم جديد:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/departments" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"name":"قسم العلوم"}')" "POST /departments"

echo "  2.9 إنشاء مسمى وظيفي:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/job-titles" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"name":"معلم خبير"}')" "POST /job-titles"

echo "  2.10 ربط مادة بفصل:"
if [ -n "$CLASS_ID" ] && [ -n "$SUBJECT_ID" ] && [ -n "$TEACHER_ID" ]; then
    RES=$(curl -s -X POST "$BASE/class-subjects" -H "Content-Type: application/json" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -d "{\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"academic_year\":\"2025-2026\",\"teachers\":[{\"teacher_id\":\"$TEACHER_ID\",\"is_primary\":true}]}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /class-subjects"
fi

echo "  2.11 إنشاء جدول حصص:"
if [ -n "$CLASS_ID" ] && [ -n "$SUBJECT_ID" ] && [ -n "$TEACHER_ID" ]; then
    RES=$(curl -s -X POST "$BASE/schedules" -H "Content-Type: application/json" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -d "{\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"teacher_id\":\"$TEACHER_ID\",\"day\":\"Sunday\",\"start_time\":\"08:00\",\"end_time\":\"09:00\",\"room\":\"101\",\"academic_year\":\"2025-2026\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /schedules"
fi

# ============================================================
# PHASE 3: SUPER ADMIN - إدارة الموظفين
# ============================================================
section "المشرف العام - إدارة الموظفين" "9:00 صباحاً - تسجيل حضور وانصراف"

echo "  3.1 تسجيل حضور موظف:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/staff/attendance/record" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $SA_TOKEN" \
  -d "{\"staff_id\":\"$TEACHER_ID\",\"date\":\"2026-05-31\",\"check_in\":\"08:00\",\"status\":\"present\"}")" "POST /staff/attendance/record"

echo "  3.2 سجل الحضور:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/attendance/logs" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /staff/attendance/logs"

echo "  3.3 إنشاء موظف جديد:"
RES=$(curl -s -X POST "$BASE/staff" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SA_TOKEN" \
  -d "{\"user_id\":\"$TEACHER_USER_ID\",\"job_title\":\"معلم\",\"department\":\"قسم العلوم\",\"basic_salary\":5000,\"employment_date\":\"2024-09-01\",\"contract_type\":\"full_time\"}")
STAFF_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الموظف: $STAFF_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /staff"

echo "  3.4 عرض الموظفين:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff" -H "Authorization: Bearer $SA_TOKEN")" "GET /staff"

echo "  3.5 إضافة مكافأة لموظف:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/staff/adjustments" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $SA_TOKEN" \
  -d "{\"staff_id\":\"$STAFF_ID\",\"type\":\"bonus\",\"amount\":500,\"reason\":\"أداء متميز\",\"date\":\"2026-05-31\"}")" "POST /staff/adjustments"

echo "  3.6 إنشاء راتب:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/staff/payroll/generate" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $SA_TOKEN" \
  -d "{\"staff_id\":\"$STAFF_ID\",\"month\":5,\"year\":2026}")" "POST /staff/payroll/generate"

echo "  3.7 عرض ملخص الرواتب غير المدفوعة:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/unpaid-summary" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /staff/payroll/unpaid-summary"

echo "  3.8 عرض سجل الرواتب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/history" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /staff/payroll/history"

echo "  3.9 إحصائيات الموظفين:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/stats" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /staff/stats"

# ============================================================
# PHASE 4: ADMIN - الشؤون المالية
# ============================================================
section "المدير - الشؤون المالية" "9:30 صباحاً - فتح الصندوق والمصروفات"

echo "  4.1 فتح وردية صندوق:"
RES=$(curl -s -X POST "$BASE/finance/shifts/start" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"initial_cash":1000}')
SHIFT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الوردية: $SHIFT_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /finance/shifts/start"

echo "  4.2 الوضع الحالي للصندوق:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/finance/shifts/current" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /finance/shifts/current"

echo "  4.3 تسجيل مصروف:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/expenses" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"category":"supplies","amount":150,"description":"قرطاسية"}')" "POST /finance/expenses"

echo "  4.4 تسجيل بيع:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/sales" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"product_id\":\"$PRODUCT_ID\",\"quantity\":2,\"payment_method\":\"cash\"}")" "POST /finance/sales"

echo "  4.5 إنشاء منتج في المتجر:"
RES=$(curl -s -X POST "$BASE/products" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"name":"قلم حبر","name_ar":"قلم حبر","price":15,"stock":200,"category":"supplies","is_active":true}')
PRODUCT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المنتج: $PRODUCT_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /products"

echo "  4.6 عرض المنتجات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/products" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /products"

# ============================================================
# PHASE 5: TEACHER - الحصص الصباحية
# ============================================================
section "المعلم - الحصص الصباحية" "10:00 صباحاً - تدريس وإدارة الفصل"

echo "  5.1 عرض الملف الشخصي:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /auth/me (معلم)"

echo "  5.2 عرض الجدول:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /schedules"

echo "  5.3 جدولي الشخصي:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules/my-schedule" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /schedules/my-schedule"

echo "  5.4 تسجيل حضور طالب:"
if [ -n "$STUDENT_ID" ] && [ -n "$CLASS_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/attendance" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $TEACHER_TOKEN" \
      -d "{\"student_id\":\"$STUDENT_ID\",\"class_id\":\"$CLASS_ID\",\"date\":\"2026-05-31\",\"status\":\"present\"}")" "POST /attendance"
fi

echo "  5.5 تسجيل غياب:"
if [ -n "$STUDENT_ID" ]; then
    RES=$(curl -s -X POST "$BASE/absences" -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TEACHER_TOKEN" \
      -d "{\"student_id\":\"$STUDENT_ID\",\"date\":\"2026-05-31\",\"session\":\"morning\",\"period\":\"full_day\",\"reason\":\"sickness\",\"reason_details\":\"مرض\",\"status\":\"pending\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /absences"
fi

echo "  5.6 عرض الطلاب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/students?limit=10" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /students"

echo "  5.7 إنشاء دورة تعليمية:"
RES=$(curl -s -X POST "$BASE/courses" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"مقدمة في البرمجة\",\"description\":\"أساسيات البرمجة للمبتدئين\",\"class_id\":\"$CLASS_ID\",\"class_subject_id\":\"$SUBJECT_ID\",\"is_free\":true}")
COURSE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الدورة: $COURSE_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /courses"

echo "  5.8 إنشاء امتحان:"
RES=$(curl -s -X POST "$BASE/exams" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"اختبار منتصف الفصل\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"questions\":[{\"question\":\"ما عاصمة مصر؟\",\"options\":[\"القاهرة\",\"الإسكندرية\",\"الجيزة\",\"أسوان\"],\"correctAnswer\":0,\"points\":5},{\"question\":\"كم عدد أيام الأسبوع؟\",\"options\":[\"5\",\"6\",\"7\",\"8\"],\"correctAnswer\":2,\"points\":5}],\"duration\":60,\"passingScore\":50,\"type\":\"exam\"}")
EXAM_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الامتحان: $EXAM_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /exams"

echo "  5.9 إنشاء واجب منزلي:"
RES=$(curl -s -X POST "$BASE/homework" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"تمارين الجبر\",\"description\":\"حل التمارين 1-10\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"due_date\":\"2026-06-07\",\"max_points\":100}")
HOMEWORK_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الواجب: $HOMEWORK_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /homework"

echo "  5.10 رفع مادة تعليمية:"
RES=$(curl -s -X POST "$BASE/materials" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"ملخص الفصل الأول\",\"type\":\"link\",\"url\":\"https://example.com/notes.pdf\",\"description\":\"ملخص شامل للفصل الأول\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\"}")
MATERIAL_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المادة: $MATERIAL_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /materials"

echo "  5.11 إضافة محتوى للدورة:"
if [ -n "$COURSE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/courses/$COURSE_ID/materials" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $TEACHER_TOKEN" \
      -d '{"title":"فيديو شرح","type":"video","url":"https://youtube.com/watch?v=xxx"}')" "POST /courses/:id/materials"
fi

echo "  5.12 عرض المواد:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/materials" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /materials"

# ============================================================
# PHASE 6: STUDENT - المتابعة اليومية
# ============================================================
section "الطالب - المتابعة اليومية" "11:00 صباحاً - حضور ومذاكرة"

echo "  6.1 عرض الملف الشخصي:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /auth/me (طالب)"

echo "  6.2 عرض الجدول:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /schedules"

echo "  6.3 عرض الدورات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /courses"

echo "  6.4 عرض الامتحانات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/exams" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /exams"

echo "  6.5 عرض الواجبات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/homework" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /homework"

echo "  6.6 عرض المواد التعليمية:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/materials" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /materials"

echo "  6.7 عرض رسومي الدراسية:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/fees/my-fees" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /fees/my-fees"

echo "  6.8 عرض سجل الغياب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences?limit=10" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /absences"

echo "  6.9 حل امتحان:"
if [ -n "$EXAM_ID" ]; then
    RES=$(curl -s -X POST "$BASE/exams/$EXAM_ID/submit" -H "Content-Type: application/json" \
      -H "Authorization: Bearer $STUDENT_TOKEN" \
      -d '{"answers":[0,2],"score":10,"totalPoints":10}')
    check "$(echo "$RES" | grep -co '"success":true')" "POST /exams/:id/submit"
fi

echo "  6.10 عرض نتائج الامتحانات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/exams/results/me" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /exams/results/me"

echo "  6.11 تسليم واجب:"
if [ -n "$HOMEWORK_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/homework/$HOMEWORK_ID/submit" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $STUDENT_TOKEN" \
      -d '{"comment":"تم الحل"}')" "POST /homework/:id/submit"
fi

echo "  6.12 عرض مكتبتي:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/products/my-library" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /products/my-library"

echo "  6.13 عرض شهاداتي:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/certificates/me" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /certificates/me"

# ============================================================
# PHASE 7: ADMIN - المعاملات المالية للطلاب
# ============================================================
section "المدير - المعاملات المالية" "12:00 ظهراً - رسوم ومصروفات"

echo "  7.1 إنشاء رسوم دراسية:"
RES=$(curl -s -X POST "$BASE/fees" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"fee_type\":\"tuition\",\"amount\":2000,\"due_date\":\"2026-06-15\",\"academic_year\":\"2025-2026\",\"term\":\"third\"}")
FEE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الرسوم: $FEE_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /fees"

echo "  7.2 تسجيل دفع رسوم:"
if [ -n "$FEE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/fees/payment" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
      -d "{\"fee_id\":\"$FEE_ID\",\"amount\":2000,\"payment_method\":\"cash\"}")" "POST /fees/payment"
fi

echo "  7.3 عرض رسوم طالب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/fees/student/$STUDENT_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /fees/student/:id"

echo "  7.4 تقرير رسوم الفصل:"
if [ -n "$CLASS_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/fees/class/$CLASS_ID/report" \
      -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /fees/class/:id/report"
fi

echo "  7.5 إنشاء مصروف طالب:"
RES=$(curl -s -X POST "$BASE/student-expenses" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"expense_type\":\"books\",\"amount\":350,\"description\":\"شراء كتب\"}")
ST_EXP_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    المصروف: $ST_EXP_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /student-expenses"

echo "  7.6 عرض مصروفات الطلاب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /student-expenses"

echo "  7.7 ملخص مصروفات طالب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses/summary/$STUDENT_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /student-expenses/summary/:id"

echo "  7.8 تحديث مصروف (دفع):"
if [ -n "$ST_EXP_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/student-expenses/$ST_EXP_ID" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
      -d '{"status":"paid","paid_amount":350}')" "PUT /student-expenses/:id"
fi

echo "  7.9 طلب سحب طالب:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/students/$STUDENT_ID/request-deletion" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"reason":"انتقال لمدرسة أخرى"}')" "POST /students/:id/request-deletion"

echo "  7.10 تفاصيل الطالب:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/students/$STUDENT_ID/details" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /students/:id/details"

# ============================================================
# PHASE 8: TEACHER - متابعة وتصحيح
# ============================================================
section "المعلم - التصحيح والمتابعة" "1:00 ظهراً - تصحيح ومتابعة"

echo "  8.1 نتائج الامتحان:"
if [ -n "$EXAM_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/exams/$EXAM_ID/results" \
      -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /exams/:id/results"
fi

echo "  8.2 تفاصيل الواجب:"
if [ -n "$HOMEWORK_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/homework/$HOMEWORK_ID" \
      -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /homework/:id"
fi

echo "  8.3 تفاصيل الدورة:"
if [ -n "$COURSE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses/$COURSE_ID" \
      -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /courses/:id"
fi

echo "  8.4 إنشاء جلسة مباشرة:"
RES=$(curl -s -X POST "$BASE/live" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"مراجعة نهائية\",\"description\":\"مراجعة للاختبار\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"scheduled_start\":\"2026-05-31T14:00:00Z\"}")
LIVE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    الجلسة: $LIVE_ID"
check "$(echo "$RES" | grep -co '"success":true')" "POST /live"

echo "  8.5 بدء الجلسة المباشرة:"
if [ -n "$LIVE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE/live/$LIVE_ID/start" \
      -H "Authorization: Bearer $TEACHER_TOKEN")" "PATCH /live/:id/start"
fi

echo "  8.6 إضافة ملاحظات للجلسة:"
if [ -n "$LIVE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE/live/$LIVE_ID/notes" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $TEACHER_TOKEN" \
      -d '{"teacher_notes":"حضور جيد"}')" "PATCH /live/:id/notes"
fi

echo "  8.7 إنهاء الجلسة:"
if [ -n "$LIVE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE/live/$LIVE_ID/end" \
      -H "Authorization: Bearer $TEACHER_TOKEN")" "PATCH /live/:id/end"
fi

echo "  8.8 إنشاء شهادة يدوية:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/certificates/manual" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"title\":\"شهادة إتمام دورة البرمجة\"}")" "POST /certificates/manual"

# ============================================================
# PHASE 9: STUDENT - تفاعل إضافي
# ============================================================
section "الطالب - تفاعل إضافي" "2:00 ظهراً - جلسات مباشرة ومتجر"

echo "  9.1 عرض الجلسات المباشرة:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/live" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /live"

echo "  9.2 الانضمام لجلسة:"
if [ -n "$LIVE_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/live/$LIVE_ID/join" \
      -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /live/:id/join"
fi

echo "  9.3 شراء منتج:"
if [ -n "$PRODUCT_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/products/checkout" \
      -H "Content-Type: application/json" -H "Authorization: Bearer $STUDENT_TOKEN" \
      -d "{\"product_id\":\"$PRODUCT_ID\",\"quantity\":2}")" "POST /products/checkout"
fi

echo "  9.4 عرض الإشعارات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/notifications" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /notifications"

echo "  9.5 عرض الملفات للتحميل:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/materials" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /materials"

# ============================================================
# PHASE 10: ADMIN - نهاية اليوم
# ============================================================
section "المدير - نهاية اليوم" "3:00 عصراً - تقارير وإغلاق"

echo "  10.1 إرسال إشعار عام:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/notifications/send" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"title":"إعلان هام","message":"غداً إجازة رسمية","type":"info"}')" "POST /notifications/send"

echo "  10.2 عرض الإشعارات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/notifications" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /notifications"

echo "  10.3 تقرير غياب طالب:"
if [ -n "$STUDENT_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences/student/$STUDENT_ID/report" \
      -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /absences/student/:id/report"
fi

echo "  10.4 المواد مع الطلاب المسجلين:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/subjects/with-students" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /subjects/with-students"

echo "  10.5 ربط المواد بالفصول:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/class-subjects" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /class-subjects"

echo "  10.6 إحصائيات الحضور:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/attendance-stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /dashboard/attendance-stats"

echo "  10.7 إغلاق وردية الصندوق:"
check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/shifts/end" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"actual_cash":850}')" "POST /finance/shifts/end"

echo "  10.8 تاريخ الورديات:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/finance/shifts/history" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /finance/shifts/history"

echo "  10.9 الشهادات المعلقة:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/certificates/pending" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /certificates/pending"

echo "  10.10 الشهادات المصدرة:"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/certificates/issued" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /certificates/issued"

echo "  10.11 عرض الإعدادات (admin):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/settings" \
  -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /dashboard/settings"

# ============================================================
# PHASE 11: SYSTEM OWNER - مراجعة نهاية اليوم
# ============================================================
section "مالك المنصة - مراجعة" "4:00 عصراً - مراجعة يومية"

echo "  11.1 إحصائيات عامة (owner):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/organizations/global-stats" \
  -H "Authorization: Bearer $OWNER_TOKEN")" "GET /organizations/global-stats (owner)"

echo "  11.2 الورديات المرصودة (super_admin):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/finance/shifts/flagged" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /finance/shifts/flagged"

echo "  11.3 المنظمة الخاصة بي (super_admin):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/organizations/my-organization" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /organizations/my-organization"

echo "  11.4 الورديات المفتوحة حالياً (super_admin):"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/finance/shifts/current" \
  -H "Authorization: Bearer $SA_TOKEN")" "GET /finance/shifts/current"

# ============================================================
# FINAL RESULTS
# ============================================================
echo ""
echo "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓"
echo "                النتائج النهائية / FINAL RESULTS"
echo "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓"
echo ""
echo "  📊 إجمالي الاختبارات: $TOTAL"
echo "  ✅ ناجح: $PASS"
echo "  ❌ فاشل: $FAIL"
echo "  📈 نسبة النجاح: $(( TOTAL > 0 ? PASS * 100 / TOTAL : 0 ))%"
echo ""
echo "  تمت المحاكاة في: $(date)"
echo "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓"
