import { cn } from "@/lib/utils";

interface NotificationBadgeProps {
    count?: number;
    dot?: boolean;
    className?: string;
}

export function NotificationBadge({ count, dot, className }: NotificationBadgeProps) {
    if (!dot && (count === undefined || count <= 0)) return null;

    return (
        <span
            className={cn(
                "flex items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground",
                dot ? "h-2 w-2 min-w-0 p-0" : "min-w-[18px] h-[18px] px-1",
                className
            )}
        >
            {!dot && count && count > 99 ? "99+" : !dot && count}
        </span>
    );
}
