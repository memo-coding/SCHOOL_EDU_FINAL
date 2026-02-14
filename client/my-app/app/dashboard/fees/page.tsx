"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
    CreditCard, LayoutGrid, List, Receipt, AlertCircle,
    ArrowRight, Wallet, Landmark, History
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { PaymentMethodSelector, PaymentType } from "@/components/dashboard/fees/PaymentMethodSelector"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Fee {
    _id: string
    fee_type: string
    description: string
    amount: number
    paid_amount: number
    due_date: string
    status: 'paid' | 'pending' | 'overdue' | 'partial' | 'cancelled'
    academic_year: string
}

function FeeCard({ fee, onPay, getStatusBadge }: { fee: Fee, onPay: () => void, getStatusBadge: (status: string) => React.ReactNode }) {
    return (
        <Card key={fee._id} className="overflow-hidden group hover:border-primary/40 transition-all hover:shadow-xl hover:shadow-primary/5 border-2">
            <div className="p-1 bg-muted/30">
                <div className="flex items-center justify-between p-3">
                    <Badge variant="secondary" className="bg-white/50">{fee.academic_year}</Badge>
                    {getStatusBadge(fee.status)}
                </div>
            </div>
            <CardHeader>
                <CardTitle className="text-xl capitalize">{fee.fee_type}</CardTitle>
                <CardDescription className="line-clamp-2">{fee.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-end">
                    <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="text-2xl font-bold">£{fee.amount.toLocaleString()}</p>
                    </div>
                    <div className="text-right space-y-1">
                        <p className="text-sm text-muted-foreground">Due Date</p>
                        <p className="text-sm font-semibold">{format(new Date(fee.due_date), 'PPP')}</p>
                    </div>
                </div>

                {fee.paid_amount > 0 && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-medium">
                            <span className="text-green-600">Paid: £{fee.paid_amount}</span>
                            <span className="text-muted-foreground">Remaining: £{fee.amount - fee.paid_amount}</span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                                className="h-full bg-green-500 transition-all"
                                style={{ width: `${(fee.paid_amount / fee.amount) * 100}%` }}
                            />
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter className="pt-0 border-t bg-muted/5 mt-auto">
                {fee.status !== 'paid' && fee.status !== 'cancelled' ? (
                    <Button
                        className="w-full mt-4 gap-2"
                        onClick={onPay}
                    >
                        <CreditCard className="w-4 h-4" />
                        Pay Now
                    </Button>
                ) : (
                    <Button variant="outline" className="w-full mt-4" disabled>
                        {fee.status === 'paid' ? 'Completed' : 'Cancelled'}
                    </Button>
                )}
            </CardFooter>
        </Card>
    )
}

export default function FeesPage() {
    const { user } = useAppSelector((state) => state.auth)
    const [fees, setFees] = useState<Fee[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [selectedFee, setSelectedFee] = useState<Fee | null>(null)
    const [paymentMethod, setPaymentMethod] = useState<PaymentType | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)

    const fetchFees = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get('/fees/my-fees') // Assuming this endpoint exists or we use student_id
            // If my-fees doesn't exist, we might need student index
            if (res.data.success) {
                setFees(res.data.data)
            }
        } catch (error: any) {
            console.error("Failed to fetch fees", error)
            // Fallback for missing endpoint: if 404, we might need to use /fees?student_id=...
            const studentId = (user as any)?.student_profile?._id
            if (error.response?.status === 404 && studentId) {
                const res = await api.get(`/fees/student/${studentId}`)
                if (res.data.success) setFees(res.data.data.fees)
            }
        } finally {
            setIsLoading(false)
        }
    }, [user])

    useEffect(() => {
        fetchFees()
    }, [fetchFees])

    const handlePayment = async () => {
        if (!selectedFee || !paymentMethod) return

        try {
            setIsProcessing(true)
            const res = await api.post('/payments/paymob/intent', {
                feeId: selectedFee._id,
                method: paymentMethod
            })

            if (res.data.success) {
                toast.success("Redirecting to payment...")
                window.location.href = res.data.data.paymentUrl
            }
        } catch (error) {
            toast.error("Failed to initiate payment")
        } finally {
            setIsProcessing(false)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Paid</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Pending</Badge>
            case 'overdue': return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 font-bold uppercase text-[10px]">Overdue</Badge>
            case 'partial': return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Partial</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground font-medium">Loading financial records...</p>
            </div>
        )
    }

    const pendingFees = fees.filter(f => f.status !== 'paid' && f.status !== 'cancelled')
    const totalDue = pendingFees.reduce((acc, curr) => acc + (curr.amount - curr.paid_amount), 0)

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight">Tuition & Fees</h1>
                    <p className="text-muted-foreground text-lg">Manage your school payments and billing history.</p>
                </div>
                <div className="bg-primary/5 border border-primary/10 p-4 rounded-2xl flex items-center gap-6 shadow-sm">
                    <div className="space-y-0.5">
                        <p className="text-sm font-medium text-muted-foreground">Total Balance Due</p>
                        <p className="text-3xl font-bold text-primary">£{totalDue.toLocaleString()}</p>
                    </div>
                    <div className="h-10 w-px bg-primary/20" />
                    <Button
                        size="lg"
                        className="rounded-xl shadow-lg shadow-primary/20"
                        disabled={totalDue <= 0}
                        onClick={() => setSelectedFee(pendingFees[0])}
                    >
                        Pay Outstanding
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                </div>
            </div>

            <Tabs defaultValue="all" className="w-full">
                <TabsList className="bg-secondary/30 p-1 rounded-xl mb-6">
                    <TabsTrigger value="all" className="rounded-lg">All Records</TabsTrigger>
                    <TabsTrigger value="pending" className="rounded-lg">Pending Payments</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-lg">Payment History</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-6">
                    {fees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">No records found</h3>
                                <p className="text-muted-foreground">You don't have any fees assigned for this academic year.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="pending" className="space-y-6">
                    {pendingFees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">No records found</h3>
                                <p className="text-muted-foreground">You don't have any fees assigned for this academic year.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {pendingFees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="history" className="space-y-6">
                    {fees.filter(f => f.status === 'paid').length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">No records found</h3>
                                <p className="text-muted-foreground">You don't have any fees assigned for this academic year.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.filter(f => f.status === 'paid').map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} />
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Payment Dialog */}
            <Dialog open={!!selectedFee} onOpenChange={(open) => !open && setSelectedFee(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Complete Payment</DialogTitle>
                        <DialogDescription>
                            You are paying for <span className="font-semibold text-foreground uppercase">{selectedFee?.fee_type}</span>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                        <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">Total to pay:</span>
                            <span className="text-2xl font-bold text-primary">
                                £{(selectedFee ? selectedFee.amount - selectedFee.paid_amount : 0).toLocaleString()}
                            </span>
                        </div>

                        <PaymentMethodSelector
                            selected={paymentMethod}
                            onSelect={setPaymentMethod}
                        />
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setSelectedFee(null)}>Cancel</Button>
                        <Button
                            className="bg-primary hover:bg-primary/90 px-8"
                            disabled={!paymentMethod || isProcessing}
                            onClick={handlePayment}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Processing...
                                </>
                            ) : 'Continue to Payment'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

function Loader2(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
    )
}
