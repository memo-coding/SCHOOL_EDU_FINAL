"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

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
    return (
        <Card className="col-span-3">
            <CardHeader>
                <CardTitle>Class Capacity</CardTitle>
                <CardDescription>Most populated classes</CardDescription>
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
                                        {cls.current_students}/{cls.capacity} students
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
