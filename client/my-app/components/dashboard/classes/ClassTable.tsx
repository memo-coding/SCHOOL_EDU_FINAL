import { useMemo } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Pencil, Trash } from "lucide-react"
import { StatusBadge } from "@/components/shared"

interface ClassTableProps {
    data: any[]
    onUpdate: (classItem: any) => void
    onDelete: (classId: string) => void
    isTeacher?: boolean
}

export function ClassTable({ data, onUpdate, onDelete, isTeacher }: ClassTableProps) {
    const columns: ColumnDef<any>[] = useMemo(() => {
        const baseColumns: ColumnDef<any>[] = [
            {
                accessorKey: "class_name",
                header: "Class Name",
                cell: ({ row }) => <div className="font-medium">{row.getValue("class_name")}</div>,
            },
            {
                accessorKey: "grade",
                header: "Grade",
            },
            {
                accessorKey: "section",
                header: "Section",
            },
            {
                accessorKey: "academic_year",
                header: "Academic Year",
            },
            {
                accessorKey: "current_students",
                header: "Students",
            },
            {
                accessorKey: "capacity",
                header: "Capacity",
            },
            {
                accessorKey: "room_number",
                header: "Room",
                cell: ({ row }) => <div>{row.getValue("room_number") || 'N/A'}</div>,
            },
            {
                accessorKey: "status",
                header: "Status",
                cell: ({ row }) => <StatusBadge status={row.getValue("status")} />,
            },
            {
                id: "actions",
                header: "Actions",
                cell: ({ row }) => (
                    <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => onUpdate(row.original)}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Update</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDelete(row.original._id)}>
                            <Trash className="h-4 w-4 text-red-500" />
                            <span className="sr-only">Delete</span>
                        </Button>
                    </div>
                ),
            }
        ];

        if (isTeacher) {
            return baseColumns.filter(col => col.id !== 'actions');
        }
        return baseColumns;
    }, [onUpdate, onDelete, isTeacher])

    return <DataTable columns={columns} data={data} />
}
