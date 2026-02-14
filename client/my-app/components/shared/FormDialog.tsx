"use client";

import React from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface FormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    className?: string;
    maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
}

const maxWidthClasses = {
    sm: "sm:max-w-[425px]",
    md: "sm:max-w-[525px]",
    lg: "sm:max-w-[625px]",
    xl: "sm:max-w-[725px]",
    "2xl": "sm:max-w-[825px]",
};

export function FormDialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    className,
    maxWidth = "sm",
}: FormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn(maxWidthClasses[maxWidth], className)}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>
                {children}
            </DialogContent>
        </Dialog>
    );
}

export type { FormDialogProps };
