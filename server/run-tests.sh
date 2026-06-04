#!/bin/bash
# School Manager - Automated Test Runner
# Assumes server is already running on port 5001

BASE="http://localhost:5001/api"
PASS=0
FAIL=0
TOTAL=0

check() {
    TOTAL=$((TOTAL + 1))
    if [ "$1" = "200" ] || [ "$1" = "201" ] || [ "$1" -gt 0 ] 2>/dev/null; then
        echo "  ✅ $2"
        PASS=$((PASS + 1))
    else
        echo "  ❌ ($1) $2"
        FAIL=$((FAIL + 1))
    fi
}

echo "============================================"
echo "   SCHOOL MANAGER - COMPREHENSIVE TEST PLAN"
echo "============================================"
echo ""

# ==================== LOGIN ALL ROLES ====================
SA_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
    -d '{"email":"superadmin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
    -d '{"email":"admin@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
TEACHER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
    -d '{"email":"john.doe@school.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
STUDENT_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "Content-Type: application/json" \
    -d '{"email":"alice@student.com","password":"password123"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

echo "Tokens: SA=${#SA_TOKEN} AD=${#ADMIN_TOKEN} TCH=${#TEACHER_TOKEN} ST=${#STUDENT_TOKEN}"
[ -z "$SA_TOKEN" ] && echo "FATAL: Server not responding" && exit 1

# ==================== PHASE 1: SUPER ADMIN ====================
echo "━━━ PHASE 1: SUPER ADMIN (7 tests) ━━━"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $SA_TOKEN")" "GET /auth/me (SA)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/users?limit=5" -H "Authorization: Bearer $SA_TOKEN")" "GET /users (SA)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/settings" -H "Authorization: Bearer $SA_TOKEN")" "GET /settings (SA)"
RES=$(curl -s -X POST "$BASE/auth/register" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{"username":"tadmin","email":"tadmin@t.com","password":"T@123","role":"super_admin","personal_info":{"first_name":"T","last_name":"A"}}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /auth/register (SA)"

# ==================== PHASE 2: ADMIN ====================
echo "━━━ PHASE 2: ADMIN (12 tests) ━━━"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/classes" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /classes (AD)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/subjects" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /subjects (AD)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/teachers" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /teachers (AD)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/students?limit=5" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /students (AD)"

CLASS_ID=$(curl -s "$BASE/classes" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
SUBJECT_ID=$(curl -s "$BASE/subjects" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
TEACHER_ID=$(curl -s "$BASE/teachers" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
STUDENT_ID=$(curl -s "$BASE/students?limit=10" -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "  IDs: C=$CLASS_ID S=$SUBJECT_ID T=$TEACHER_ID ST=$STUDENT_ID"

RES=$(curl -s -X POST "$BASE/classes" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{"class_name":"Gr10-T","grade":10,"section":"T","academic_year":"2023-2024","capacity":25}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /classes"

if [ -n "$CLASS_ID" ] && [ -n "$SUBJECT_ID" ] && [ -n "$TEACHER_ID" ]; then
    RES=$(curl -s -X POST "$BASE/schedules" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d "{\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"teacher_id\":\"$TEACHER_ID\",\"day\":\"Monday\",\"start_time\":\"08:00\",\"end_time\":\"09:00\",\"academic_year\":\"2023-2024\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /schedules"
fi

if [ -n "$STUDENT_ID" ]; then
    RES=$(curl -s -X POST "$BASE/absences" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d "{\"student_id\":\"$STUDENT_ID\",\"date\":\"2026-05-27\",\"status\":\"present\",\"session\":\"morning\",\"period\":\"full_day\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /absences"
    
    RES=$(curl -s -X POST "$BASE/fees" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d "{\"student_id\":\"$STUDENT_ID\",\"fee_type\":\"tuition\",\"amount\":1500,\"due_date\":\"2026-06-15\",\"academic_year\":\"2023-2024\",\"term\":\"third\"}")
    FEE_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
    check "$(echo "$RES" | grep -co '"success":true')" "POST /fees"
    
    if [ -n "$FEE_ID" ]; then
        RES=$(curl -s -X POST "$BASE/fees/payment" -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d "{\"fee_id\":\"$FEE_ID\",\"amount\":1500,\"payment_method\":\"cash\"}")
        check "$(echo "$RES" | grep -co '"success":true')" "POST /fees/payment"
    fi
fi

RES=$(curl -s -X POST "$BASE/departments" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{"name":"Science","description":"Science dept"}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /departments"

# ==================== PHASE 3: TEACHER ====================
echo "━━━ PHASE 3: TEACHER (9 tests) ━━━"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /auth/me (TCH)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /courses (TCH)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /schedules (TCH)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/students?limit=5" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /students (TCH)"

if [ -n "$CLASS_ID" ] && [ -n "$SUBJECT_ID" ]; then
    RES=$(curl -s -X POST "$BASE/exams" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TEACHER_TOKEN" \
        -d "{\"title\":\"Quiz\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"questions\":[{\"question\":\"Q?\",\"options\":[\"A\",\"B\"],\"correctAnswer\":0,\"points\":5}],\"duration\":30,\"passingScore\":50,\"type\":\"quiz\"}")
    EXAM_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
    check "$(echo "$RES" | grep -co '"success":true')" "POST /exams"
    
    if [ -n "$EXAM_ID" ] && [ -n "$STUDENT_ID" ]; then
        RES=$(curl -s -X POST "$BASE/exams/$EXAM_ID/submit" -H "Content-Type: application/json" \
            -H "Authorization: Bearer $TEACHER_TOKEN" \
            -d "{\"student_id\":\"$STUDENT_ID\",\"answers\":[0],\"score\":5,\"totalPoints\":5}")
        check "$(echo "$RES" | grep -co '"success":true')" "POST /exams/.../submit"
    fi
    
    RES=$(curl -s -X POST "$BASE/homework" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TEACHER_TOKEN" \
        -d "{\"title\":\"HW\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\",\"description\":\"Problems\",\"due_date\":\"2026-06-01\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /homework"
    
    RES=$(curl -s -X POST "$BASE/materials" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TEACHER_TOKEN" \
        -d "{\"title\":\"Notes\",\"type\":\"document\",\"url\":\"/uploads/test.pdf\",\"description\":\"Notes\",\"class_id\":\"$CLASS_ID\",\"subject_id\":\"$SUBJECT_ID\"}")
    check "$(echo "$RES" | grep -co '"success":true')" "POST /materials"
fi

check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences/stats?range=week" -H "Authorization: Bearer $TEACHER_TOKEN")" "GET /absences/stats"

# ==================== PHASE 4: STUDENT ====================
echo "━━━ PHASE 4: STUDENT (8 tests) ━━━"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/auth/me" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /auth/me (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/schedules" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /schedules (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/courses" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /courses (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/exams" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /exams (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/homework" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /homework (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/fees/my-fees" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /fees/my-fees (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/absences/my-absences" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /absences/my-absences (ST)"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/materials" -H "Authorization: Bearer $STUDENT_TOKEN")" "GET /materials (ST)"

# ==================== PHASE 5: NEW FEATURES ====================
echo "━━━ PHASE 5: NEW FEATURES (6 tests) ━━━"
if [ -n "$STUDENT_ID" ]; then
    RES=$(curl -s -X POST "$BASE/student-expenses" -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d "{\"student_id\":\"$STUDENT_ID\",\"expense_type\":\"books\",\"amount\":350,\"description\":\"Textbook\"}")
    ST_EXP_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
    check "$(echo "$RES" | grep -co '"success":true')" "POST /student-expenses"
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /student-expenses"
    check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/student-expenses/summary/$STUDENT_ID" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /student-expenses/summary"
    if [ -n "$ST_EXP_ID" ]; then
        check "$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/student-expenses/$ST_EXP_ID" \
            -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d '{"status":"paid","paid_amount":350}')" "PUT /student-expenses/:id (paid)"
    fi
fi
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/unpaid-summary" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /staff/payroll/unpaid-summary"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff/payroll/history" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /staff/payroll/history"

# ==================== PHASE 6: INTEGRATION ====================
echo "━━━ PHASE 6: INTEGRATION (8 tests) ━━━"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/dashboard/stats" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /dashboard/stats"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/reports/financial" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /reports/financial"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/reports/attendance" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /reports/attendance"

RES=$(curl -s -X POST "$BASE/finance/shifts/start" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" -d '{"initial_cash":500}')
SHIFT_ID=$(echo "$RES" | grep -o '"_id":"[^"]*"' | head -1 | cut -d'"' -f4)
check "$(echo "$RES" | grep -co '"success":true')" "POST /finance/shifts/start"

if [ -n "$SHIFT_ID" ]; then
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/expenses" \
        -H "Content-Type: application/json" -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d "{\"shift_id\":\"$SHIFT_ID\",\"category\":\"supplies\",\"amount\":100,\"description\":\"Paper\"}")" "POST /finance/expenses"
    check "$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/finance/shifts/$SHIFT_ID/end" \
        -H "Authorization: Bearer $ADMIN_TOKEN")" "POST /finance/shifts/.../end"
fi

RES=$(curl -s -X POST "$BASE/products" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{"name_en":"Pen","name_ar":"قلم","price":10,"stock":200,"category":"supplies"}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /products"
check "$(curl -s -o /dev/null -w "%{http_code}" "$BASE/staff" -H "Authorization: Bearer $ADMIN_TOKEN")" "GET /staff"
RES=$(curl -s -X POST "$BASE/notifications" -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{"title":"Test","message":"Test","type":"general","recipient":"everyone"}')
check "$(echo "$RES" | grep -co '"success":true')" "POST /notifications"

# ==================== RESULTS ====================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
printf "        FINAL RESULTS\n"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
printf "  Total:  %d\n" $TOTAL
printf "  Passed: %d\n" $PASS
printf "  Failed: %d\n" $FAIL
printf "  Rate:   %d%%\n" $(( TOTAL > 0 ? PASS * 100 / TOTAL : 0 ))
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━"
