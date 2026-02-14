"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar as CalendarIcon } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { ScheduleEntry } from "./ScheduleEntry";
import { ScheduleCell } from "./ScheduleCell";
import { ScheduleEntryData, DAYS, HOURS } from "./types";

interface ScheduleGridProps {
    schedules: ScheduleEntryData[];
    selectedClass: string;
    classes: any[];
    isAuthorized: boolean;
    onDeleteEntry: (id: string) => void;
    onAddEntry: (day: string, hour: string) => void;
}

export function ScheduleGrid({
    schedules,
    selectedClass,
    classes,
    isAuthorized,
    onDeleteEntry,
    onAddEntry
}: ScheduleGridProps) {
    const { t } = useLanguage();

    const selectedClassName = classes.find((c: any) => c._id === selectedClass)?.class_name;

    return (
        <Card className="overflow-hidden border-none shadow-xl bg-card/60 backdrop-blur-md dark:bg-card/40 mx-auto">
            <CardHeader className="bg-primary/10 border-b dark:bg-primary/5">
                <CardTitle className="text-xl flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5 text-primary" />
                    {t("weeklyPlanner") || "Weekly Planner"}
                </CardTitle>
                <CardDescription className="dark:text-muted-foreground">
                    {selectedClassName} | {t("academicYear") || "Academic Year"} 2025/2026
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="w-full">
                    {/* Header Row */}
                    <div className="grid grid-cols-7 border-b bg-primary/10 dark:bg-primary/5">
                        <div className="p-4 border-r font-bold text-center text-xs uppercase tracking-wider text-muted-foreground">
                            {t("time") || "Time"}
                        </div>
                        {DAYS.map(day => (
                            <div
                                key={day}
                                className="p-4 border-r font-bold text-center text-xs uppercase tracking-wider text-muted-foreground"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Schedule Grid */}
                    <div className="divide-y dark:divide-border/50">
                        {HOURS.map(hour => (
                            <div key={hour} className="grid grid-cols-7 min-h-[120px]">
                                {/* Time Column */}
                                <div className="p-4 border-r bg-muted/10 flex items-center justify-center font-bold text-xs text-muted-foreground dark:bg-muted/5">
                                    {hour}
                                </div>

                                {/* Day Columns */}
                                {DAYS.map(day => {
                                    const entry = schedules.find(
                                        s => s.day === day && s.start_time === hour
                                    );

                                    return (
                                        <ScheduleCell
                                            key={`${day}-${hour}`}
                                            day={day}
                                            hour={hour}
                                            entry={entry}
                                            isAuthorized={isAuthorized}
                                            onAddClick={onAddEntry}
                                        >
                                            {entry && (
                                                <ScheduleEntry
                                                    entry={entry}
                                                    isAuthorized={isAuthorized}
                                                    onDelete={onDeleteEntry}
                                                />
                                            )}
                                        </ScheduleCell>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
