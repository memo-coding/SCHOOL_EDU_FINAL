#!/bin/bash
# Comprehensive System Test Plan
# Simulates real daily school workflows for all roles
BASE="http://localhost:5001/api"
PASS=0
FAIL=0
TOTAL=0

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

echo "============================================"
echo "   SCHOOL MANAGER - COMPREHENSIVE TEST PLAN"
echo "============================================"
echo ""

# ============ PHASE 1: SUPER ADMIN ============
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 1: SUPER ADMIN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Login as Super Admin
SA_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"superadmin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "  Login: Token obtained: ${SA_TOKEN:0:20}..."

# 1.1 Get profile
echo "  1.1 Get profile:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $SA_TOKEN")
check "$STATUS" "GET /auth/me"

# 1.2 List all users
echo "  1.2 List users:"
USERS=$(curl -s "$BASE/users?limit=50" -H "Authorization: Bearer $SA_TOKEN")
STATUS=$(echo "$USERS" | grep -o '"success":true' | head -1)
TOTAL_USERS=$(echo "$USERS" | grep -o '"total_records":[0-9]*' | cut -d: -f2)
echo "    Found $TOTAL_USERS users"
[ -n "$STATUS" ] && check "200" "GET /users" || check "500" "GET /users"

# 1.3 List organizations
echo "  1.3 List orgs:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/organizations" -H "Authorization: Bearer $SA_TOKEN")
check "$STATUS" "GET /organizations"

# 1.4 Create a new user (Admin)
echo "  1.4 Create admin user:"
RES=$(curl -s -X POST "$BASE/auth/register" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SA_TOKEN" \
  -d '{"username":"testadmin","email":"testadmin@school.com","password":"Test@123","role":"super_admin","personal_info":{"first_name":"Test","last_name":"Admin"}}')
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /auth/register (admin)" || check "400" "POST /auth/register (admin)"

# 1.5 Check system settings
echo "  1.5 Get settings:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/settings" -H "Authorization: Bearer $SA_TOKEN")
check "$STATUS" "GET /settings"

# ============ PHASE 2: ADMIN ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 2: ADMIN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Login as Admin
ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"admin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "  Login: Token obtained: ${ADMIN_TOKEN:0:20}..."

# 2.1 Get existing data (classes, subjects, teachers)
echo "  2.1 List classes:"
CLASSES=$(curl -s "$BASE/classes" -H "Authorization: Bearer $ADMIN_TOKEN")
CLASS_ID=$(echo "$CLASSES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    First class ID: $CLASS_ID"
STATUS=$(echo "$CLASSES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "200" "GET /classes" || check "500" "GET /classes"

echo "  2.2 List subjects:"
SUBJECTS=$(curl -s "$BASE/subjects" -H "Authorization: Bearer $ADMIN_TOKEN")
SUBJECT_ID=$(echo "$SUBJECTS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    First subject ID: $SUBJECT_ID"
STATUS=$(echo "$SUBJECTS" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "200" "GET /subjects" || check "500" "GET /subjects"

echo "  2.3 List teachers:"
TEACHERS=$(curl -s "$BASE/teachers" -H "Authorization: Bearer $ADMIN_TOKEN")
TEACHER_ID=$(echo "$TEACHERS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
TEACHER_USER_ID=$(echo "$TEACHERS" | grep -o '"user_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    First teacher ID: $TEACHER_ID"
STATUS=$(echo "$TEACHERS" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "200" "GET /teachers" || check "500" "GET /teachers"

echo "  2.4 List students:"
STUDENTS=$(curl -s "$BASE/students?limit=10" -H "Authorization: Bearer $ADMIN_TOKEN")
STUDENT_ID=$(echo "$STUDENTS" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    First student ID: $STUDENT_ID"
STATUS=$(echo "$STUDENTS" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "200" "GET /students" || check "500" "GET /students"

# 2.5 Create a new class
echo "  2.5 Create class:"
RES=$(curl -s -X POST "$BASE/classes" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"class_name":"Grade 10-C","grade":10,"section":"C","academic_year":"2023-2024","capacity":25}')
NEW_CLASS_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    New class ID: $NEW_CLASS_ID"
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /classes" || check "400" "POST /classes"

# 2.6 Create a new subject
echo "  2.6 Create subject:"
RES=$(curl -s -X POST "$BASE/subjects" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"subject_name":"Computer Science","subject_code":"CS101"}')
NEW_SUBJECT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /subjects" || check "400" "POST /subjects"

# 2.7 Create schedule
echo "  2.7 Create schedule:"
RES=$(curl -s -X POST "$BASE/schedules" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"teacher_id\":\"$TEACHER_ID\",\"day\":\"Monday\",\"start_time\":\"08:00\",\"end_time\":\"09:00\",\"academic_year\":\"2023-2024\"}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /schedules" || check "400" "POST /schedules"

# 2.8 Record attendance for a student
echo "  2.8 Record attendance:"
RES=$(curl -s -X POST "$BASE/absences" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"date\":\"2026-05-27\",\"status\":\"present\",\"session\":\"morning\",\"period\":\"full_day\"}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /absences" || check "400" "POST /absences"

# 2.9 Create a fee
echo "  2.9 Create fee:"
RES=$(curl -s -X POST "$BASE/fees" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"fee_type\":\"tuition\",\"amount\":1500,\"due_date\":\"2026-06-15\",\"academic_year\":\"2023-2024\",\"term\":\"third\"}")
FEE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    Fee ID: $FEE_ID"
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /fees" || check "400" "POST /fees"

# 2.10 Record payment
echo "  2.10 Record payment:"
RES=$(curl -s -X POST "$BASE/fees/payment" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"fee_id\":\"$FEE_ID\",\"amount\":1500,\"payment_method\":\"cash\"}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /fees/payment" || check "400" "POST /fees/payment"

# 2.11 Manage departments
echo "  2.11 Create department:"
RES=$(curl -s -X POST "$BASE/departments" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"name":"Science Department","description":"Science teachers"}')
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /departments" || check "400" "POST /departments"

# ============ PHASE 3: TEACHER ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 3: TEACHER"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Login as Teacher
TEACHER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"john.doe@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "  Login: Token obtained: ${TEACHER_TOKEN:0:20}..."

# 3.1 View profile
echo "  3.1 Get profile:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $TEACHER_TOKEN")
check "$STATUS" "GET /auth/me"

# 3.2 View assigned courses
echo "  3.2 Get courses:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses" -H "Authorization: Bearer $TEACHER_TOKEN")
check "$STATUS" "GET /courses"

# 3.3 View schedule
echo "  3.3 Get schedule:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $TEACHER_TOKEN")
check "$STATUS" "GET /schedules"

# 3.4 Get students list
echo "  3.4 Get students:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/students?limit=5" -H "Authorization: Bearer $TEACHER_TOKEN")
check "$STATUS" "GET /students (teacher)"

# 3.5 Create an exam
echo "  3.5 Create exam:"
RES=$(curl -s -X POST "$BASE/exams" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"Midterm Exam - Math\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"questions\":[{\"question\":\"What is 2+2?\",\"options\":[\"3\",\"4\",\"5\",\"6\"],\"correctAnswer\":1,\"points\":5}],\"duration\":60,\"passingScore\":50,\"type\":\"quiz\"}")
EXAM_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    Exam ID: $EXAM_ID"
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /exams" || check "400" "POST /exams"

# 3.6 Grade exam
echo "  3.6 Submit exam result:"
RES=$(curl -s -X POST "$BASE/exams/$EXAM_ID/submit" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"answers\":[0],\"score\":5,\"totalPoints\":5}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /exams/.../submit" || check "400" "POST /exams/.../submit"

# 3.7 Create homework
echo "  3.7 Create homework:"
RES=$(curl -s -X POST "$BASE/homework" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"Algebra Homework\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"description\":\"Solve problems 1-10\",\"due_date\":\"2026-06-01\"}")
HOMEWORK_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    Homework ID: $HOMEWORK_ID"
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /homework" || check "400" "POST /homework"

# 3.8 Upload material
echo "  3.8 Upload material:"
RES=$(curl -s -X POST "$BASE/materials" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"title\":\"Chapter 5 Notes\",\"type\":\"document\",\"url\":\"/uploads/materials/ch5.pdf\",\"description\":\"Chapter 5 study notes\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\"}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /materials" || check "400" "POST /materials"

# 3.9 View attendance
echo "  3.9 Get attendance stats:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences/stats?range=week" -H "Authorization: Bearer $TEACHER_TOKEN")
check "$STATUS" "GET /absences/stats"

# 3.10 Send message via chat
echo "  3.10 Send chat message:"
RES=$(curl -s -X POST "$BASE/chat/send" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d "{\"recipient\":\"$STUDENT_ID\",\"message\":\"Please check the homework\"}")
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /chat/send" || check "400" "POST /chat/send"

# ============ PHASE 4: STUDENT ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 4: STUDENT"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Login as Student
STUDENT_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"alice@student.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "  Login: Token obtained: ${STUDENT_TOKEN:0:20}..."

# 4.1 View profile
echo "  4.1 Get profile with student data:"
RES=$(curl -s "$BASE/auth/me" -H "Authorization: Bearer $STUDENT_TOKEN")
STUDENT_PROFILE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    Student profile ID: $STUDENT_PROFILE_ID"
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "200" "GET /auth/me (student)" || check "500" "GET /auth/me (student)"

# 4.2 View schedule
echo "  4.2 Get schedule:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /schedules (student)"

# 4.3 View courses
echo "  4.3 Get courses:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /courses (student)"

# 4.4 View exams
echo "  4.4 Get exams:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/exams" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /exams (student)"

# 4.5 View homework
echo "  4.5 Get homework:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/homework" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /homework (student)"

# 4.6 View fees
echo "  4.6 Get my fees:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/fees/my-fees" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /fees/my-fees"

# 4.7 View attendance
echo "  4.7 Get my attendance:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences/my-absences" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /absences/my-absences"

# 4.8 View materials
echo "  4.8 Get materials:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/materials" -H "Authorization: Bearer $STUDENT_TOKEN")
check "$STATUS" "GET /materials (student)"

# ============ PHASE 5: NEW FEATURES ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 5: NEW FEATURES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 5.1 Student Expenses (Admin)
echo "  5.1 Create student expense:"
ST_EXPENSE=$(curl -s -X POST "$BASE/student-expenses" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"student_id\":\"$STUDENT_ID\",\"expense_type\":\"books\",\"amount\":350,\"description\":\"Math textbook\"}")
ST_EXPENSE_ID=$(echo "$ST_EXPENSE" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "    Expense ID: $ST_EXPENSE_ID"
STATUS=$(echo "$ST_EXPENSE" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /student-expenses" || check "400" "POST /student-expenses"

echo "  5.2 List student expenses:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /student-expenses"

echo "  5.3 Get expense summary:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses/summary/$STUDENT_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /student-expenses/summary/:id"

echo "  5.4 Update expense (mark as paid):"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/student-expenses/$ST_EXPENSE_ID" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"status\":\"paid\",\"paid_amount\":350}")
check "$STATUS" "PUT /student-expenses/:id"

# 5.5 Unpaid Salaries
echo "  5.5 Get unpaid salaries summary:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/unpaid-summary" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /staff/payroll/unpaid-summary"

echo "  5.6 List staff payroll:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/history" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /staff/payroll/history"

# ============ PHASE 6: INTEGRATION SCENARIOS ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  PHASE 6: INTEGRATION"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 6.1 Dashboard data
echo "  6.1 Dashboard stats (admin):"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/stats" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /dashboard/stats"

# 6.2 Reports
echo "  6.2 Finance report:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/reports/financial" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /reports/financial"

echo "  6.3 Attendance report:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/reports/attendance" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /reports/attendance"

# 6.4 Finance shift
echo "  6.4 Start finance shift:"
RES=$(curl -s -X POST "$BASE/finance/shifts/start" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"initial_cash":500}')
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /finance/shifts/start" || check "400" "POST /finance/shifts/start"

# 6.5 Record expense in shift
SHIFT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "  6.5 Record shift expense:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/expenses" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"shift_id\":\"$SHIFT_ID\",\"category\":\"supplies\",\"amount\":100,\"description\":\"Office supplies\"}")
check "$STATUS" "POST /finance/expenses"

# 6.6 End shift
echo "  6.6 End shift:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/shifts/$SHIFT_ID/end" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "POST /finance/shifts/.../end"

# 6.7 Product management
echo "  6.7 Create product:"
RES=$(curl -s -X POST "$BASE/products" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"name_en":"Notebook","name_ar":"كشكول","price":25,"stock":100,"category":"supplies"}')
PRODUCT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /products" || check "400" "POST /products"

echo "  6.8 List products:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/products" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /products"

# 6.9 Staff management
echo "  6.9 List staff:"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff" -H "Authorization: Bearer $ADMIN_TOKEN")
check "$STATUS" "GET /staff"

# 6.10 Notifications
echo "  6.10 Send notification:"
RES=$(curl -s -X POST "$BASE/notifications" -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"title":"Holiday Announcement","message":"School closed on Friday","type":"general","recipient":"everyone"}')
STATUS=$(echo "$RES" | grep -o '"success":true' | head -1)
[ -n "$STATUS" ] && check "201" "POST /notifications" || check "400" "POST /notifications"

# ============ RESULTS ============
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "        FINAL RESULTS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Total:  $TOTAL"
echo "  Passed: $PASS"
echo "  Failed: $FAIL"
echo "  Rate:   $((PASS * 100 / TOTAL))%"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Save results
echo "PASS=$PASS FAIL=$FAIL TOTAL=$TOTAL" > /tmp/test_results.txt
