"use client";

import { memo } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScheduleEntryData } from "./types";

interface ScheduleCellProps {
    day: string;
    hour: string;
    entry: ScheduleEntryData | undefined;
    isAuthorized: boolean;
    onAddClick: (day: string, hour: string) => void;
    children?: React.ReactNode;
}

export const ScheduleCell = memo(function ScheduleCell({
    day,
    hour,
    entry,
    isAuthorized,
    onAddClick,
    children
}: ScheduleCellProps) {
    return (
        <div
            key={`${day}-${hour}`}
            className="p-2 border-r relative group transition-all hover:bg-primary/10 dark:border-border/50 dark:hover:bg-primary/5"
        >
            {entry ? (
                children
            ) : isAuthorized ? (
                <div className="h-full w-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
                        onClick={() => onAddClick(day, hour)}
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>
            ) : null}
        </div>
    );
});

ScheduleCell.displayName = "ScheduleCell";
