"use client"

import { useEffect, useMemo, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { Check, X, User, AlertCircle, Calendar } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import {
    fetchStudents,
    handleStudentDeletionRequest,
    Student
} from "@/store/slices/studentSlice"
import { LoadingSpinner, ErrorState } from "@/components/shared"
import { ROLES } from "@/config/constants"
import { useRouter, useParams } from "next/navigation"

export default function DeletionRequestsPage() {
    const { t, language, dir } = useLanguage()
    const dispatch = useAppDispatch()
    const router = useRouter()
    const { slug } = useParams()

    const {
        list: students,
        loading,
        error
    } = useAppSelector((state) => state.students)
    const { user, initialized, token } = useAppSelector((state) => state.auth)

    // Redirect if not super_admin
    useEffect(() => {
        if (initialized && user && user.role !== ROLES.SUPER_ADMIN) {
            router.push(`/${slug}/dashboard`)
            toast.error(t("unauthorizedAccess") || "Unauthorized access")
        }
    }, [user, initialized, router, t])

    // Only fetch students with pending deletion requests
    useEffect(() => {
        if (initialized && token && user?.role === ROLES.SUPER_ADMIN) {
            dispatch(fetchStudents({
                deletion_status: 'pending',
                limit: 100 // Get all pending requests
            }))
        }
    }, [dispatch, initialized, token, user])

    const pendingRequests = useMemo(() =>
        students.filter(s => s.deletion_request?.status === 'pending'),
        [students])

    const handleAction = useCallback(async (id: string, action: 'approved' | 'rejected') => {
        try {
            await dispatch(handleStudentDeletionRequest({ id, action })).unwrap()
            toast.success(action === 'approved'
                ? (t("studentDeleted") || "Student deleted successfully")
                : (t("requestRejected") || "Request rejected")
            )
        } catch (error: any) {
            toast.error(error || "Action failed")
        }
    }, [dispatch, t])

    const columns: ColumnDef<Student>[] = useMemo(() => [
        {
            accessorKey: "student_code",
            header: t("studentCode"),
            cell: ({ row }) => <div className="font-bold text-primary">{row.original.student_code}</div>
        },
        {
            id: "full_name",
            header: t("fullName"),
            cell: ({ row }) => {
                const info = row.original.user_id?.personal_info
                return <div>{info ? `${info.first_name} ${info.last_name}` : 'N/A'}</div>
            }
        },
        {
            id: "reason",
            header: language === 'ar' ? 'سبب الحذف' : 'Deletion Reason',
            cell: ({ row }) => (
                <div className="max-w-[300px] text-sm italic text-muted-foreground whitespace-pre-wrap">
                    "{row.original.deletion_request?.reason || 'No reason provided'}"
                </div>
            )
        },
        {
            id: "requested_by",
            header: language === 'ar' ? 'بواسطة' : 'Requested By',
            cell: ({ row }) => {
                const requester = row.original.deletion_request?.requested_by
                return (
                    <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span>{typeof requester === 'string' ? requester : requester?.username || 'Admin'}</span>
                    </div>
                )
            }
        },
        {
            id: "requested_at",
            header: language === 'ar' ? 'التاريخ' : 'Date',
            cell: ({ row }) => {
                const date = row.original.deletion_request?.requested_at
                if (!date) return 'N/A'
                return (
                    <div className="flex items-center gap-2 text-xs truncate">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        {new Date(date).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                    </div>
                )
            }
        },
        {
            id: "actions",
            header: t("actions"),
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700 h-8 gap-1"
                        onClick={() => handleAction(row.original._id, 'approved')}
                    >
                        <Check className="w-3.5 h-3.5" />
                        {language === 'ar' ? 'موافقة' : 'Approve'}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 h-8 gap-1"
                        onClick={() => handleAction(row.original._id, 'rejected')}
                    >
                        <X className="w-3.5 h-3.5" />
                        {language === 'ar' ? 'رفض' : 'Reject'}
                    </Button>
                </div>
            )
        }
    ], [t, language, handleAction])

    if (error) {
        return (
            <div className="p-6">
                <ErrorState
                    title="Failed to load deletion requests"
                    message={error}
                    onRetry={() => dispatch(fetchStudents({ deletion_status: 'pending' }))}
                />
            </div>
        )
    }

    return (
        <div className="p-6 space-y-6" dir={dir}>
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">
                    {language === 'ar' ? 'طلبات حذف الطلاب' : 'Student Deletion Requests'}
                </h1>
                <p className="text-muted-foreground">
                    {language === 'ar'
                        ? 'مراجعة وإدارة طلبات حذف الطلاب المقدمة من قبل المسؤولين.'
                        : 'Review and manage student deletion requests submitted by administrators.'}
                </p>
            </div>

            <Card className="border-orange-100 bg-orange-50/10">
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
                        <AlertCircle className="w-5 h-5" />
                        {language === 'ar' ? 'طلبات قيد الانتظار' : 'Pending Requests'}
                        <span className="ml-auto bg-orange-100 text-orange-800 text-xs px-2.5 py-0.5 rounded-full border border-orange-200">
                            {pendingRequests.length}
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={pendingRequests}
                        loading={loading}
                    />
                </CardContent>
            </Card>
        </div>
    )
}
