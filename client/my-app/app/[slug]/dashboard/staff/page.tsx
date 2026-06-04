"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useLanguage } from "@/context/LanguageContext"
import { Users, CalendarCheck, Banknote, Plus, LayoutDashboard, Building2, Briefcase } from "lucide-react"
import { Button } from "@/components/ui/button"

import { StaffList } from "@/components/dashboard/staff/StaffList"
import { StaffAttendance } from "@/components/dashboard/staff/StaffAttendance"
import { StaffPayroll } from "@/components/dashboard/staff/StaffPayroll"
import { StaffStats } from "@/components/dashboard/staff/StaffStats"
import { StaffForm } from "@/components/dashboard/staff/StaffForm"
import { StaffDepartments } from "@/components/dashboard/staff/StaffDepartments"
import { StaffJobTitles } from "@/components/dashboard/staff/StaffJobTitles"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useAppSelector } from "@/store/hooks"
import { ROLES } from "@/config/constants"

export default function StaffPage() {
    const { t, dir } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)
    const isAdminOnly = user?.role === "admin"
    const [activeTab, setActiveTab] = useState(isAdminOnly ? "attendance" : "overview")
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

    return (
        <div className="container mx-auto py-8 px-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("staff")}</h1>
                    <p className="text-muted-foreground mt-2">
                        {t("manageEmployeeDataAttendanceAndPayroll")}
                    </p>
                </div>
                {!isAdminOnly && (
                    <div className="flex gap-2">
                        <Button className="gap-2" onClick={() => setIsAddDialogOpen(true)}>
                            <Plus className="w-4 h-4" />
                            {t("addEmployee")}
                        </Button>
                    </div>
                )}
            </div>



            <Tabs defaultValue={activeTab} value={activeTab} className="w-full" dir={dir} onValueChange={setActiveTab}>
                {isAdminOnly ? (
                    <TabsList className="grid w-full grid-cols-1 mb-8">
                        <TabsTrigger value="attendance" className="gap-2">
                            <CalendarCheck className="w-4 h-4" />
                            {t("staffAttendance")}
                        </TabsTrigger>
                    </TabsList>
                ) : (
                    <TabsList className="grid w-full grid-cols-6 mb-8">
                        <TabsTrigger value="overview" className="gap-2">
                            <LayoutDashboard className="w-4 h-4" />
                            {t("overview") || "Overview"}
                        </TabsTrigger>
                        <TabsTrigger value="list" className="gap-2">
                            <Users className="w-4 h-4" />
                            {t("staffList")}
                        </TabsTrigger>
                        <TabsTrigger value="departments" className="gap-2">
                            <Building2 className="w-4 h-4" />
                            {t("departments") || "Departments"}
                        </TabsTrigger>
                        <TabsTrigger value="job-titles" className="gap-2">
                            <Briefcase className="w-4 h-4" />
                            {t("jobTitles") || "Job Titles"}
                        </TabsTrigger>
                        <TabsTrigger value="attendance" className="gap-2">
                            <CalendarCheck className="w-4 h-4" />
                            {t("staffAttendance")}
                        </TabsTrigger>
                        <TabsTrigger value="payroll" className="gap-2">
                            <Banknote className="w-4 h-4" />
                            {t("payroll")}
                        </TabsTrigger>
                    </TabsList>
                )}

                <TabsContent value="overview">
                    <StaffStats />
                </TabsContent>

                <TabsContent value="list">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("staffList")}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StaffList />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="departments">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("departments") || "Departments"}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StaffDepartments />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="job-titles">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("jobTitles") || "Job Titles"}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StaffJobTitles />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="attendance">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("staffAttendance")}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StaffAttendance />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="payroll">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("payroll")}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StaffPayroll />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs >

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{t("addEmployee")}</DialogTitle>
                    </DialogHeader>
                    <StaffForm
                        onSuccess={() => {
                            setIsAddDialogOpen(false)
                            // We might need to refresh the list if we are on the list tab
                            // But since StaffList has its own fetch, it will fetch on mount.
                            // If we already have StaffList mounted, we might need a way to trigger refresh.
                            window.location.reload() // Simple way to refresh all components
                        }}
                        onCancel={() => setIsAddDialogOpen(false)}
                    />
                </DialogContent>
            </Dialog>
        </div >
    )
}
