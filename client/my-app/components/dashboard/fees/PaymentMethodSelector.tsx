"use client"

import { useState } from "react"
import { CreditCard, Smartphone, Building2, Check, AlertCircle } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type PaymentType = 'paymob_card' | 'vodafone_cash' | 'fawry'

interface PaymentMethodSelectorProps {
    onSelect: (type: PaymentType) => void
    selected: PaymentType | null
}

const methods = [
    {
        id: 'paymob_card' as const,
        title: 'Credit / Debit Card',
        description: 'Visa, Mastercard, Meeza',
        icon: CreditCard,
        color: 'text-blue-500',
        bg: 'bg-blue-50'
    },
    {
        id: 'vodafone_cash' as const,
        title: 'Vodafone Cash',
        description: 'Mobile Wallet / Digital Wallet',
        icon: Smartphone,
        color: 'text-red-500',
        bg: 'bg-red-50'
    },
    {
        id: 'fawry' as const,
        title: 'Fawry',
        description: 'Pay at any Fawry retail outlet',
        icon: Building2,
        color: 'text-orange-500',
        bg: 'bg-orange-50'
    }
]

export function PaymentMethodSelector({ onSelect, selected }: PaymentMethodSelectorProps) {
    return (
        <div className="grid gap-4 py-4">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                Choose Payment Method
            </h4>
            <div className="grid gap-3">
                {methods.map((method) => {
                    const isSelected = selected === method.id
                    return (
                        <Card
                            key={method.id}
                            className={cn(
                                "relative flex items-center gap-4 p-4 cursor-pointer transition-all hover:border-primary/50 group",
                                isSelected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border"
                            )}
                            onClick={() => onSelect(method.id)}
                        >
                            <div className={cn(
                                "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                                method.bg,
                                method.color
                            )}>
                                <method.icon className="w-6 h-6" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h5 className="font-semibold text-base">{method.title}</h5>
                                    {isSelected && <Badge className="bg-primary text-primary-foreground text-[10px] h-4 py-0">Selected</Badge>}
                                </div>
                                <p className="text-sm text-muted-foreground truncate">{method.description}</p>
                            </div>
                            <div className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted group-hover:border-primary/30"
                            )}>
                                {isSelected && <Check className="w-3.5 h-3.5" />}
                            </div>
                        </Card>
                    )
                })}
            </div>

            {selected === 'vodafone_cash' && (
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3 text-blue-800 animate-in fade-in slide-in-from-top-2">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-sm">
                        You will be redirected to the secure wallet page. Please ensure you have sufficient balance in your mobile wallet.
                    </p>
                </div>
            )}

            {selected === 'fawry' && (
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl flex gap-3 text-orange-800 animate-in fade-in slide-in-from-top-2">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-sm">
                        A reference number will be generated. You can pay with this code at any Fawry retail point across Egypt.
                    </p>
                </div>
            )}
        </div>
    )
}
