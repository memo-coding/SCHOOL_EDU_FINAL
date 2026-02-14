"use client";

import { memo } from "react";
import { Clock, MapPin, Trash2 } from "lucide-react";
import { ScheduleEntryData } from "./types";

interface ScheduleEntryProps {
    entry: ScheduleEntryData;
    isAuthorized: boolean;
    onDelete: (id: string) => void;
}

export const ScheduleEntry = memo(function ScheduleEntry({
    entry,
    isAuthorized,
    onDelete
}: ScheduleEntryProps) {
    return (
        <div className="h-full w-full bg-primary/10 border-l-4 border-primary rounded-lg p-3 space-y-2 relative group-hover:shadow-lg transition-transform duration-200 hover:-translate-y-1 dark:bg-primary/10">
            <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-primary truncate">
                    {entry.subject_id?.subject_name}
                </p>
                {isAuthorized && (
                    <button
                        onClick={() => onDelete(entry._id)}
                        className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}
            </div>
            <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium dark:text-muted-foreground/80">
                    <Clock className="h-3 w-3" />
                    {entry.start_time} - {entry.end_time}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium dark:text-muted-foreground/80">
                    <MapPin className="h-3 w-3" />
                    Room {entry.room || "N/A"}
                </div>
                <div className="pt-1 flex items-center gap-2">
                    <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-[8px] font-bold text-primary">
                        {entry.teacher_id?.user_id?.personal_info?.first_name?.charAt(0)}
                    </div>
                    <p className="text-[10px] font-semibold truncate dark:text-foreground/90">
                        {entry.teacher_id?.user_id?.personal_info?.first_name}{" "}
                        {entry.teacher_id?.user_id?.personal_info?.last_name}
                    </p>
                </div>
            </div>
        </div>
    );
});

ScheduleEntry.displayName = "ScheduleEntry";
