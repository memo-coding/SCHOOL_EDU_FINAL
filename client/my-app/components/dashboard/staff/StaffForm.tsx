"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner } from "@/components/shared"
import { toast } from "sonner"


// Define schema
const formSchema = z.object({
    user_id: z.string().min(1, "User is required"),
    job_title: z.string().min(1, "Job title is required"),
    department: z.string().min(1, "Department is required"),
    basic_salary: z.coerce.number().min(0, "Basic salary must be positive"),
    allowances: z.coerce.number().min(0).default(0),
    employment_date: z.string().min(1, "Employment date is required"),
    contract_type: z.enum(["full_time", "part_time", "contractual"]),
    status: z.enum(["active", "inactive", "on_leave", "resigned", "terminated"]),
    bank_info: z.object({
        bank_name: z.string().optional(),
        account_number: z.string().optional(),
        branch: z.string().optional(),
    }).optional(),
})

interface StaffFormProps {
    initialData?: any
    onSuccess: () => void
    onCancel: () => void
}

export function StaffForm({ initialData, onSuccess, onCancel }: StaffFormProps) {
    const { t, language } = useLanguage()
    const [users, setUsers] = useState<any[]>([])
    const [isLoadingUsers, setIsLoadingUsers] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [departments, setDepartments] = useState<string[]>(["Academic", "Administration", "Finance", "HR", "IT Support", "Maintenance", "Security", "Transportation"])
    const [jobTitles, setJobTitles] = useState<string[]>([])
    const [isLoadingDepts, setIsLoadingDepts] = useState(false)
    const [isLoadingJobTitles, setIsLoadingJobTitles] = useState(false)

    // Initial values
    const defaultValues = {
        user_id: initialData?.user_id?._id || "",
        job_title: initialData?.job_title || "",
        department: initialData?.department || "",
        basic_salary: initialData?.basic_salary || 0,
        allowances: initialData?.allowances || 0,
        employment_date: initialData?.employment_date ? new Date(initialData.employment_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        contract_type: initialData?.contract_type || "full_time",
        status: initialData?.status || "active",
        bank_info: {
            bank_name: initialData?.bank_info?.bank_name || "",
            account_number: initialData?.bank_info?.account_number || "",
            branch: initialData?.bank_info?.branch || "",
        }
    }

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema) as any,
        defaultValues,
    })

    // Fetch users, departments AND job titles
    useEffect(() => {
        const fetchData = async () => {
            setIsLoadingUsers(true)
            setIsLoadingDepts(true)
            setIsLoadingJobTitles(true)
            try {
                const [usersRes, staffRes, deptRes, jobTitleRes] = await Promise.all([
                    api.get("/users?role=user,admin,teacher,super_admin"),
                    api.get("/staff"),
                    api.get("/departments"),
                    api.get("/job-titles")
                ])

                if (usersRes.data.success && staffRes.data.success) {
                    const existingStaffUserIds = new Set(staffRes.data.data.staff.map((s: any) => s.user_id?._id || s.user_id))
                    const filteredUsers = usersRes.data.data.filter((user: any) => !existingStaffUserIds.has(user._id))
                    setUsers(filteredUsers)
                }

                if (deptRes.data.success && deptRes.data.data && Array.isArray(deptRes.data.data)) {
                    const deptNames = deptRes.data.data.map((d: any) => d.name)
                    if (deptNames.length > 0) {
                        setDepartments(deptNames)
                    }
                }

                if (jobTitleRes.data.success && jobTitleRes.data.data && Array.isArray(jobTitleRes.data.data)) {
                    const titles = jobTitleRes.data.data.map((jt: any) => jt.name)
                    setJobTitles(titles)
                }
            } catch (error) {
                console.error("Failed to fetch form data", error)
            } finally {
                setIsLoadingUsers(false)
                setIsLoadingDepts(false)
                setIsLoadingJobTitles(false)
            }
        }
        fetchData()
    }, [initialData])

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true)
        try {
            if (initialData) {
                // Update
                const res = await api.put(`/staff/${initialData._id}`, values)
                if (res.data.success) {
                    toast.success(language === 'ar' ? "تم تحديث بيانات الموظف" : "Staff updated successfully")
                    onSuccess()
                }
            } else {
                // Create
                const res = await api.post("/staff", values)
                if (res.data.success) {
                    toast.success(language === 'ar' ? "تم إضافة الموظف بنجاح" : "Staff added successfully")
                    onSuccess()
                }
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || (language === 'ar' ? "حدث خطأ" : "An error occurred"))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

                {/* User Selection - Only show if creating new */}
                {!initialData && (
                    <FormField
                        control={form.control as any}
                        name="user_id"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("selectUser") || "Select User"}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger disabled={isLoadingUsers}>
                                            <SelectValue placeholder={isLoadingUsers ? "Loading..." : (t("selectUser") || "Select User")} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {users.map((user) => (
                                            <SelectItem key={user._id} value={user._id}>
                                                {user.username} ({user.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control as any}
                        name="job_title"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("jobTitle") || "Job Title"}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger disabled={isLoadingJobTitles}>
                                            <SelectValue placeholder={isLoadingJobTitles ? "Loading..." : (t("selectJobTitle") || "Select Job Title")} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {jobTitles.map((title) => (
                                            <SelectItem key={title} value={title}>
                                                {title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control as any}
                        name="department"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("department") || "Department"}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger disabled={isLoadingDepts}>
                                            <SelectValue placeholder={isLoadingDepts ? "Loading..." : (t("selectDepartment") || "Select Department")} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {departments.map((dept) => (
                                            <SelectItem key={dept} value={dept}>
                                                {dept}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control as any}
                        name="basic_salary"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("basicSalary") || "Basic Salary"}</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control as any}
                        name="allowances"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("allowances") || "Allowances"}</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control as any}
                        name="employment_date"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("employmentDate") || "Employment Date"}</FormLabel>
                                <FormControl>
                                    <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control as any}
                        name="contract_type"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("contractType") || "Contract Type"}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="full_time">{t("fullTime") || "Full Time"}</SelectItem>
                                        <SelectItem value="part_time">{t("partTime") || "Part Time"}</SelectItem>
                                        <SelectItem value="contractual">{t("contractual") || "Contractual"}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("status") || "Status"}</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="active">{t("active") || "Active"}</SelectItem>
                                    <SelectItem value="inactive">{t("inactive") || "Inactive"}</SelectItem>
                                    <SelectItem value="on_leave">{t("onLeave") || "On Leave"}</SelectItem>
                                    <SelectItem value="resigned">{t("resigned") || "Resigned"}</SelectItem>
                                    <SelectItem value="terminated">{t("terminated") || "Terminated"}</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="border-t pt-4 mt-4">
                    <h4 className="text-sm font-medium mb-3">{t("bankInfo") || "Bank Information"}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                            control={form.control as any}
                            name="bank_info.bank_name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">{t("bankName") || "Bank Name"}</FormLabel>
                                    <FormControl>
                                        <Input {...field} size={1} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control as any}
                            name="bank_info.account_number"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">{t("accountNumber") || "Account Number"}</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control as any}
                            name="bank_info.branch"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">{t("branch") || "Branch"}</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        {t("cancel") || "Cancel"}
                    </Button>
                    <Button type="submit" loading={isSubmitting}>
                        {initialData ? (t("saveChanges") || "Save Changes") : (t("addStaff") || "Add Staff")}
                    </Button>
                </div>
            </form>
        </Form>
    )
}
