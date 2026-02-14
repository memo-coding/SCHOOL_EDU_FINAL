import { Button } from "@/components/ui/button"
import { FilterMenu } from "@/components/shared"

export type ClassFilterKey = 'grade' | 'section' | 'academic_year' | 'status'

interface ClassFiltersProps {
    filters: Record<ClassFilterKey, string>
    filterOptions: {
        grade: string[]
        section: string[]
        academic_year: string[]
        status: string[]
    }
    onFilterChange: (key: ClassFilterKey, value: string) => void
    onReset: () => void
}

export function ClassFilters({ filters, filterOptions, onFilterChange, onReset }: ClassFiltersProps) {
    const hasActiveFilters = Object.values(filters).some(Boolean)

    return (
        <div className="space-y-4 mb-4">
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2">
                <FilterMenu
                    label="Grade"
                    options={filterOptions.grade}
                    currentValue={filters.grade}
                    onSelect={(val: string) => onFilterChange('grade', val)}
                />
                <FilterMenu
                    label="Section"
                    options={filterOptions.section}
                    currentValue={filters.section}
                    onSelect={(val: string) => onFilterChange('section', val)}
                />
                <FilterMenu
                    label="Academic Year"
                    options={filterOptions.academic_year}
                    currentValue={filters.academic_year}
                    onSelect={(val: string) => onFilterChange('academic_year', val)}
                />
                <FilterMenu
                    label="Status"
                    options={filterOptions.status}
                    currentValue={filters.status}
                    onSelect={(val: string) => onFilterChange('status', val)}
                />
            </div>

            {hasActiveFilters && (
                <div>
                    <Button
                        variant="ghost"
                        onClick={onReset}
                        className="h-8"
                    >
                        Reset All Filters
                    </Button>
                </div>
            )}
        </div>
    )
}
