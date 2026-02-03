"use client"

import React, { useState, useEffect } from "react"
import {
    PaymentElement,
    useStripe,
    useElements,
    Elements
} from "@stripe/react-stripe-js"
import { loadStripe } from "@stripe/stripe-js"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared"

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

interface CheckoutFormProps {
    clientSecret: string
    amount: number
    onSuccess: () => void
    onCancel: () => void
}

function CheckoutForm({ clientSecret, amount, onSuccess, onCancel }: CheckoutFormProps) {
    const stripe = useStripe()
    const elements = useElements()
    const [message, setMessage] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!stripe || !elements) {
            return
        }

        setIsLoading(true)

        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Return URL is required but for SPA we usually handle success in the same page
                // or via a dedicated success page. Here we'll handle it via the state.
                return_url: `${window.location.origin}/dashboard/fees/status`,
            },
            redirect: "if_required"
        })

        if (error) {
            if (error.type === "card_error" || error.type === "validation_error") {
                setMessage(error.message || "An error occurred.")
            } else {
                setMessage("An unexpected error occurred.")
            }
            toast.error(error.message || "Payment failed")
        } else if (paymentIntent && paymentIntent.status === "succeeded") {
            toast.success("Payment successful!")
            onSuccess()
        }

        setIsLoading(false)
    }

    return (
        <form id="payment-form" onSubmit={handleSubmit} className="space-y-6">
            <PaymentElement id="payment-element" />
            <div className="flex gap-4">
                <Button
                    disabled={isLoading || !stripe || !elements}
                    id="submit"
                    className="flex-1"
                >
                    {isLoading ? <LoadingSpinner size="sm" /> : `Pay $${amount}`}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={isLoading}
                >
                    Cancel
                </Button>
            </div>
            {message && <div id="payment-message" className="text-destructive text-sm mt-2">{message}</div>}
        </form>
    )
}

interface StripePaymentProps {
    clientSecret: string
    amount: number
    onSuccess: () => void
    onCancel: () => void
}

export function StripePayment({ clientSecret, amount, onSuccess, onCancel }: StripePaymentProps) {
    const options = {
        clientSecret,
        appearance: {
            theme: 'stripe' as const,
        },
    }

    return (
        <div className="max-w-md mx-auto p-4">
            <Elements stripe={stripePromise} options={options}>
                <CheckoutForm
                    clientSecret={clientSecret}
                    amount={amount}
                    onSuccess={onSuccess}
                    onCancel={onCancel}
                />
            </Elements>
        </div>
    )
}
