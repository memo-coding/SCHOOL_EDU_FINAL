"use client";

import React, { useState, memo } from "react";
import { ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FilterOption {
    label: string;
    value: string;
}

interface FilterMenuProps {
    label: string;
    options: (string | FilterOption)[];
    currentValue: string;
    onSelect: (value: string) => void;
    className?: string;
    placeholder?: string;
}

export const FilterMenu = memo(({
    label,
    options,
    currentValue,
    onSelect,
    className,
    placeholder
}: FilterMenuProps) => {
    const [searchQuery, setSearchQuery] = useState("");

    const normalizedOptions: FilterOption[] = options.map(opt =>
        typeof opt === "string" ? { label: opt, value: opt } : opt
    );

    const filteredOptions = normalizedOptions.filter(opt =>
        opt.label.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 50);

    const currentOption = normalizedOptions.find(opt => opt.value === currentValue);

    return (
        <DropdownMenu onOpenChange={(open) => !open && setSearchQuery("")}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className={cn("w-full justify-between h-9 px-3", className)}
                    title={currentOption?.label || `Filter by ${label}`}
                >
                    <span className="truncate text-xs font-medium">
                        {currentOption?.label || label}
                    </span>
                    <ChevronDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[200px] p-0" align="start">
                <div className="p-2 border-b">
                    <Input
                        placeholder={placeholder || `Search ${label}...`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-8 text-xs"
                        autoFocus
                    />
                </div>
                <div className="max-h-[300px] overflow-y-auto p-1">
                    <DropdownMenuItem onSelect={() => onSelect("")} className="text-xs">
                        <div className="flex items-center w-full">
                            <span className="flex-1 font-medium">All {label}s</span>
                            {!currentValue && <Check className="h-3.5 w-3.5 ml-2" />}
                        </div>
                    </DropdownMenuItem>
                    {filteredOptions.length === 0 && searchQuery && (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                            No results
                        </div>
                    )}
                    {filteredOptions.map((opt) => (
                        <DropdownMenuItem key={opt.value} onSelect={() => onSelect(opt.value)} className="text-xs">
                            <div className="flex items-center w-full">
                                <span className="flex-1 truncate">{opt.label}</span>
                                {currentValue === opt.value && <Check className="h-3.5 w-3.5 ml-2" />}
                            </div>
                        </DropdownMenuItem>
                    ))}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
});

FilterMenu.displayName = "FilterMenu";
