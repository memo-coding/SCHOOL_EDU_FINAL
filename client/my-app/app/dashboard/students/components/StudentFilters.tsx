"use client"

import { useState } from "react"
import { Search, X, ChevronDown, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "../../../../context/LanguageContext"
import { StudentFilters as FilterType } from "../../../../context/StudentContext"

interface StudentFiltersProps {
    search: string
    onSearchChange: (val: string) => void
    onSearchClear: () => void
    filters: FilterType
    onFilterChange: (updates: Partial<FilterType>) => void
    classes: any[]
    hasActiveFilters: boolean
    onReset: () => void
}

type FilterKey = 'academic_status' | 'fee_status' | 'class_id'

export function StudentFilters({
    search,
    onSearchChange,
    onSearchClear,
    filters,
    onFilterChange,
    classes,
    hasActiveFilters,
    onReset
}: StudentFiltersProps) {
    const { t, language } = useLanguage()
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        academic_status: "",
        fee_status: "",
        class_id: ""
    })

    const renderFilter = (key: FilterKey, label: string, options: { label: string, value: string }[]) => {
        const searchQuery = searchQueries[key]
        const filterKeyMap: Record<FilterKey, keyof FilterType> = {
            'academic_status': 'status',
            'fee_status': 'fees',
            'class_id': 'classId'
        }
        const stateKey = filterKeyMap[key]
        const currentValue = filters[stateKey]

        const setFilter = (val: string) => onFilterChange({ [stateKey]: val, page: 1 })

        const filteredOptions = options.filter(opt =>
            opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        )

        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between" title={(currentValue as string) || `Filter by ${label}`}>
                        <span className="truncate">{options.find(o => o.value === currentValue)?.label || label}</span>
                        <ChevronDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[200px] p-0" align="start">
                    <div className="p-2 border-b">
                        <Input
                            placeholder={`${t("search")} ${label}...`}
                            value={searchQuery}
                            onChange={(e) => setSearchQueries(prev => ({ ...prev, [key]: e.target.value }))}
                            className="h-8"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-[300px] overflow-y-auto p-1">
                        <DropdownMenuItem onSelect={() => setFilter("")}>
                            <div className="flex items-center w-full">
                                <span className="flex-1">All</span>
                                {currentValue === "" && <Check className="h-4 w-4 ml-2" />}
                            </div>
                        </DropdownMenuItem>
                        {filteredOptions.length === 0 && (
                            <div className="p-2 text-sm text-muted-foreground text-center">
                                No results
                            </div>
                        )}
                        {filteredOptions.map((opt) => (
                            <DropdownMenuItem key={opt.value} onSelect={() => setFilter(opt.value)}>
                                <div className="flex items-center w-full">
                                    <span className="flex-1 truncate">{opt.label}</span>
                                    {currentValue === opt.value && <Check className="h-4 w-4 ml-2" />}
                                </div>
                            </DropdownMenuItem>
                        ))}
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }

    return (
        <div className="flex flex-col gap-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 w-full">
                <div className="relative w-full">
                    <Input
                        placeholder={language === 'ar' ? 'البحث بالاسم أو الكود أو البريد...' : "Search by name, code, or email..."}
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pr-8 h-10"
                    />
                    {search && (
                        <button
                            onClick={onSearchClear}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {renderFilter('class_id', t("classes"), classes.map(c => ({
                    label: `${c.class_name} - ${c.grade}`,
                    value: c._id
                })))}

                {renderFilter('academic_status', t("status"), [
                    { label: language === 'ar' ? 'نشط' : "Active", value: "active" },
                    { label: language === 'ar' ? 'متخرج' : "Graduated", value: "graduated" },
                    { label: language === 'ar' ? 'موقوف' : "Suspended", value: "suspended" }
                ])}

                {renderFilter('fee_status', t("fees"), [
                    { label: language === 'ar' ? 'مدفوع' : "Paid", value: "paid" },
                    { label: language === 'ar' ? 'قيد الانتظار' : "Pending", value: "pending" },
                    { label: language === 'ar' ? 'متأخر' : "Overdue", value: "overdue" }
                ])}
            </div>

            {hasActiveFilters && (
                <div className="flex justify-start">
                    <Button variant="ghost" onClick={onReset} className="h-8 text-xs px-2">
                        {t("reset")}
                    </Button>
                </div>
            )}
        </div>
    )
}
