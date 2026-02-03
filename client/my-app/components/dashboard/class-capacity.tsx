"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useLanguage } from "@/context/LanguageContext"

interface ClassCapacityProps {
    classes: {
        _id: string
        class_name: string
        section: string
        capacity: number
        current_students: number
    }[]
}

export function ClassCapacity({ classes }: ClassCapacityProps) {
    const { t } = useLanguage()
    return (
        <Card className="col-span-3">
            <CardHeader>
                <CardTitle>{t("classCapacity") || "Class Capacity"}</CardTitle>
                <CardDescription>{t("classCapacityDesc") || "Most populated classes"}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {classes.map((cls, index) => {
                        const occupancy = (cls.current_students / cls.capacity) * 100
                        const isFull = occupancy >= 100

                        return (
                            <div key={index} className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                    <div className="font-medium">
                                        {cls.class_name} - {cls.section}
                                    </div>
                                    <div className="text-muted-foreground">
                                        {cls.current_students}/{cls.capacity} {t("students") || "students"}
                                    </div>
                                </div>
                                <Progress
                                    value={occupancy}
                                    className={`h-2 ${isFull ? "bg-red-200" : ""}`}
                                    indicatorClassName={isFull ? "bg-red-500" : ""}
                                />
                            </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    )
}
