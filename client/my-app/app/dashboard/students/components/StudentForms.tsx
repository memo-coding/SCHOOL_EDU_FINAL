"use client"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

interface StudentFormsProps {
    isCreating: boolean
    setIsCreating: (val: boolean) => void
    editingStudent: any
    setEditingStudent: (val: any) => void
    formData: any
    setFormData: (val: any) => void
    createPassword?: string
    setCreatePassword?: (val: string) => void
    classes: any[]
    handleSaveCreate: () => void
    handleSaveUpdate: () => void
    loading: boolean
}

export function CreateStudentDialog({
    isCreating,
    setIsCreating,
    formData,
    setFormData,
    createPassword,
    setCreatePassword,
    classes,
    handleSaveCreate,
    loading
}: Partial<StudentFormsProps>) {
    return (
        <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating?.(false)}>
            <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl font-sans">
                <DialogHeader>
                    <DialogTitle>Create New Student</DialogTitle>
                    <DialogDescription>
                        Enter the details to create a new student account and profile.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_username">Username *</Label>
                            <Input
                                id="create_username"
                                value={formData?.username || ""}
                                onChange={(e) => setFormData?.({ ...formData, username: e.target.value })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="create_email">Email *</Label>
                            <Input
                                id="create_email"
                                type="email"
                                value={formData?.email || ""}
                                onChange={(e) => setFormData?.({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_password">Password *</Label>
                            <Input
                                id="create_password"
                                type="password"
                                value={createPassword || ""}
                                onChange={(e) => setCreatePassword?.(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="create_first_name">First Name *</Label>
                            <Input
                                id="create_first_name"
                                value={formData?.personal_info?.first_name || ""}
                                onChange={(e) => setFormData?.({
                                    ...formData,
                                    personal_info: { ...formData.personal_info, first_name: e.target.value }
                                })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_last_name">Last Name *</Label>
                            <Input
                                id="create_last_name"
                                value={formData?.personal_info?.last_name || ""}
                                onChange={(e) => setFormData?.({
                                    ...formData,
                                    personal_info: { ...formData.personal_info, last_name: e.target.value }
                                })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="create_class_id">Class *</Label>
                            <select
                                id="create_class_id"
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData?.class_id || ""}
                                onChange={(e) => setFormData?.({ ...formData, class_id: e.target.value })}
                            >
                                <option value="">Select a class...</option>
                                {classes?.map((cls) => (
                                    <option key={cls._id} value={cls._id}>
                                        {cls.class_name} - Grade {cls.grade} ({cls.section})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_academic_status">Academic Status</Label>
                            <select
                                id="create_academic_status"
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData?.academic_status || "active"}
                                onChange={(e) => setFormData?.({ ...formData, academic_status: e.target.value })}
                            >
                                <option value="active">Active</option>
                                <option value="graduated">Graduated</option>
                                <option value="suspended">Suspended</option>
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="create_fee_status">Fee Status</Label>
                            <select
                                id="create_fee_status"
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData?.fee_status || "pending"}
                                onChange={(e) => setFormData?.({ ...formData, fee_status: e.target.value })}
                            >
                                <option value="paid">Paid</option>
                                <option value="pending">Pending</option>
                                <option value="overdue">Overdue</option>
                            </select>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCreating?.(false)}>Cancel</Button>
                    <Button
                        onClick={() => {
                            if (!formData?.username || !formData?.email || !createPassword || !formData?.personal_info?.first_name || !formData?.personal_info?.last_name || !formData?.class_id) {
                                toast.error("Please fill in all required fields.");
                                return;
                            }
                            handleSaveCreate?.();
                        }}
                        disabled={loading}
                    >
                        {loading ? 'Creating...' : 'Create Student'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function UpdateStudentDialog({
    editingStudent,
    setEditingStudent,
    formData,
    setFormData,
    classes,
    handleSaveUpdate
}: Partial<StudentFormsProps>) {
    return (
        <Dialog open={!!editingStudent} onOpenChange={(open) => !open && setEditingStudent?.(null)}>
            <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl font-sans">
                <DialogHeader>
                    <DialogTitle>Update Student</DialogTitle>
                    <DialogDescription>
                        Make changes to the student profile here.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="class_id">Class</Label>
                        <select
                            id="class_id"
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={typeof formData?.class_id === 'object' ? formData.class_id._id : (formData?.class_id || "")}
                            onChange={(e) => setFormData?.({ ...formData, class_id: e.target.value })}
                        >
                            <option value="">Select a class</option>
                            {classes?.map((cls) => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.class_name} - Grade {cls.grade} ({cls.section})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="academic_status">Academic Status</Label>
                        <select
                            id="academic_status"
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={formData?.academic_status || ""}
                            onChange={(e) => setFormData?.({ ...formData, academic_status: e.target.value })}
                        >
                            <option value="active">Active</option>
                            <option value="transferred">Transferred</option>
                            <option value="graduated">Graduated</option>
                            <option value="suspended">Suspended</option>
                        </select>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="fee_status">Fee Status</Label>
                        <select
                            id="fee_status"
                            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={formData?.fee_status || ""}
                            onChange={(e) => setFormData?.({ ...formData, fee_status: e.target.value })}
                        >
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="overdue">Overdue</option>
                            <option value="partial">Partial</option>
                        </select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingStudent?.(null)}>Cancel</Button>
                    <Button
                        onClick={() => {
                            const classId = typeof formData?.class_id === 'object' ? formData.class_id._id : formData?.class_id;
                            if (!classId || !formData?.academic_status || !formData?.fee_status) {
                                toast.error("Please fill in all required fields.");
                                return;
                            }
                            handleSaveUpdate?.();
                        }}
                    >
                        Save changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
