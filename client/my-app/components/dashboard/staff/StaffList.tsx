"use client"

import { useState, useEffect, useCallback } from "react"
import api from "@/lib/axios"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/context/LanguageContext"
import { Edit, Eye, Trash2, Plus, UserPlus } from "lucide-react"
import { LoadingSpinner } from "@/components/shared"
import { toast } from "sonner"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { StaffForm } from "./StaffForm"
import { StaffDetails } from "./StaffDetails"

interface StaffMember {
    _id: string
    staff_code: string
    job_title: string
    department: string
    basic_salary: number
    status: string
    user_id: {
        _id: string
        personal_info: {
            first_name: string
            last_name: string
        }
        email: string
        username: string
    }
}

export function StaffList() {
    const { t, language } = useLanguage()
    const [staff, setStaff] = useState<StaffMember[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [isDetailsOpen, setIsDetailsOpen] = useState(false)
    const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
    const [viewingStaffId, setViewingStaffId] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const fetchStaff = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get("/staff")
            if (res.data.success) {
                setStaff(res.data.data.staff)
            }
        } catch (error) {
            console.error("Failed to fetch staff", error)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchStaff()
    }, [fetchStaff])

    const handleAdd = () => {
        setEditingStaff(null)
        setIsFormOpen(true)
    }

    const handleEdit = (member: StaffMember) => {
        setEditingStaff(member)
        setIsFormOpen(true)
    }

    const handleView = (id: string) => {
        setViewingStaffId(id)
        setIsDetailsOpen(true)
    }

    const handleDelete = async () => {
        if (!deletingId) return

        try {
            // Assuming there's a delete endpoint, though not explicitly in previous controller check.
            // If not, we might need to add it or soft delete.
            // Let's assume standard REST: DELETE /staff/:id
            // If the controller doesn't support DELETE, we might need to add `deleteStaff` in controller.
            // Checking staffRoutes.js previously... it did NOT show a delete route!
            // Wait, looking at step 17 (staffRoutes.js):
            // router.get('/', getStaffList);
            // router.get('/:id', getStaffDetails);
            // router.post('/', createStaff);
            // router.put('/:id', updateStaff);
            // NO DELETE ROUTE.
            // I should probably Implement DELETE in controller and route first? 
            // Or maybe just "Archive" by updating status to 'terminated' or 'resigned'?
            // Let's implement actual DELETE or Soft Delete.
            // I will first try soft delete by setting status to 'terminated' if DELETE is not supported.
            // But usually a DELETE button implies deletion.
            // Let's check if I should add delete functionality to backend. 
            // The task list said "Ensure all CRUD operations". Delete is 'D'. It was checked.
            // But the file content showed no delete.
            // I must add DELETE to backend. I'll do that in a subsequent step. 
            // For now, I'll code the frontend to call DELETE /staff/:id hoping I'll implement it next.

            const res = await api.delete(`/staff/${deletingId}`) // Will fail if not implemented
            if (res.data.success) {
                toast.success(t("deletedSuccess") || "Staff deleted successfully")
                fetchStaff()
            }
        } catch (error: any) {
            // Fallback: Check if 404/405, maybe suggest archiving? 
            // Actually, the improved user request said "Ensure all CRUD". I missed the 'D' part in backend verification.
            // I will fix backend right after this.
            toast.error(error.response?.data?.message || "Failed to delete staff")
        } finally {
            setDeletingId(null)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-green-500/10 text-green-500 dark:text-green-400'
            case 'on_leave': return 'bg-orange-500/10 text-orange-500 dark:text-orange-400'
            case 'terminated': return 'bg-red-500/10 text-red-500 dark:text-red-400'
            case 'resigned': return 'bg-muted/10 text-muted-foreground'
            default: return 'bg-blue-500/10 text-blue-500 dark:text-blue-400'
        }
    }

    if (isLoading) return <div className="p-8 flex justify-center"><LoadingSpinner /></div>

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold tracking-tight">{t("staffList") || "Staff Management"}</h2>
                <Button onClick={handleAdd}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    {t("addStaff") || "Add Staff"}
                </Button>
            </div>

            <div className="rounded-md border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t("staff_code") || "Code"}</TableHead>
                            <TableHead>{t("fullName")}</TableHead>
                            <TableHead>{t("jobTitle")}</TableHead>
                            <TableHead>{t("department")}</TableHead>
                            <TableHead>{t("status")}</TableHead>
                            <TableHead className="text-right">{t("actions") || "Actions"}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {staff.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                    {t("noData")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            staff.map((member) => (
                                <TableRow key={member._id}>
                                    <TableCell className="font-medium">{member.staff_code}</TableCell>
                                    <TableCell>
                                        {member.user_id?.personal_info?.first_name} {member.user_id?.personal_info?.last_name}
                                    </TableCell>
                                    <TableCell>{member.job_title}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline">{member.department}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={getStatusColor(member.status)} variant="outline">
                                            {t(member.status) || member.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleView(member._id)}>
                                                <Eye className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(member)}>
                                                <Edit className="w-4 h-4 text-blue-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => setDeletingId(member._id)}>
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingStaff ? (t("editStaff") || "Edit Staff") : (t("addStaff") || "Add Staff")}
                        </DialogTitle>
                    </DialogHeader>
                    <StaffForm
                        initialData={editingStaff}
                        onSuccess={() => {
                            setIsFormOpen(false)
                            fetchStaff()
                        }}
                        onCancel={() => setIsFormOpen(false)}
                    />
                </DialogContent>
            </Dialog>

            <StaffDetails
                staffId={viewingStaffId}
                isOpen={isDetailsOpen}
                onClose={() => setIsDetailsOpen(false)}
            />

            <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("confirmDelete") || "Are you sure?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t("deleteStaffWarning") || "This action cannot be undone. This will permanently delete the staff record."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
                            {t("delete")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
