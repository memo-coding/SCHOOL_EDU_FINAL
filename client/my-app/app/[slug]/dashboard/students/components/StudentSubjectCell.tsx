"use client";

import React, { memo } from "react";
import { BookOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface StudentSubjectCellProps {
    student: any;
    subjects: any[] | undefined;
    isLoading: boolean;
    onFetchSubjects: (id: string) => void;
    onManageSubjects?: (student: any) => void;
}

export const StudentSubjectCell = memo(({
    student,
    subjects,
    isLoading,
    onFetchSubjects,
    onManageSubjects
}: StudentSubjectCellProps) => {
    return (
        <DropdownMenu onOpenChange={(open) => open && !subjects && onFetchSubjects(student._id)}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                    <span className="sr-only">Open subjects menu</span>
                    {isLoading ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground/60" />
                    ) : (
                        <BookOpen className="h-4 w-4" />
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[280px]">
                <DropdownMenuLabel>Enrolled Subjects</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isLoading ? (
                    <div className="p-2 text-sm text-center text-muted-foreground">Loading subjects...</div>
                ) : !subjects || !Array.isArray(subjects) || subjects.length === 0 ? (
                    <div className="p-2 text-sm text-center text-muted-foreground">No subjects enrolled</div>
                ) : (
                    subjects.map((sub: any, index: number) => (
                        <DropdownMenuItem key={index}>
                            <div className="flex flex-col gap-1 w-full">
                                <span className="font-medium text-sm">{sub?.subject_id?.subject_name || "Unknown Subject"}</span>
                                <span className="text-xs text-muted-foreground">
                                    {sub?.subject_id?.subject_code || "N/A"} • {sub?.subject_id?.credits || 0} credits
                                </span>
                            </div>
                        </DropdownMenuItem>
                    ))
                )}
                {onManageSubjects && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onManageSubjects(student); }}>
                            <Settings className="mr-2 h-4 w-4" /> Manage Subjects
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
});

StudentSubjectCell.displayName = "StudentSubjectCell";
