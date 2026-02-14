"use client"

import { useState } from "react"
import { X, ChevronDown, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "../../../../context/LanguageContext"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { setFilters, resetFilters } from "@/store/slices/studentSlice"
import { FilterMenu } from "@/components/shared"

type FilterKey = 'academic_status' | 'fee_status' | 'class_id'

export function StudentFilters({
    search,
    onSearchChange,
    onSearchClear,
    classes,
}: {
    search: string
    onSearchChange: (val: string) => void
    onSearchClear: () => void
    classes: any[]
}) {
    const { t, language } = useLanguage()
    const dispatch = useAppDispatch()
    const { filters } = useAppSelector((state) => state.students)
    const hasActiveFilters = filters.status !== "" || filters.fees !== "" || filters.classId !== "" || filters.search !== ""

    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        academic_status: "",
        fee_status: "",
        class_id: ""
    })

    const onReset = () => {
        onSearchClear()
        dispatch(resetFilters())
    }

    const onFilterChange = (updates: any) => dispatch(setFilters(updates))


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

                <FilterMenu
                    label={t("classes")}
                    options={Array.isArray(classes) ? classes.map(c => ({
                        label: `${c.class_name} - ${c.grade}`,
                        value: c._id
                    })) : []}
                    currentValue={filters.classId}
                    onSelect={(val) => onFilterChange({ classId: val, page: 1 })}
                />

                <FilterMenu
                    label={t("status")}
                    options={[
                        { label: language === 'ar' ? 'نشط' : "Active", value: "active" },
                        { label: language === 'ar' ? 'متخرج' : "Graduated", value: "graduated" },
                        { label: language === 'ar' ? 'موقوف' : "Suspended", value: "suspended" }
                    ]}
                    currentValue={filters.status}
                    onSelect={(val) => onFilterChange({ status: val, page: 1 })}
                />

                <FilterMenu
                    label={t("fees")}
                    options={[
                        { label: language === 'ar' ? 'مدفوع' : "Paid", value: "paid" },
                        { label: language === 'ar' ? 'قيد الانتظار' : "Pending", value: "pending" },
                        { label: language === 'ar' ? 'متأخر' : "Overdue", value: "overdue" }
                    ]}
                    currentValue={filters.fees}
                    onSelect={(val) => onFilterChange({ fees: val, page: 1 })}
                />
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
