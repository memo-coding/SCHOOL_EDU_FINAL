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
                "flex items-center justify-center rounded-full bg-destructive text-[10px] font-extrabold text-white shadow-sm",
                dot ? "h-2 w-2 min-w-0 p-0" : "min-w-[20px] h-[20px] px-1.5",
                className
            )}
        >
            {!dot && count && count > 99 ? "99+" : !dot && count}
        </span>
    );
}
