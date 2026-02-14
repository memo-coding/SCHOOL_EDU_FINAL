"use client"

import { Textarea } from "@/components/ui/textarea"
import { useLanguage } from "../../../../context/LanguageContext"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

interface DeleteStudentDialogProps {
    isOpen: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: () => void
    isAdmin?: boolean
    reason?: string
    onReasonChange?: (val: string) => void
    loading?: boolean
}

export function DeleteStudentDialog({
    isOpen,
    onOpenChange,
    onConfirm,
    isAdmin,
    reason,
    onReasonChange,
    loading
}: DeleteStudentDialogProps) {
    const { t } = useLanguage()

    return (
        <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{isAdmin ? t("requestDeletion") || "Request Deletion" : t("confirmDeletion") || "Are you absolutely sure?"}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {isAdmin
                            ? t("deletionRequestWarning") || "This will request the Super Admin to delete this student. Please provide a reason."
                            : t("permanentlyDeleteWarning") || "This action cannot be undone. This will permanently delete the student account."}
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {isAdmin && (
                    <div className="py-4">
                        <Textarea
                            placeholder={t("deletionReasonPlaceholder") || "Write the reason for deletion..."}
                            value={reason}
                            onChange={(e) => onReasonChange?.(e.target.value)}
                            className="min-h-[100px]"
                        />
                    </div>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={loading}>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                        asChild
                    >
                        <Button
                            onClick={onConfirm}
                            className="bg-red-600 hover:bg-red-700"
                            loading={loading}
                            disabled={isAdmin && !reason?.trim()}
                        >
                            {isAdmin ? t("submitRequest") || "Submit Request" : t("delete")}
                        </Button>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
