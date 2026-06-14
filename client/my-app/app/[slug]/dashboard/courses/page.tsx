"use client"

import { useState, useEffect, useCallback, useMemo, memo } from "react"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchCourses } from "@/store/slices/courseSlice"
import { resetNewCourses } from "@/store/slices/notificationSlice"
import api from "@/lib/axios"
import { Plus, BookOpen, GraduationCap, Calendar, X, Search, Lock, Unlock, MoreVertical, Edit, Trash2, Check, Loader2, History, Landmark, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { FilterMenu } from "@/components/shared"
import Link from "next/link"
import { format } from "date-fns"
import { toast } from "sonner"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/context/LanguageContext"
import { PaymentMethodSelector, PaymentType } from "@/components/dashboard/fees/PaymentMethodSelector"

// Re-use types from common if possible, or keep local if specific
interface Course {
    _id: string
    title: string
    description: string
    class_subject_id: {
        _id: string
        academic_year: string
        subject_id: {
            subject_name: string
        }
        class_id: {
            class_name: string
            grade: string
        }
    }
    teacher_id?: {
        _id: string
        user_id: {
            personal_info: {
                first_name: string
                last_name: string
            }
        }
    }
    is_free: boolean
    price: number
    has_access?: boolean
    pending_fee_status?: string
    pending_fee_id?: string
    createdAt: string
    thumbnail?: string
}

interface ClassSubject {
    _id: string
    class_id: {
        class_name: string
        grade: string
    }
    subject_id: {
        subject_name: string
    }
    academic_year: string;
}

const CourseCard = memo(function CourseCard({ course, t, dir, token, onEdit, onDelete, canManage, onRefresh }: {
    course: Course;
    t: (key: any) => string;
    dir: string;
    token: string | null;
    onEdit: (course: Course) => void;
    onDelete: (course: Course) => void;
    canManage: boolean;
    onRefresh: () => void;
}) {
    const isLocked = !course.is_free && course.has_access === false;

    // Dialog 1: Payment method selection
    const [isPurchaseOpen, setIsPurchaseOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<PaymentType | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentFeeId, setCurrentFeeId] = useState<string | null>(course.pending_fee_id || null);

    // Dialog 2: Manual transfer details
    const [isManualOpen, setIsManualOpen] = useState(false);
    const [senderPhone, setSenderPhone] = useState("");
    const [senderName, setSenderName] = useState("");
    const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    const currency = dir === 'rtl' ? 'ج.م' : '£';

    // Step 1: Checkout to create fee, then determine next dialog
    const handleContinue = async () => {
        if (!paymentMethod) return;

        try {
            setIsProcessing(true);

            // Create/get the fee for this course
            const res = await api.post(`/courses/${course._id}/checkout`);
            if (res.data.success) {
                setCurrentFeeId(res.data.data.feeId);
            }

            if (paymentMethod === 'manual_transfer' || paymentMethod === 'vodafone_cash') {
                setIsPurchaseOpen(false);
                setIsManualOpen(true);
            } else {
                // Online payment: use fee ID to create Paymob intent
                const feeId = res.data.data.feeId;
                const payRes = await api.post('/payments/paymob/intent', {
                    feeId,
                    method: paymentMethod
                });
                if (payRes.data.success) {
                    toast.success("Redirecting to payment...");
                    window.location.href = payRes.data.data.paymentUrl;
                }
            }
        } catch (error) {
            toast.error("Failed to process. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    // Step 2: Submit manual transfer verification
    const handleManualSubmit = async () => {
        const feeId = currentFeeId || course.pending_fee_id;
        if (!feeId) {
            toast.error("Process error: Fee ID missing");
            return;
        }

        const newErrors: Record<string, string> = {}
        if (!senderPhone.trim()) {
            newErrors.senderPhone = dir === 'rtl' ? "رقم الهاتف مطلوب" : "Sender phone number is required"
        } else if (!/^[0-9+]{10,15}$/.test(senderPhone.trim())) {
            newErrors.senderPhone = dir === 'rtl' ? "رقم هاتف غير صحيح" : "Invalid phone number format"
        }

        if (!senderName.trim()) {
            newErrors.senderName = dir === 'rtl' ? "اسم صاحب المحفظة مطلوب" : "Wallet registered name is required"
        }

        if (!screenshotFile) {
            newErrors.screenshot = dir === 'rtl' ? "صورة التحويل مطلوبة" : "Screenshot of transfer is required"
        }

        if (Object.keys(newErrors).length > 0) {
            setValidationErrors(newErrors);
            toast.error(dir === 'rtl' ? "يرجى ملء جميع الحقول المطلوبة بشكل صحيح" : "Please fill all required fields correctly");
            return;
        }

        setValidationErrors({});

        try {
            setIsProcessing(true);
            const formData = new FormData();
            formData.append('sender_phone', senderPhone.trim());
            formData.append('sender_name', senderName.trim());
            formData.append('payment_method', paymentMethod || 'vodafone_cash');
            if (screenshotFile) {
                formData.append('screenshot', screenshotFile);
            }

            const res = await api.post(`/fees/${feeId}/request-approval`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.success) {
                toast.success(dir === 'rtl' 
                    ? "تم إرسال طلب التحقق بنجاح! في انتظار موافقة الإدارة." 
                    : "Transfer verification request submitted! Pending admin approval.");
                setIsManualOpen(false);
                setSenderPhone("");
                setSenderName("");
                setScreenshotFile(null);
                onRefresh();
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to submit transfer request");
        } finally {
            setIsProcessing(false);
        }
    };

    const cardContent = (
        <Card className={cn(
            "h-full hover:shadow-xl hover:scale-[1.02] transition-all duration-300 overflow-hidden border-border/50 group relative",
            isLocked && "opacity-90"
        )}>
            <div className={cn(
                "h-2 bg-gradient-to-r",
                course.is_free
                    ? "from-green-500 via-emerald-500 to-teal-500"
                    : "from-primary via-blue-500 to-purple-500"
            )} />
            {course.thumbnail && (
                <div className="aspect-video w-full overflow-hidden relative">
                    <img
                        src={`/api/download/view/${course.thumbnail.replace(/^\/?uploads\//, '')}${token ? `?token=${encodeURIComponent(token)}` : ''}`}
                        alt={course.title}
                        className={cn("w-full h-full object-cover group-hover:scale-110 transition-transform duration-500", isLocked && "blur-[2px]")}
                    />
                    {isLocked && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <Lock className="w-10 h-10 text-white/80" />
                        </div>
                    )}
                </div>
            )}
            <CardHeader>
                <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-col gap-1">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary w-fit">
                            {course.class_subject_id?.subject_id?.subject_name || 'General'}
                        </span>
                        {course.class_subject_id?.class_id && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground w-fit">
                                {course.class_subject_id?.class_id?.class_name}
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        {canManage && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 -mt-1 -mr-1"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                        }}
                                    >
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                    <DropdownMenuItem onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        onEdit(course);
                                    }}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        {t('edit') || 'Edit'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            onDelete(course);
                                        }}
                                        className="text-destructive focus:text-destructive"
                                    >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        {t('delete') || 'Delete'}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        {course.is_free ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-500/10 text-green-600 border border-green-500/20 flex items-center gap-1">
                                <Unlock className="w-3 h-3" />
                                {t('freeCourse')}
                            </span>
                        ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                {course.price} {dir === 'rtl' ? 'ج.م' : 'LE'}
                            </span>
                        )}
                        <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(course.createdAt), 'MMM d, yyyy')}
                        </span>
                    </div>
                </div>
                <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">{course.title}</CardTitle>
                <CardDescription className="line-clamp-2">{course.description}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <GraduationCap className="w-4 h-4" />
                    <span>{course.class_subject_id?.academic_year} Academic Year</span>
                </div>
                {course.teacher_id?.user_id?.personal_info && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2 italic">
                        <span>Led by: {course.teacher_id.user_id.personal_info.first_name} {course.teacher_id.user_id.personal_info.last_name}</span>
                    </div>
                )}
                {course.pending_fee_status === 'pending_approval' ? (
                    <Button
                        className="w-full mt-3 gap-2 bg-yellow-500 hover:bg-yellow-500 text-white cursor-default shadow-md"
                        disabled
                    >
                        <History className="w-4 h-4" />
                        {t('pendingApproval') || 'Pending Approval'}
                    </Button>
                ) : isLocked && (
                    <Button
                        className="w-full mt-3 gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setPaymentMethod(null);
                            setIsPurchaseOpen(true);
                        }}
                    >
                        <Lock className="w-4 h-4" />
                        {t('buyCourse')} - {course.price} {dir === 'rtl' ? 'ج.م' : 'LE'}
                    </Button>
                )}
            </CardContent>
        </Card>
    );

    return (
        <>
            {isLocked ? (
                <div className="cursor-default">{cardContent}</div>
            ) : (
                <Link href={`/dashboard/courses/${course._id}`}>{cardContent}</Link>
            )}

            {/* Dialog 1: Payment Method Selection */}
            <Dialog open={isPurchaseOpen} onOpenChange={(open) => { setIsPurchaseOpen(open); if (!open) setPaymentMethod(null); }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Continue to Payment</DialogTitle>
                        <DialogDescription>
                            Recording payment for <span className="font-semibold text-foreground uppercase">COURSE</span>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                        <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">Total Balance Due:</span>
                            <span className="text-2xl font-bold text-primary">
                                {currency}{course.price.toLocaleString()}
                            </span>
                        </div>

                        <PaymentMethodSelector
                            selected={paymentMethod}
                            onSelect={setPaymentMethod}
                        />
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsPurchaseOpen(false)}>Cancel</Button>
                        <Button
                            className="bg-primary hover:bg-primary/90 px-8"
                            disabled={!paymentMethod || isProcessing}
                            onClick={handleContinue}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Processing...
                                </>
                            ) : "Continue to Payment"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog 2: Manual Transfer Details */}
            <Dialog open={isManualOpen} onOpenChange={(open) => {
                setIsManualOpen(open);
                if (!open) {
                    setSenderPhone("");
                    setSenderName("");
                    setScreenshotFile(null);
                    setValidationErrors({});
                }
            }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{paymentMethod === 'vodafone_cash' ? "Vodafone Cash Transfer Verification" : "Manual Transfer Verification"}</DialogTitle>
                        <DialogDescription>
                            Please transfer the exact amount and upload the screenshot along with your wallet details for manual verification.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="bg-muted p-4 rounded-xl flex items-center justify-between border">
                            <span className="text-sm font-medium text-muted-foreground">Amount to Transfer:</span>
                            <span className="text-2xl font-bold font-mono text-primary">
                                {currency}{course.price.toLocaleString()}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">1. Transfer To Number:</label>
                            <div className="flex bg-secondary p-3 rounded-lg border items-center justify-between">
                                <span className="font-mono font-bold tracking-widest text-lg">010 1234 5678</span>
                                <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-200">Vodafone Cash</Badge>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">Sender Mobile Number / رقم الهاتف المحول منه:</label>
                            <input
                                type="text"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                                    validationErrors.senderPhone ? "border-destructive focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-red-500" : "border-input focus-visible:ring-ring"
                                )}
                                placeholder="01X XXXX XXXX"
                                value={senderPhone}
                                onChange={(e) => {
                                    setSenderPhone(e.target.value);
                                    if (validationErrors.senderPhone) {
                                        setValidationErrors(prev => ({ ...prev, senderPhone: "" }));
                                    }
                                }}
                            />
                            {validationErrors.senderPhone && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.senderPhone}</p>
                            )}
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">Wallet Registered Name / الإسم المسجل بالمحفظة:</label>
                            <input
                                type="text"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                                    validationErrors.senderName ? "border-destructive focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-red-500" : "border-input focus-visible:ring-ring"
                                )}
                                placeholder="John Doe / محمد أحمد"
                                value={senderName}
                                onChange={(e) => {
                                    setSenderName(e.target.value);
                                    if (validationErrors.senderName) {
                                        setValidationErrors(prev => ({ ...prev, senderName: "" }));
                                    }
                                }}
                            />
                            {validationErrors.senderName && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.senderName}</p>
                            )}
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">Upload Screenshot / إرفاق صورة التحويل:</label>
                            <input
                                type="file"
                                accept="image/*"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium",
                                    validationErrors.screenshot ? "border-destructive focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-red-500" : "border-input focus-visible:ring-ring"
                                )}
                                onChange={(e) => {
                                    setScreenshotFile(e.target.files?.[0] || null);
                                    if (validationErrors.screenshot) {
                                        setValidationErrors(prev => ({ ...prev, screenshot: "" }));
                                    }
                                }}
                            />
                            {validationErrors.screenshot && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.screenshot}</p>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsManualOpen(false)}>Cancel</Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={isProcessing}
                            onClick={handleManualSubmit}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <Check className="w-4 h-4 mr-2" />
                                    Submit Verification Request
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
});



export default function CoursesPage() {
    const { t, language } = useLanguage()
    const dispatch = useAppDispatch()
    const { user, teacher, token } = useAppSelector((state) => state.auth)
    const { list: courses, loading: isLoading, error: reduxError } = useAppSelector((state) => state.courses)
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([])
    const [isSubjectsLoading, setIsSubjectsLoading] = useState(false)

    // Filter State
    const [search, setSearch] = useState("")
    const [selectedSubject, setSelectedSubject] = useState("")
    const [selectedClass, setSelectedClass] = useState("")
    const [selectedYear, setSelectedYear] = useState("")
    const [selectedTeacher, setSelectedTeacher] = useState("")

    // Form State
    const [selectedClassSubject, setSelectedClassSubject] = useState("")
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [isFree, setIsFree] = useState(true)
    const [coursePrice, setCoursePrice] = useState("")
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)

    // Edit/Delete State
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [courseToEdit, setCourseToEdit] = useState<Course | null>(null)
    const [courseToDelete, setCourseToDelete] = useState<Course | null>(null)
    const [isUpdating, setIsUpdating] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const filteredCourses = useMemo(() => {
        return courses.filter(course => {
            const searchMatch = !search || course.title.toLowerCase().includes(search.toLowerCase()) || course.description.toLowerCase().includes(search.toLowerCase());
            const subjectMatch = !selectedSubject || course.class_subject_id?.subject_id?.subject_name === selectedSubject;
            const classMatch = !selectedClass || course.class_subject_id?.class_id?.class_name === selectedClass;
            const yearMatch = !selectedYear || course.class_subject_id?.academic_year === selectedYear;
            const teacherName = course.teacher_id?.user_id?.personal_info ? `${course.teacher_id.user_id.personal_info.first_name} ${course.teacher_id.user_id.personal_info.last_name}` : "";
            const teacherMatch = !selectedTeacher || teacherName === selectedTeacher;
            return searchMatch && subjectMatch && classMatch && yearMatch && teacherMatch;
        });
    }, [courses, search, selectedSubject, selectedClass, selectedYear, selectedTeacher]);

    const subjectOptions = useMemo(() => {
        const subjects = Array.from(new Set(courses.map(c => c.class_subject_id?.subject_id?.subject_name).filter(Boolean)));
        return subjects.sort();
    }, [courses]);

    const classOptions = useMemo(() => {
        const classes = Array.from(new Set(courses.map(c => c.class_subject_id?.class_id?.class_name).filter(Boolean)));
        return classes.sort();
    }, [courses]);

    const yearOptions = useMemo(() => {
        const years = Array.from(new Set(courses.map(c => c.class_subject_id?.academic_year).filter(Boolean)));
        return years.sort();
    }, [courses]);

    const teacherOptions = useMemo(() => {
        const teachers = Array.from(new Set(courses.map(c => {
            const info = c.teacher_id?.user_id?.personal_info;
            return info ? `${info.first_name} ${info.last_name}` : null;
        }).filter(Boolean)));
        return (teachers as string[]).sort();
    }, [courses]);

    const hasActiveFilters = search !== "" || selectedSubject !== "" || selectedClass !== "" || selectedYear !== "" || selectedTeacher !== "";

    const resetFilters = useCallback(() => {
        setSearch("");
        setSelectedSubject("");
        setSelectedClass("");
        setSelectedYear("");
        setSelectedTeacher("");
    }, []);

    const fetchCoursesData = useCallback(() => {
        dispatch(fetchCourses())
    }, [dispatch])

    useEffect(() => {
        const markViewed = async () => {
            try {
                await api.post('/courses/mark-viewed')
                dispatch(resetNewCourses())
            } catch (error) {
                console.error("Failed to mark courses as viewed:", error)
            }
        }
        markViewed()
    }, [dispatch])

    useEffect(() => {
        fetchCoursesData()
        if (user) {
            fetchAvailableSubjects()
        }
    }, [user, fetchCoursesData])

    const fetchAvailableSubjects = useCallback(async () => {
        setIsSubjectsLoading(true)
        try {
            let url = '/class-subjects'
            if (user?.role === 'teacher') {
                const teacherId = teacher?._id || user._id;
                url = `/class-subjects?teacher_id=${teacherId}`
            }
            const res = await api.get(url)
            if (res.data.success) {
                setClassSubjects(res.data.data.class_subjects || [])
            }
        } catch (error) {
            console.error("Failed to fetch subjects", error)
            toast.error("Failed to load subjects list")
        } finally {
            setIsSubjectsLoading(false)
        }
    }, [user, teacher])

    const handleCreate = useCallback(async () => {
        try {
            const formData = new FormData();
            formData.append('class_subject_id', selectedClassSubject);
            formData.append('title', title);
            formData.append('description', description);
            formData.append('is_free', String(isFree));
            formData.append('price', String(isFree ? 0 : parseFloat(coursePrice) || 0));
            if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

            const res = await api.post('/courses', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            if (res.data.success) {
                toast.success("Course created successfully")
                setIsCreateOpen(false)
                fetchCoursesData()
                // Reset form
                setTitle("")
                setDescription("")
                setSelectedClassSubject("")
                setIsFree(true)
                setCoursePrice("")
                setThumbnailFile(null)
            }
        } catch (error) {
            toast.error("Failed to create course")
        }
    }, [selectedClassSubject, title, description, isFree, coursePrice, thumbnailFile, fetchCoursesData])

    const handleEdit = useCallback((course: Course) => {
        setCourseToEdit(course)
        setTitle(course.title)
        setDescription(course.description)
        setSelectedClassSubject(course.class_subject_id?._id || "")
        setIsFree(course.is_free)
        setCoursePrice(String(course.price))
        setThumbnailFile(null) // Only update if new one selected
        setIsEditOpen(true)
    }, [])

    const handleUpdate = useCallback(async () => {
        if (!courseToEdit) return
        try {
            setIsUpdating(true)
            const formData = new FormData();
            formData.append('class_subject_id', selectedClassSubject);
            formData.append('title', title);
            formData.append('description', description);
            formData.append('is_free', String(isFree));
            formData.append('price', String(isFree ? 0 : parseFloat(coursePrice) || 0));
            if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

            const res = await api.put(`/courses/${courseToEdit._id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            if (res.data.success) {
                toast.success("Course updated successfully")
                setIsEditOpen(false)
                fetchCoursesData()
                setCourseToEdit(null)
            }
        } catch (error) {
            toast.error("Failed to update course")
        } finally {
            setIsUpdating(false)
        }
    }, [courseToEdit, selectedClassSubject, title, description, isFree, coursePrice, thumbnailFile, fetchCoursesData])

    const handleDelete = useCallback((course: Course) => {
        setCourseToDelete(course)
        setIsDeleteOpen(true)
    }, [])

    const confirmDelete = useCallback(async () => {
        if (!courseToDelete) return
        try {
            setIsDeleting(true)
            const res = await api.delete(`/courses/${courseToDelete._id}`)
            if (res.data.success) {
                toast.success("Course deleted successfully")
                setIsDeleteOpen(false)
                fetchCoursesData()
                setCourseToDelete(null)
            }
        } catch (error) {
            toast.error("Failed to delete course")
        } finally {
            setIsDeleting(false)
        }
    }, [courseToDelete, fetchCoursesData])

    const isTeacher = useMemo(() =>
        user?.role === 'teacher' || user?.role === 'super_admin' || user?.role === 'admin'
        , [user?.role])

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Courses</h1>
                    <p className="text-muted-foreground mt-2">Access your learning materials and assignments.</p>
                </div>
                {isTeacher && (
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 bg-gradient-to-r from-primary to-blue-600 hover:opacity-90 transition-all shadow-lg hover:shadow-primary/25">
                                <Plus className="w-4 h-4" /> Create Course
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Course</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Class & Subject</Label>
                                    <Select value={selectedClassSubject} onValueChange={setSelectedClassSubject} disabled={isSubjectsLoading}>
                                        <SelectTrigger icon={isSubjectsLoading ? <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin opacity-50" /> : undefined}>
                                            <SelectValue placeholder={isSubjectsLoading ? "Loading subjects..." : "Select a subject"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {classSubjects.map((cs) => (
                                                <SelectItem key={cs._id} value={cs._id}>
                                                    {cs.subject_id?.subject_name} - {cs.class_id?.class_name} <span className="text-muted-foreground text-xs ml-1">{cs.academic_year}</span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Course Title</Label>
                                    <Input value={title || ""} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Advanced Mathematics Term 1" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <Textarea value={description || ""} onChange={(e) => setDescription(e.target.value)} placeholder="Course objectives..." />
                                </div>
                                <div className="space-y-2">
                                    <Label>Cover Image (Optional)</Label>
                                    <Input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} />
                                </div>
                                <div className="space-y-3 border rounded-lg p-4 bg-muted/20">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <Label className="text-sm font-semibold">{t('coursePricing')}</Label>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                {isFree ? t('freeAccess') : t('requiresPayment')}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("text-xs font-medium", isFree ? "text-green-600" : "text-muted-foreground")}>{t('freeCourse')}</span>
                                            <Switch
                                                checked={!isFree}
                                                onCheckedChange={(checked) => setIsFree(!checked)}
                                            />
                                            <span className={cn("text-xs font-medium", !isFree ? "text-amber-600" : "text-muted-foreground")}>{t('paidCourse')}</span>
                                        </div>
                                    </div>
                                    {!isFree && (
                                        <div className="space-y-2">
                                            <Label htmlFor="course-price">{t('coursePrice')} (LE)</Label>
                                            <Input
                                                id="course-price"
                                                type="number"
                                                value={coursePrice || ""}
                                                onChange={(e) => setCoursePrice(e.target.value)}
                                                placeholder="e.g. 500"
                                                min={0}
                                                className="text-lg font-bold"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                                <Button onClick={handleCreate} disabled={!selectedClassSubject || !title}>Create</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {/* Filters Section */}
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={language === 'ar' ? "بحث في الكورسات..." : "Search courses..."}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 pr-8 h-10"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    <FilterMenu
                        label={t("subjects") || "Subject"}
                        options={subjectOptions}
                        currentValue={selectedSubject}
                        onSelect={setSelectedSubject}
                    />

                    <FilterMenu
                        label={t("classes") || "Class"}
                        options={classOptions}
                        currentValue={selectedClass}
                        onSelect={setSelectedClass}
                    />

                    <FilterMenu
                        label={t("academic_year") || "Year"}
                        options={yearOptions}
                        currentValue={selectedYear}
                        onSelect={setSelectedYear}
                    />

                    <FilterMenu
                        label={t("teachers") || "Teacher"}
                        options={teacherOptions}
                        currentValue={selectedTeacher}
                        onSelect={setSelectedTeacher}
                    />
                </div>

                {hasActiveFilters && (
                    <div className="flex justify-start">
                        <Button variant="ghost" onClick={resetFilters} className="h-8 text-xs px-2">
                            {t("reset") || "Reset Filters"}
                        </Button>
                    </div>
                )}
            </div>

            {isLoading ? (
                <LoadingSpinner text="Loading courses..." className="py-12" />
            ) : filteredCourses.length === 0 ? (
                <EmptyState
                    icon="books"
                    title={hasActiveFilters ? "No courses match your filters" : "No courses found"}
                    description={hasActiveFilters ? "Try adjusting your filters to see more results." : "You haven't been assigned to any courses yet."}
                    action={!hasActiveFilters && isTeacher ? { label: "Create Course", onClick: () => setIsCreateOpen(true) } : (hasActiveFilters ? { label: "Clear Filters", onClick: resetFilters } : undefined)}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCourses.map((course) => {
                        const isOwner = (course.teacher_id?.user_id as any)?._id === user?._id || course.teacher_id?.toString() === user?._id; // Simple check, might need teacher record lookup
                        const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
                        return (
                            <CourseCard
                                key={course._id}
                                course={course}
                                t={t}
                                dir={language === 'ar' ? 'rtl' : 'ltr'}
                                token={token}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                                canManage={isAdmin || isOwner}
                                onRefresh={fetchCoursesData}
                            />
                        )
                    })}
                </div>
            )}

            {/* Edit Course Dialog */}
            <Dialog open={isEditOpen} onOpenChange={(open) => {
                setIsEditOpen(open)
                if (!open) setCourseToEdit(null)
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('editCourse') || 'Edit Course'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>{t('classSubject') || 'Class & Subject'}</Label>
                            <Select value={selectedClassSubject} onValueChange={setSelectedClassSubject} disabled={isSubjectsLoading}>
                                <SelectTrigger icon={isSubjectsLoading ? <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin opacity-50" /> : undefined}>
                                    <SelectValue placeholder={isSubjectsLoading ? "Loading subjects..." : "Select a subject"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {classSubjects.map((cs) => (
                                        <SelectItem key={cs._id} value={cs._id}>
                                            {cs.subject_id?.subject_name} - {cs.class_id?.class_name} <span className="text-muted-foreground text-xs ml-1">{cs.academic_year}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>{t('courseTitle')}</Label>
                            <Input value={title || ""} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Advanced Mathematics" />
                        </div>
                        <div className="space-y-2">
                            <Label>{t('description')}</Label>
                            <Textarea value={description || ""} onChange={(e) => setDescription(e.target.value)} placeholder="Course objectives..." />
                        </div>
                        <div className="space-y-2">
                            <Label>{t('coverImage')} ({t('optional')})</Label>
                            <Input type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} />
                            {courseToEdit?.thumbnail && !thumbnailFile && (
                                <p className="text-xs text-muted-foreground mt-1">Current: {courseToEdit.thumbnail.split('/').pop()}</p>
                            )}
                        </div>
                        <div className="space-y-3 border rounded-lg p-4 bg-muted/20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <Label className="text-sm font-semibold">{t('coursePricing')}</Label>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={cn("text-xs font-medium", isFree ? "text-green-600" : "text-muted-foreground")}>{t('freeCourse')}</span>
                                    <Switch
                                        checked={!isFree}
                                        onCheckedChange={(checked) => setIsFree(!checked)}
                                    />
                                    <span className={cn("text-xs font-medium", !isFree ? "text-amber-600" : "text-muted-foreground")}>{t('paidCourse')}</span>
                                </div>
                            </div>
                            {!isFree && (
                                <div className="space-y-2">
                                    <Label htmlFor="edit-course-price">{t('coursePrice')} (LE)</Label>
                                    <Input
                                        id="edit-course-price"
                                        type="number"
                                        value={coursePrice || ""}
                                        onChange={(e) => setCoursePrice(e.target.value)}
                                        placeholder="e.g. 500"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditOpen(false)} disabled={isUpdating}>
                            {t('cancel')}
                        </Button>
                        <Button onClick={handleUpdate} disabled={isUpdating} className="gap-2">
                            {isUpdating ? <LoadingSpinner className="w-4 h-4" /> : null}
                            {t('saveChanges') || 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Alert */}
            <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('areYouSure')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('deleteCourseWarning') || "This action cannot be undone. This will permanently delete the course and all its contents."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>{t('cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => { e.preventDefault(); confirmDelete(); }}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isDeleting ? <LoadingSpinner className="w-4 h-4 mr-2" /> : null}
                            {t('delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
