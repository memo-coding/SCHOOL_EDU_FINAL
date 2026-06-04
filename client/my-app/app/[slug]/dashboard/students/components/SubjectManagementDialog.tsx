"use client"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface Subject {
    _id: string
    subject_name: string
    subject_code: string
    credits: number
}

interface SubjectManagementDialogProps {
    isOpen: boolean
    onOpenChange: (open: boolean) => void
    studentName?: string
    availableSubjects: Subject[]
    selectedSubjectIds: Set<string>
    onSubjectToggle: (subjectId: string, checked: boolean) => void
    onSave: () => void
    isLoading: boolean
    isSaving: boolean
}

export function SubjectManagementDialog({
    isOpen,
    onOpenChange,
    studentName,
    availableSubjects,
    selectedSubjectIds,
    onSubjectToggle,
    onSave,
    isLoading,
    isSaving
}: SubjectManagementDialogProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto font-sans">
                <DialogHeader>
                    <DialogTitle>Manage Subjects for {studentName}</DialogTitle>
                    <DialogDescription>
                        Select the subjects this student should be enrolled in.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4">
                    {isLoading ? (
                        <div className="flex justify-center p-4">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground/60" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {availableSubjects.map((subject) => {
                                const isSelected = selectedSubjectIds.has(subject._id)
                                return (
                                    <div
                                        key={subject._id}
                                        className={`flex items-start space-x-3 p-3 border rounded-md transition-colors ${isSelected ? 'bg-muted/50 border-primary/50' : 'hover:bg-muted/30'}`}
                                    >
                                        <input
                                            type="checkbox"
                                            id={`subject-${subject._id}`}
                                            className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-primary"
                                            checked={isSelected}
                                            onChange={(e) => onSubjectToggle(subject._id, e.target.checked)}
                                            disabled={isSaving}
                                        />
                                        <div className="grid gap-1.5 leading-none">
                                            <label
                                                htmlFor={`subject-${subject._id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                            >
                                                {subject.subject_name}
                                            </label>
                                            <p className="text-xs text-muted-foreground">
                                                {subject.subject_code} • {subject.credits} credits
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                            {availableSubjects.length === 0 && (
                                <div className="col-span-full text-center py-8 text-muted-foreground">
                                    No subjects available in the system.
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
                        Cancel
                    </Button>
                    <Button onClick={onSave} disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
