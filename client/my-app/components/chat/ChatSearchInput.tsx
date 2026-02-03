'use client';

import React, { memo, useState, useCallback, useDeferredValue, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface ChatSearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    debounceMs?: number;
}

/**
 * Memoized search input with optional debouncing
 */
export const ChatSearchInput = memo(function ChatSearchInput({
    value,
    onChange,
    placeholder = 'Search...',
    className,
    debounceMs = 300,
}: ChatSearchInputProps) {
    const [localValue, setLocalValue] = useState(value);

    // Debounce the onChange callback
    useEffect(() => {
        const timer = setTimeout(() => {
            if (localValue !== value) {
                onChange(localValue);
            }
        }, debounceMs);

        return () => clearTimeout(timer);
    }, [localValue, value, onChange, debounceMs]);

    // Sync external value changes
    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setLocalValue(e.target.value);
    }, []);

    return (
        <div className={cn('relative group', className)}>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10 group-focus-within:text-primary transition-colors" />
            <Input
                placeholder={placeholder}
                className="pl-12 bg-accent/30 border-none h-11 rounded-2xl focus-visible:ring-1 focus-visible:ring-primary shadow-inner"
                value={localValue}
                onChange={handleChange}
            />
        </div>
    );
});

ChatSearchInput.displayName = 'ChatSearchInput';
