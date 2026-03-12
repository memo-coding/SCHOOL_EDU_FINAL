"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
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
    ArrowRight, Wallet, Landmark, History, Banknote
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

function FeeCard({ fee, onPay, getStatusBadge, t, dir }: { fee: Fee, onPay: () => void, getStatusBadge: (status: string) => React.ReactNode, t: (key: string) => string, dir: string }) {
    const currency = dir === 'rtl' ? 'ج.م' : '£'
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
                        <p className="text-sm text-muted-foreground">{t("amount")}</p>
                        <p className="text-2xl font-bold">{currency}{fee.amount.toLocaleString()}</p>
                    </div>
                    <div className="text-right space-y-1">
                        <p className="text-sm text-muted-foreground">{t("dueDate") || "Due Date"}</p>
                        <p className="text-sm font-semibold">{format(new Date(fee.due_date), 'PPP')}</p>
                    </div>
                </div>

                {fee.paid_amount > 0 && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-medium">
                            <span className="text-green-600">{t("paid")}: {currency}{fee.paid_amount}</span>
                            <span className="text-muted-foreground">{t("remainingBalance")}: {currency}{fee.amount - fee.paid_amount}</span>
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
                        {t("payNow")}
                    </Button>
                ) : (
                    <Button variant="outline" className="w-full mt-4" disabled>
                        {fee.status === 'paid' ? t("completedPayment") : t("cancelledStatus")}
                    </Button>
                )}
            </CardFooter>
        </Card>
    )
}

export default function FeesPage() {
    const { t, dir } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)
    const [fees, setFees] = useState<Fee[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [selectedFee, setSelectedFee] = useState<Fee | null>(null)
    const [paymentMethod, setPaymentMethod] = useState<PaymentType | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)

    const currency = dir === 'rtl' ? 'ج.م' : '£'

    const fetchFees = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get('/fees/my-fees')
            if (res.data.success) {
                setFees(res.data.data)
            }
        } catch (error: any) {
            console.error("Failed to fetch fees", error)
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
                toast.success(t("redirectingToPayment"))
                window.location.href = res.data.data.paymentUrl
            }
        } catch (error) {
            toast.error(t("failedToInitiatePayment"))
        } finally {
            setIsProcessing(false)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">{t("paid")}</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">{t("pendingFees").split(' ')[0]}</Badge>
            case 'overdue': return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 font-bold uppercase text-[10px]">{t("overdueFees").split(' ')[0]}</Badge>
            case 'partial': return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">{t("partialFees").split(' ')[0]}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground font-medium">{t("loadingFinancialRecords")}</p>
            </div>
        )
    }

    const pendingFees = fees.filter(f => f.status !== 'paid' && f.status !== 'cancelled')
    const totalDue = pendingFees.reduce((acc, curr) => acc + (curr.amount - curr.paid_amount), 0)
    const isAdmin = (user as any)?.role === 'super_admin' || (user as any)?.role === 'admin'

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8" dir={dir}>
            {/* Admin Banner */}
            {isAdmin && (
                <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <Banknote className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <p className="font-semibold text-sm">{t("adminFeeManagement")}</p>
                            <p className="text-xs text-muted-foreground">{t("adminFeeManagementDesc")}</p>
                        </div>
                    </div>
                    <a href="/dashboard/fees/manage">
                        <Button size="sm" className="gap-2">
                            <Receipt className="w-4 h-4" />
                            {t("manageFees")}
                        </Button>
                    </a>
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight">{t("tuitionAndFees")}</h1>
                    <p className="text-muted-foreground text-lg">{t("manageSchoolPayments")}</p>
                </div>
                <div className="bg-primary/5 border border-primary/10 p-4 rounded-2xl flex items-center gap-6 shadow-sm">
                    <div className="space-y-0.5">
                        <p className="text-sm font-medium text-muted-foreground">{t("totalBalanceDue")}</p>
                        <p className="text-3xl font-bold text-primary">{currency}{totalDue.toLocaleString()}</p>
                    </div>
                    <div className="h-10 w-px bg-primary/20" />
                    <Button
                        size="lg"
                        className="rounded-xl shadow-lg shadow-primary/20"
                        disabled={totalDue <= 0}
                        onClick={() => setSelectedFee(pendingFees[0])}
                    >
                        {t("payOutstanding")}
                        <ArrowRight className="w-4 h-4 ms-2" />
                    </Button>
                </div>
            </div>

            <Tabs defaultValue="all" className="w-full">
                <TabsList className="bg-secondary/30 p-1 rounded-xl mb-6">
                    <TabsTrigger value="all" className="rounded-lg">{t("allRecords")}</TabsTrigger>
                    <TabsTrigger value="pending" className="rounded-lg">{t("pendingPayments")}</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-lg">{t("paymentHistory")}</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-6">
                    {fees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="pending" className="space-y-6">
                    {pendingFees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {pendingFees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="history" className="space-y-6">
                    {fees.filter(f => f.status === 'paid').length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.filter(f => f.status === 'paid').map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Payment Dialog */}
            <Dialog open={!!selectedFee} onOpenChange={(open) => !open && setSelectedFee(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("continueToPay")}</DialogTitle>
                        <DialogDescription>
                            {t("recordingPaymentFor")} <span className="font-semibold text-foreground uppercase">{selectedFee?.fee_type}</span>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                        <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">{t("totalBalanceDue")}:</span>
                            <span className="text-2xl font-bold text-primary">
                                {currency}{(selectedFee ? selectedFee.amount - selectedFee.paid_amount : 0).toLocaleString()}
                            </span>
                        </div>

                        <PaymentMethodSelector
                            selected={paymentMethod}
                            onSelect={setPaymentMethod}
                        />
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setSelectedFee(null)}>{t("cancel")}</Button>
                        <Button
                            className="bg-primary hover:bg-primary/90 px-8"
                            disabled={!paymentMethod || isProcessing}
                            onClick={handlePayment}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("processingPayment")}
                                </>
                            ) : t("continueToPay")}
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
