"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Filter, Loader2, Edit, Trash2, CreditCard } from "lucide-react"
import api from "@/lib/axios"
import { toast } from "sonner"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner } from "@/components/shared"
import { format } from "date-fns"
import { useAppSelector } from "@/store/hooks"
import { StripePayment } from "@/components/fees/StripePayment"

export default function FeesPage() {
    const { t } = useLanguage()
    const { user, student } = useAppSelector((state) => state.auth)
    const isAdmin = user?.role === 'super_admin' || user?.role === 'admin'
    const isStudent = user?.role === 'student'

    if (isAdmin) {
        return <AdminFeesView />
    } else if (isStudent) {
        return <StudentFeesView studentId={student?._id} />
    } else {
        return <div className="p-6 text-center">You do not have permission to view this page.</div>
    }
}

function AdminFeesView() {
    const [fees, setFees] = useState<any[]>([])
    const [students, setStudents] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    // Form state
    const [formData, setFormData] = useState({
        student_id: "",
        fee_type: "tuition",
        amount: "",
        academic_year: new Date().getFullYear().toString() + "-" + (new Date().getFullYear() + 1).toString(),
        term: "first",
        due_date: "",
        description: "",
    })

    const fetchFees = async () => {
        try {
            setLoading(true)
            const response = await api.get("/fees")
            setFees(response.data.data.fees)
        } catch (error) {
            toast.error("Failed to fetch fees")
        } finally {
            setLoading(false)
        }
    }

    const fetchStudents = async () => {
        try {
            const response = await api.get("/students?limit=100")
            setStudents(response.data.data.students)
        } catch (error) {
            console.error("Failed to fetch students", error)
        }
    }

    useEffect(() => {
        fetchFees()
        fetchStudents()
    }, [])

    const handleCreateFee = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        try {
            await api.post("/fees", {
                ...formData,
                amount: parseFloat(formData.amount)
            })
            toast.success("Fee created successfully")
            setIsDialogOpen(false)
            fetchFees()
            setFormData({
                student_id: "",
                fee_type: "tuition",
                amount: "",
                academic_year: new Date().getFullYear().toString() + "-" + (new Date().getFullYear() + 1).toString(),
                term: "first",
                due_date: "",
                description: "",
            })
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to create fee")
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <div className="flex h-[400px] items-center justify-center"><LoadingSpinner /></div>

    return (
        <div className="p-6 space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Fee Management</h1>
                    <p className="text-muted-foreground">Manage school fees and student payments.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="hover:scale-105 transition-transform">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Fee
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Create New Fee</DialogTitle>
                            <DialogDescription>
                                Set a new fee for a specific student.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreateFee} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="student">Student</Label>
                                <Select
                                    value={formData.student_id}
                                    onValueChange={(val) => setFormData({ ...formData, student_id: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select student" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {students.map((student) => (
                                            <SelectItem key={student._id} value={student._id}>
                                                {student.user_id?.personal_info?.first_name} {student.user_id?.personal_info?.last_name} ({student.student_code})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="fee_type">Fee Type</Label>
                                    <Select
                                        value={formData.fee_type}
                                        onValueChange={(val) => setFormData({ ...formData, fee_type: val })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="tuition">Tuition</SelectItem>
                                            <SelectItem value="transportation">Transportation</SelectItem>
                                            <SelectItem value="books">Books</SelectItem>
                                            <SelectItem value="uniform">Uniform</SelectItem>
                                            <SelectItem value="activities">Activities</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Amount</Label>
                                    <Input
                                        id="amount"
                                        type="number"
                                        placeholder="0.00"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="academic_year">Academic Year</Label>
                                    <Input
                                        id="academic_year"
                                        placeholder="2024-2025"
                                        value={formData.academic_year}
                                        onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="term">Term</Label>
                                    <Select
                                        value={formData.term}
                                        onValueChange={(val) => setFormData({ ...formData, term: val })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="first">First</SelectItem>
                                            <SelectItem value="second">Second</SelectItem>
                                            <SelectItem value="third">Third</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="due_date">Due Date</Label>
                                <Input
                                    id="due_date"
                                    type="date"
                                    value={formData.due_date}
                                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description (Optional)</Label>
                                <Input
                                    id="description"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                            <DialogFooter>
                                <Button type="submit" disabled={submitting}>
                                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create Fee
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="overflow-hidden border-none shadow-lg bg-card/50 backdrop-blur-sm">
                <CardHeader className="bg-primary/5">
                    <CardTitle>All Fees</CardTitle>
                    <CardDescription>A list of all fees generated for students.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-6">Student</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Year</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Paid</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right pr-6">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {fees.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                                        No fees found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                fees.map((fee) => (
                                    <TableRow key={fee._id} className="hover:bg-accent/50 transition-colors">
                                        <TableCell className="pl-6 font-medium">
                                            {fee.student_id?.user_id?.personal_info?.first_name} {fee.student_id?.user_id?.personal_info?.last_name}
                                            <div className="text-xs text-muted-foreground">{fee.student_id?.student_code}</div>
                                        </TableCell>
                                        <TableCell className="capitalize">{fee.fee_type}</TableCell>
                                        <TableCell>{fee.academic_year} ({fee.term})</TableCell>
                                        <TableCell className="font-semibold">${fee.amount.toLocaleString()}</TableCell>
                                        <TableCell className="text-green-600">${fee.paid_amount.toLocaleString()}</TableCell>
                                        <TableCell>{format(new Date(fee.due_date), "MMM dd, yyyy")}</TableCell>
                                        <TableCell>{getStatusBadge(fee.status)}</TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-2">
                                                <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}

function StudentFeesView({ studentId }: { studentId: string }) {
    const [fees, setFees] = useState<any[]>([])
    const [summary, setSummary] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [selectedFee, setSelectedFee] = useState<any>(null)
    const [clientSecret, setClientSecret] = useState<string | null>(null)
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)

    const fetchStudentFees = async () => {
        if (!studentId) return
        try {
            setLoading(true)
            const response = await api.get(`/fees/student/${studentId}`)
            setFees(response.data.data.fees)
            setSummary(response.data.data.summary)
        } catch (error) {
            toast.error("Failed to fetch your fees")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStudentFees()
    }, [studentId])

    const handlePayNow = async (fee: any) => {
        try {
            setSelectedFee(fee)
            const response = await api.post(`/fees/${fee._id}/payment-intent`)
            setClientSecret(response.data.data.clientSecret)
            setIsPaymentDialogOpen(true)
        } catch (error) {
            toast.error("Failed to initiate payment")
        }
    }

    if (loading) return <div className="flex h-[400px] items-center justify-center"><LoadingSpinner /></div>

    return (
        <div className="p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">My Fees</h1>
                <p className="text-muted-foreground">View and pay your course fees and other charges.</p>
            </header>

            {summary && (
                <div className="grid gap-4 md:grid-cols-3">
                    <Card className="bg-blue-50/50 border-blue-100 shadow-sm transition-all hover:shadow-md">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-blue-600">Total Charged</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-900">${summary.total_amount?.toLocaleString() || 0}</div>
                        </CardContent>
                    </Card>
                    <Card className="bg-green-50/50 border-green-100 shadow-sm transition-all hover:shadow-md">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-green-600">Total Paid</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-900">${summary.total_paid?.toLocaleString() || 0}</div>
                        </CardContent>
                    </Card>
                    <Card className="bg-red-50/50 border-red-100 shadow-sm transition-all hover:shadow-md">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-red-600">Total Due</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-900">${summary.total_due?.toLocaleString() || 0}</div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {fees.map((fee) => (
                    <Card key={fee._id} className="flex flex-col transition-all hover:scale-[1.02] hover:shadow-xl group">
                        <CardHeader className="pb-4">
                            <div className="flex justify-between items-start mb-2">
                                <Badge variant="secondary" className="capitalize px-3 py-1 group-hover:bg-primary/10 transition-colors">
                                    {fee.fee_type}
                                </Badge>
                                {getStatusBadge(fee.status)}
                            </div>
                            <CardTitle className="text-xl group-hover:text-primary transition-colors">{fee.description || 'School Fee'}</CardTitle>
                            <CardDescription className="text-xs">
                                {fee.academic_year} • {fee.term} term
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            <div className="flex justify-between items-baseline">
                                <span className="text-sm text-muted-foreground">Amount:</span>
                                <span className="text-2xl font-bold">${fee.amount.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">Due Date:</span>
                                <span className={new Date(fee.due_date) < new Date() && fee.status !== 'paid' ? "text-destructive font-semibold" : ""}>
                                    {format(new Date(fee.due_date), "MMM dd, yyyy")}
                                </span>
                            </div>
                            {fee.paid_amount > 0 && (
                                <div className="space-y-1">
                                    <div className="flex justify-between text-xs font-medium">
                                        <span>Payment Progress</span>
                                        <span>{Math.round((fee.paid_amount / fee.amount) * 100)}%</span>
                                    </div>
                                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-green-500 transition-all duration-500"
                                            style={{ width: `${(fee.paid_amount / fee.amount) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="pt-0 pb-6">
                            {fee.status !== 'paid' && fee.status !== 'cancelled' ? (
                                <Button
                                    className="w-full shadow-lg hover:shadow-primary/25 transition-all"
                                    onClick={() => handlePayNow(fee)}
                                >
                                    <CreditCard className="mr-2 h-4 w-4" />
                                    Pay Now
                                </Button>
                            ) : (
                                <Button variant="outline" className="w-full" disabled>
                                    {fee.status === 'paid' ? 'Settled' : 'Cancelled'}
                                </Button>
                            )}
                        </CardFooter>
                    </Card>
                ))}
            </div>

            <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
                <DialogContent className="max-w-md p-0 overflow-hidden border-none">
                    <DialogHeader className="p-6 bg-primary text-primary-foreground">
                        <DialogTitle className="text-2xl">Complete Payment</DialogTitle>
                        <DialogDescription className="text-primary-foreground/80">
                            Pay for {selectedFee?.fee_type || 'fee'} - ${selectedFee?.amount - selectedFee?.paid_amount} due.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="p-6">
                        {clientSecret && selectedFee && (
                            <StripePayment
                                clientSecret={clientSecret}
                                amount={selectedFee.amount - selectedFee.paid_amount}
                                onSuccess={() => {
                                    setIsPaymentDialogOpen(false)
                                    fetchStudentFees()
                                }}
                                onCancel={() => setIsPaymentDialogOpen(false)}
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

const getStatusBadge = (status: string) => {
    switch (status) {
        case 'paid': return <Badge className="bg-green-100 text-green-800 border-green-200">Paid</Badge>
        case 'pending': return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>
        case 'overdue': return <Badge className="bg-red-100 text-red-800 border-red-200">Overdue</Badge>
        case 'partial': return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Partial</Badge>
        case 'cancelled': return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Cancelled</Badge>
        default: return <Badge variant="outline">{status}</Badge>
    }
}
