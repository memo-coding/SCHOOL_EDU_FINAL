"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterMenu } from "@/components/shared";
import { useLanguage } from "@/context/LanguageContext";
import { ClassOption } from "./types";

interface ScheduleHeaderProps {
    selectedClass: string;
    onClassChange: (classId: string) => void;
    classes: ClassOption[];
    isAuthorized: boolean;
    onAddClick: () => void;
    userRole?: string;
}

export function ScheduleHeader({
    selectedClass,
    onClassChange,
    classes,
    isAuthorized,
    onAddClick,
    userRole
}: ScheduleHeaderProps) {
    const { t } = useLanguage();

    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
            <div className="flex flex-col gap-1 min-w-0 flex-shrink">
                <h1 className="text-3xl font-bold tracking-tight truncate">{t("schedule")}</h1>
                <p className="text-muted-foreground break-words">
                    {t("scheduleDesc")}
                </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
                {/* Add Entry Button - Only for authorized users */}
                {isAuthorized && (
                    <Button size="sm" className="gap-2" onClick={onAddClick}>
                        <Plus className="h-4 w-4" />
                        Add Entry
                    </Button>
                )}

                {/* Class Filter - Hidden for students */}
                {userRole !== 'student' && (
                    <FilterMenu
                        label="Class"
                        options={classes.map(c => ({
                            label: `${c.class_name} (${c.grade}-${c.section})`,
                            value: c._id
                        }))}
                        currentValue={selectedClass}
                        onSelect={onClassChange}
                        className="w-[200px]"
                    />
                )}
            </div>
        </div>
    );
}
