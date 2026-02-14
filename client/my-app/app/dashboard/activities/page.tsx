"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, Search, Filter, X, Check, AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { FilterMenu, LoadingSpinner } from "@/components/shared"

interface Activity {
    id: string
    type: string
    action: string
    target: any
    actor: string
    date: string
    details: any
    model?: string
}

function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value)
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value)
        }, delay)
        return () => {
            clearTimeout(handler)
        }
    }, [value, delay])
    return debouncedValue
}

export default function ActivitiesPage() {
    const [activities, setActivities] = useState<Activity[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [page, setPage] = useState(1)
    const limit = 20
    const [hasMore, setHasMore] = useState(false)
    const router = useRouter()

    // Filter state
    const [type, setType] = useState<string>("all")
    const [search, setSearch] = useState("")
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")
    const debouncedSearch = useDebounce(search, 500)

    useEffect(() => {
        const fetchActivities = async () => {
            setLoading(true)
            setError(null)
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                const queryParams = new URLSearchParams({
                    page: page.toString(),
                    limit: limit.toString(),
                })

                if (type !== "all") queryParams.append("type", type)
                if (debouncedSearch) queryParams.append("search", debouncedSearch)
                if (startDate) queryParams.append("startDate", startDate)
                if (endDate) queryParams.append("endDate", endDate)

                console.log(`[ActivitiesPage] Fetching:`, queryParams.toString())

                const response = await fetch(`/api/dashboard/activities?${queryParams.toString()}`, {
                    headers: { Authorization: `Bearer ${token}` },
                })

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}))
                    throw new Error(errorData.message || `Failed to fetch activities: ${response.status}`)
                }

                const result = await response.json()
                if (result.success && Array.isArray(result.data.activities)) {
                    setActivities(result.data.activities)
                    // If we got 'limit' items, assume there might be more (simple pagination check)
                    setHasMore(result.data.activities.length === limit)
                }
            } catch (err) {
                if (err instanceof Error) {
                    setError(err.message)
                } else {
                    setError("An unknown error occurred")
                }
            } finally {
                setLoading(false)
            }
        }

        fetchActivities()
    }, [page, router, type, debouncedSearch, startDate, endDate])

    // Reset to page 1 when filters change
    useEffect(() => {
        setPage(1)
    }, [type, debouncedSearch, startDate, endDate])

    const resetFilters = () => {
        setType("all")
        setSearch("")
        setStartDate("")
        setEndDate("")
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString()
    }

    const renderCellContent = (content: any, model?: string, action?: string) => {
        if (content === null || content === undefined) return ""
        if (typeof content === "string") return content
        if (typeof content === "object") {
            // Special handling for common fields if it's a known object
            if (content.name) return content.name
            if (content.title) return content.title

            if (model === 'Shift' || action?.includes('SHIFT')) {
                if (content.status && content.initial_cash !== undefined) {
                    return `Status: ${content.status}, Initial Cash: $${content.initial_cash}`
                }
                if (content.amount !== undefined && content.description) {
                    return `${content.description}: $${content.amount}`
                }
                if (content.expected_cash !== undefined) {
                    return `Expected: $${content.expected_cash}, Actual: $${content.actual_cash}, Diff: $${content.difference}`
                }
            }

            // General object formatting: exclude internal fields and format IDs/Dates
            const entries = Object.entries(content)
                .filter(([key]) => {
                    if (key.startsWith('_')) return false
                    if (['id', 'createdAt', 'updatedAt', 'v', '__v'].includes(key)) return false
                    if (key === 'employee_id' && content.employee_name) return false
                    return true
                })
                .slice(0, 5)

            if (entries.length > 0) {
                return entries.map(([key, value]) => {
                    let displayValue: any = value
                    if (typeof value === 'string') {
                        // Truncate IDs
                        if (/^[0-9a-fA-F]{24}$/.test(value)) displayValue = `ID: ${value.substring(0, 6)}...`
                        // Format dates
                        else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
                            displayValue = new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        }
                    }
                    return `${key.replace(/_/g, ' ').replace('employee ', '')}: ${typeof displayValue === 'object' ? '[Object]' : displayValue}`
                }).join(', ')
            }

            // Fallback to JSON stringify for other objects to avoid React crash
            try {
                return JSON.stringify(content)
            } catch (e) {
                return "[Object]"
            }
        }
        return String(content)
    }

    if (error) {
        return (
            <div className="p-4">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </div>
        )
    }

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">System Activities</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div className="space-y-2">
                    <Label htmlFor="search">Search</Label>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            id="search"
                            placeholder="Search actor or target..."
                            className="pl-8 h-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Activity Type</Label>
                    <FilterMenu
                        label="Type"
                        options={[
                            { label: "All Types", value: "all" },
                            { label: "Create", value: "CREATE" },
                            { label: "Update", value: "UPDATE" },
                            { label: "Delete", value: "DELETE" },
                            { label: "Enroll", value: "ENROLL" },
                            { label: "Payment", value: "RECORD_PAYMENT" },
                            { label: "Shifts", value: "SHIFT" }
                        ]}
                        currentValue={type}
                        onSelect={setType}
                        placeholder="Select type..."
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="start">Start Date</Label>
                    <Input
                        id="start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-9"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="end">End Date</Label>
                    <Input
                        id="end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-9"
                    />
                </div>
                <div className="flex gap-2">
                    {(type !== "all" || search || startDate || endDate) && (
                        <Button variant="ghost" onClick={resetFilters} className="h-9 flex-1">
                            <X className="mr-2 h-4 w-4" />
                            Reset
                        </Button>
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Activity Log</CardTitle>
                    <CardDescription>
                        A history of all key actions performed in the system.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="p-8 flex justify-center">
                            <LoadingSpinner text="Loading activities..." />
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date & Time</TableHead>
                                        <TableHead>Actor</TableHead>
                                        <TableHead>Action</TableHead>
                                        <TableHead>Target</TableHead>
                                        <TableHead>Details</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {activities.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center h-24">
                                                No activities found.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        activities.map((activity) => (
                                            <TableRow key={activity.id}>
                                                <TableCell>{formatDate(activity.date)}</TableCell>
                                                <TableCell className="font-medium">{activity.actor}</TableCell>
                                                <TableCell>{activity.action}</TableCell>
                                                <TableCell>{renderCellContent(activity.target, activity.model, activity.action)}</TableCell>
                                                <TableCell className="text-muted-foreground">{renderCellContent(activity.details, activity.model, activity.action)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>

                            <div className="mt-4 flex items-center justify-end space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1 || loading}
                                >
                                    Previous
                                </Button>
                                <span className="text-sm font-medium">Page {page}</span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => p + 1)}
                                    disabled={!hasMore || loading}
                                >
                                    Next
                                </Button>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
