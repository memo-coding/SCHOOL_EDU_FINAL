"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams } from "next/navigation"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Activity } from "lucide-react"
import { FilterMenu, LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"
import api from "@/lib/axios"

interface LogEntry {
    _id: string
    date: string
    createdAt: string
    actor: string
    action: string
    target: string
    details: any
}

function formatLogDetails(details: any): string {
    if (!details) return '-';
    if (typeof details === 'string') return details;
    if (typeof details !== 'object') return String(details);
    const skipKeys = new Set(['_id', 'id', '__v', 'createdAt', 'updatedAt', 'created_by', 'org_id', 'file_url']);
    const entries = Object.entries(details)
        .filter(([k]) => !skipKeys.has(k) && !k.startsWith('_') && details[k] !== null && details[k] !== undefined && details[k] !== '')
        .map(([k, v]) => {
            if (typeof v === 'object') return `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? `[${v.length}]` : '{...}'}`;
            if (typeof v === 'boolean') return v ? k.replace(/_/g, ' ') : null;
            return `${k.replace(/_/g, ' ')}: ${v}`;
        })
        .filter(Boolean) as string[];
    return entries.slice(0, 5).join(', ') || '-';
}

const actionBadge = (action: string) => {
    const styles: Record<string, string> = {
        CREATE: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400",
        UPDATE: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
        DELETE: "bg-red-500/20 text-red-600 dark:text-red-400",
        LOGIN: "bg-violet-500/20 text-violet-600 dark:text-violet-400",
        LOGOUT: "bg-gray-500/20 text-gray-600 dark:text-gray-400",
    }
    return styles[action] || "bg-primary/10 text-primary"
}

export default function ActivitiesPage() {
    const { slug } = useParams()
    const [logs, setLogs] = useState<LogEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [type, setType] = useState("all")
    const [search, setSearch] = useState("")
    const [filterDate, setFilterDate] = useState("")
    const limit = 20

    const fetchLogs = useCallback(async () => {
        setLoading(true)
        try {
            const params: any = { page, limit }
            if (type !== "all") params.type = type
            if (search) params.search = search
            if (filterDate) {
                params.startDate = filterDate
                params.endDate = filterDate
            }
            const res = await api.get("/dashboard/activities", { params })
            const payload = res.data.data
            setLogs(payload?.activities || [])
            setTotalPages(payload?.pagination?.total_pages || 1)
        } catch { /* silent */ }
        setLoading(false)
    }, [page, type, search, filterDate])

    useEffect(() => { fetchLogs() }, [fetchLogs])

    useEffect(() => { setPage(1) }, [type, search, filterDate])

    return (
        <div className="p-6 space-y-6">
            <Card className="border-0 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl shadow-sm">
                <CardHeader className="pb-3">
                    <CardTitle className="text-xl flex items-center gap-2">
                        <Activity className="h-5 w-5 text-primary" />
                        System Activities
                    </CardTitle>
                    <CardDescription>Track all platform-wide actions, changes, and events.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
                            <div className="relative flex-1 min-w-[180px]">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Search target or actor..." className="pl-9 h-9 rounded-xl text-sm bg-background"
                                    value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
                            </div>
                            <FilterMenu label="Action" options={['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT']}
                                currentValue={type} onSelect={v => { setType(v || 'all'); setPage(1) }} className="w-36 h-9" />
                            <Input type="date" className="w-36 h-9 rounded-xl text-sm bg-background"
                                value={filterDate} onChange={e => { setFilterDate(e.target.value); setPage(1) }} />
                        </div>
                        <div className="rounded-2xl border border-border/40 overflow-hidden">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30">
                                            <TableHead className="text-xs font-semibold w-40">Date & Time</TableHead>
                                            <TableHead className="text-xs font-semibold">Actor</TableHead>
                                            <TableHead className="text-xs font-semibold w-24">Action</TableHead>
                                            <TableHead className="text-xs font-semibold">Target</TableHead>
                                            <TableHead className="text-xs font-semibold">Details</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow><TableCell colSpan={5} className="text-center py-12"><LoadingSpinner /></TableCell></TableRow>
                                        ) : logs.length === 0 ? (
                                            <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground text-sm">No activity logs found.</TableCell></TableRow>
                                        ) : (
                                            logs.map((log: any, i: number) => (
                                                <TableRow key={log._id || i} className="hover:bg-muted/20">
                                                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                                                        {new Date(log.date || log.createdAt).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell className="text-sm font-medium max-w-[160px] truncate" title={log.actor}>{log.actor || '-'}</TableCell>
                                                    <TableCell>
                                                        <span className={cn("inline-block px-2 py-0.5 rounded-md text-[11px] font-bold", actionBadge(log.action))}>
                                                            {log.action}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-sm max-w-[200px] truncate">{log.target || '-'}</TableCell>
                                                    <TableCell className="text-xs text-muted-foreground max-w-[250px] truncate">
                                                        {log.details ? formatLogDetails(log.details) : '-'}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-2 pt-2">
                                <Button variant="outline" size="sm" className="rounded-xl h-8 text-xs"
                                    disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button>
                                <span className="text-xs text-muted-foreground px-3">Page {page} of {totalPages}</span>
                                <Button variant="outline" size="sm" className="rounded-xl h-8 text-xs"
                                    disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
