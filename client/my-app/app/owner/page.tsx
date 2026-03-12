"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/shared"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    Users,
    School,
    CreditCard,
    Activity,
    Plus,
    ArrowUpRight,
    TrendingUp
} from "lucide-react"

export default function OwnerDashboardPage() {
    const router = useRouter()
    const { user, token, initialized } = useAppSelector((state) => state.auth)
    const [stats, setStats] = useState<any>(null)
    const [organizations, setOrganizations] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState<string | null>(null)

    useEffect(() => {
        if (!initialized) return
        if (!token || user?.role !== 'system_owner') {
            router.push("/dashboard")
            return
        }

        const fetchData = async () => {
            try {
                const [statsRes, orgsRes] = await Promise.all([
                    api.get("/organizations/global-stats"),
                    api.get("/organizations?limit=100")
                ])
                if (statsRes.data.success) {
                    setStats(statsRes.data.data)
                }
                if (orgsRes.data.success) {
                    setOrganizations(orgsRes.data.data.organizations)
                }
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [initialized, token, user, router])

    const handleUpdatePlan = async (orgId: string, newPlan: string) => {
        setUpdating(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}`, { subscription_plan: newPlan })
            if (res.data.success) {
                setOrganizations(prev => prev.map(org => org._id === orgId ? { ...org, subscription_plan: newPlan } : org))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setUpdating(null)
        }
    }

    const handleUpdateStatus = async (orgId: string, newStatus: string) => {
        setUpdating(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}`, { status: newStatus })
            if (res.data.success) {
                setOrganizations(prev => prev.map(org => org._id === orgId ? { ...org, status: newStatus } : org))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setUpdating(null)
        }
    }

    if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>

    return (
        <div className="p-8 space-y-8 bg-background">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight">SaaS Owner Dashboard</h1>
                    <p className="text-muted-foreground mt-2">Oversee all organizations and platform growth.</p>
                </div>
                <Button className="gap-2">
                    <Plus className="h-4 w-4" /> New Feature Release
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-primary/5 border-primary/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">Total Organizations</CardTitle>
                        <School className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.totalOrgs || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            <span className="text-emerald-500 font-medium">+12%</span> from last month
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">Total Active Users</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.totalUsers || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Across all schools and centers
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">Gross MRR</CardTitle>
                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">$12,450</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            <span className="text-emerald-500 font-medium">+8%</span> growth in revenue
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-medium">Platform Health</CardTitle>
                        <Activity className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-emerald-500">99.9%</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            All systems operational
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-primary" />
                            User Growth
                        </CardTitle>
                        <CardDescription>Visual tracker for new signups across the platform.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px] flex items-center justify-center bg-secondary/20 rounded-md border border-dashed m-4 mt-0">
                        <p className="text-muted-foreground">Chart: Platform Adoption Metrics</p>
                    </CardContent>
                </Card>

                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Recent Organizations</CardTitle>
                        <CardDescription>Last 5 organizations to join the platform.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {(stats?.recentOrgs || []).map((org: any) => (
                                <div key={org._id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-secondary-foreground">
                                            {org.name[0]}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium leading-none">{org.name}</p>
                                            <p className="text-xs text-muted-foreground mt-1">/{org.slug}</p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => router.push(`/${org.slug}`)}>
                                        <ArrowUpRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
                <Card className="md:col-span-2 lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Organization Management</CardTitle>
                        <CardDescription>Full list of schools and education centers on the platform.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="relative w-full overflow-auto">
                            <table className="w-full caption-bottom text-sm">
                                <thead className="[&_tr]:border-b">
                                    <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                        <th className="h-12 px-4 text-left align-middle font-medium">Name</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium">Slug</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium">Plan</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium">Status</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="[&_tr:last-child]:border-0">
                                    {organizations.map((org: any) => (
                                        <tr key={org._id} className="border-b transition-colors hover:bg-muted/50">
                                            <td className="p-4 align-middle font-medium">
                                                {org.name}
                                                <div className="text-xs text-muted-foreground md:hidden">/{org.slug}</div>
                                            </td>
                                            <td className="p-4 align-middle text-muted-foreground hidden md:table-cell">/{org.slug}</td>
                                            <td className="p-4 align-middle">
                                                <select
                                                    value={org.subscription_plan || 'free'}
                                                    onChange={(e) => handleUpdatePlan(org._id, e.target.value)}
                                                    disabled={updating === org._id}
                                                    className="bg-transparent text-sm focus:outline-none border rounded px-1"
                                                >
                                                    <option value="free">Free</option>
                                                    <option value="basic">Basic</option>
                                                    <option value="premium">Premium</option>
                                                    <option value="unlimited">Unlimited</option>
                                                </select>
                                            </td>
                                            <td className="p-4 align-middle">
                                                <select
                                                    value={org.status || 'active'}
                                                    onChange={(e) => handleUpdateStatus(org._id, e.target.value)}
                                                    disabled={updating === org._id}
                                                    className={cn(
                                                        "bg-transparent text-sm focus:outline-none border rounded px-1",
                                                        org.status === 'active' ? "text-emerald-600 font-medium" : "text-amber-600 font-medium"
                                                    )}
                                                >
                                                    <option value="active">Active</option>
                                                    <option value="suspended">Suspended</option>
                                                    <option value="cancelled">Cancelled</option>
                                                </select>
                                            </td>
                                            <td className="p-4 align-middle">
                                                <div className="flex items-center gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => router.push(`/${org.slug}`)}>
                                                        <ArrowUpRight className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
