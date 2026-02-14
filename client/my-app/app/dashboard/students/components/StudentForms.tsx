import { toast } from "sonner"
import * as z from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useEffect } from "react"

const studentCreateSchema = z.object({
    username: z.string().min(3, "Username must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    personal_info: z.object({
        first_name: z.string().min(1, "First name is required"),
        last_name: z.string().min(1, "Last name is required"),
        phones: z.array(z.object({ number: z.string().min(10, "Phone must be at least 10 digits"), type: z.string() })).min(1, "At least one phone is required"),
    }),
    whatsapp_notification_phone: z.string().min(10, "WhatsApp number must be at least 10 digits"),
    class_id: z.string().min(1, "Class is required"),
    academic_status: z.enum(["active", "graduated", "suspended", "transferred"]).default("active"),
    fee_status: z.enum(["paid", "pending", "overdue", "partial"]).default("pending")
})

const studentUpdateSchema = z.object({
    first_name: z.string().min(1, "First name is required"),
    last_name: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone must be at least 10 digits"),
    whatsapp_notification_phone: z.string().min(10, "WhatsApp number must be at least 10 digits"),
    class_id: z.string().min(1, "Class is required"),
    academic_status: z.enum(["active", "graduated", "suspended", "transferred"]),
    fee_status: z.enum(["paid", "pending", "overdue", "partial"])
})

type StudentCreateValues = z.infer<typeof studentCreateSchema>
type StudentUpdateValues = z.infer<typeof studentUpdateSchema>

import { LoadingSpinner } from "@/components/shared"

export function CreateStudentDialog({
    isCreating,
    setIsCreating,
    classes,
    handleSaveCreate,
    loading,
    language
}: {
    isCreating: boolean
    setIsCreating: (val: boolean) => void
    classes: any[]
    handleSaveCreate: (userData: any, studentData: any) => void
    loading: boolean
    language: string
}) {
    const form = useForm<StudentCreateValues>({
        resolver: zodResolver(studentCreateSchema),
        defaultValues: {
            username: "",
            email: "",
            password: "",
            personal_info: {
                first_name: "",
                last_name: "",
                phones: [{ number: "", type: "mobile" }]
            },
            whatsapp_notification_phone: "",
            class_id: "",
            academic_status: "active",
            fee_status: "pending"
        }
    })

    useEffect(() => {
        if (isCreating) {
            form.reset({
                username: "",
                email: "",
                password: "",
                personal_info: {
                    first_name: "",
                    last_name: "",
                    phones: [{ number: "", type: "mobile" }]
                },
                whatsapp_notification_phone: "",
                class_id: "",
                academic_status: "active",
                fee_status: "pending"
            })
        }
    }, [isCreating, form])

    const onSubmit = (data: StudentCreateValues) => {
        const userData = {
            username: data.username,
            email: data.email,
            password: data.password,
            role: "student",
            personal_info: data.personal_info
        }
        const studentData = {
            class_id: data.class_id,
            academic_status: data.academic_status,
            fee_status: data.fee_status,
            whatsapp_notification_phone: data.whatsapp_notification_phone
        }
        handleSaveCreate(userData, studentData)
    }

    return (
        <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating(false)}>
            <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl font-sans text-right" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                <DialogHeader>
                    <DialogTitle>{language === 'ar' ? 'إنشاء طالب جديد' : 'Create New Student'}</DialogTitle>
                    <DialogDescription>
                        {language === 'ar' ? 'أدخل التفاصيل لإنشاء حساب طالب جديد وملف شخصي.' : 'Enter the details to create a new student account and profile.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Username *</FormLabel>
                                        <FormControl><Input {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email *</FormLabel>
                                        <FormControl><Input type="email" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="personal_info.phones.0.number"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}</FormLabel>
                                        <FormControl><Input placeholder="0123456789" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="whatsapp_notification_phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'رقم الواتساب *' : 'WhatsApp Number *'}</FormLabel>
                                        <FormControl><Input placeholder="0123456789" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'كلمة المرور *' : 'Password *'}</FormLabel>
                                        <FormControl><Input type="password" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="personal_info.first_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الاسم الأول *' : 'First Name *'}</FormLabel>
                                        <FormControl><Input {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="personal_info.last_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'اسم العائلة *' : 'Last Name *'}</FormLabel>
                                        <FormControl><Input {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="class_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الفصل *' : 'Class *'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="">{language === 'ar' ? 'اختر فصلاً...' : 'Select a class...'}</option>
                                            {classes?.map((cls) => (
                                                <option key={cls._id} value={cls._id}>
                                                    {cls.class_name} - Grade {cls.grade} ({cls.section})
                                                </option>
                                            ))}
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="academic_status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الحالة الأكاديمية' : 'Academic Status'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="active">Active</option>
                                            <option value="graduated">Graduated</option>
                                            <option value="suspended">Suspended</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="fee_status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'حالة الرسوم' : 'Fee Status'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="paid">Paid</option>
                                            <option value="pending">Pending</option>
                                            <option value="overdue">Overdue</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter className="pt-4">
                            <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                            <Button type="submit" disabled={loading}>{loading ? <LoadingSpinner size="sm" /> : (language === 'ar' ? 'إنشاء طالب' : 'Create Student')}</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export function UpdateStudentDialog({
    editingStudent,
    setEditingStudent,
    classes,
    handleSaveUpdate,
    loading,
    language
}: {
    editingStudent: any
    setEditingStudent: (val: any) => void
    classes: any[]
    handleSaveUpdate: (data: any) => void
    loading: boolean
    language: string
}) {
    const form = useForm<StudentUpdateValues>({
        resolver: zodResolver(studentUpdateSchema),
        defaultValues: {
            first_name: "",
            last_name: "",
            email: "",
            phone: "",
            whatsapp_notification_phone: "",
            class_id: "",
            academic_status: "active",
            fee_status: "pending"
        }
    })

    useEffect(() => {
        if (editingStudent) {
            form.reset({
                first_name: editingStudent.user_id?.personal_info?.first_name || "",
                last_name: editingStudent.user_id?.personal_info?.last_name || "",
                email: editingStudent.user_id?.email || "",
                phone: editingStudent.user_id?.personal_info?.phones?.[0]?.number || "",
                whatsapp_notification_phone: editingStudent.whatsapp_notification_phone || "",
                class_id: typeof editingStudent.class_id === 'object' ? editingStudent.class_id?._id : (editingStudent.class_id || ""),
                academic_status: editingStudent.academic_status || "active",
                fee_status: editingStudent.fee_status || "pending"
            })
        }
    }, [editingStudent, form])

    return (
        <Dialog open={!!editingStudent} onOpenChange={(open) => !open && setEditingStudent(null)}>
            <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl font-sans text-right" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                <DialogHeader>
                    <DialogTitle>{language === 'ar' ? 'تحديث بيانات الطالب' : 'Update Student'}</DialogTitle>
                    <DialogDescription>
                        {language === 'ar' ? 'قم بإجراء التغييرات على ملف الطالب هنا.' : 'Make changes to the student profile here.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSaveUpdate)} className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="first_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الاسم الأول *' : 'First Name *'}</FormLabel>
                                        <FormControl><Input {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="last_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'اسم العائلة *' : 'Last Name *'}</FormLabel>
                                        <FormControl><Input {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email *</FormLabel>
                                        <FormControl><Input type="email" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}</FormLabel>
                                        <FormControl><Input placeholder="0123456789" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="whatsapp_notification_phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'رقم الواتساب *' : 'WhatsApp Number *'}</FormLabel>
                                        <FormControl><Input placeholder="0123456789" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="class_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الفصل *' : 'Class *'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="">Select a class</option>
                                            {classes?.map((cls) => (
                                                <option key={cls._id} value={cls._id}>
                                                    {cls.class_name} - Grade {cls.grade} ({cls.section})
                                                </option>
                                            ))}
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-left">
                            <FormField
                                control={form.control}
                                name="academic_status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'الحالة الأكاديمية' : 'Academic Status'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="active">Active</option>
                                            <option value="transferred">Transferred</option>
                                            <option value="graduated">Graduated</option>
                                            <option value="suspended">Suspended</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="fee_status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{language === 'ar' ? 'حالة الرسوم' : 'Fee Status'}</FormLabel>
                                        <select
                                            {...field}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="paid">Paid</option>
                                            <option value="pending">Pending</option>
                                            <option value="overdue">Overdue</option>
                                            <option value="partial">Partial</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter className="pt-4">
                            <Button type="button" variant="outline" onClick={() => setEditingStudent(null)} disabled={loading}>Cancel</Button>
                            <Button type="submit" disabled={loading}>{loading ? <LoadingSpinner size="sm" /> : (language === 'ar' ? 'حفظ التغييرات' : 'Save changes')}</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
