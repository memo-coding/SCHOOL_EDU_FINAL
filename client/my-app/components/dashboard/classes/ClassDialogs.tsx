import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ClassDialogsProps {
    isCreating: boolean
    setIsCreating: (val: boolean) => void
    editingClass: any | null
    setEditingClass: (val: any | null) => void
    deletingClassId: string | null
    setDeletingClassId: (val: string | null) => void
    formData: any
    setFormData: (val: any) => void
    selectedSubjectIds: Set<string>
    setSelectedSubjectIds: (val: Set<string>) => void
    allAvailableSubjects: any[]
    handleSaveCreate: () => void
    handleSaveUpdate: () => void
    handleConfirmDelete: () => void
}

export function ClassDialogs({
    isCreating,
    setIsCreating,
    editingClass,
    setEditingClass,
    deletingClassId,
    setDeletingClassId,
    formData,
    setFormData,
    selectedSubjectIds,
    setSelectedSubjectIds,
    allAvailableSubjects,
    handleSaveCreate,
    handleSaveUpdate,
    handleConfirmDelete
}: ClassDialogsProps) {
    return (
        <>
            {/* Create Dialog */}
            <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating(false)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create New Class</DialogTitle>
                        <DialogDescription>
                            Add a new class to the system.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_class_name">Class Name *</Label>
                            <Input
                                id="create_class_name"
                                value={formData.class_name || ""}
                                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                                placeholder="e.g., Grade 1 - Section A"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_grade">Grade *</Label>
                                <Input
                                    id="create_grade"
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={formData.grade || ""}
                                    onChange={(e) => setFormData({ ...formData, grade: parseInt(e.target.value) || 1 })}
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="create_section">Section *</Label>
                                <Input
                                    id="create_section"
                                    value={formData.section || ""}
                                    onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                                    placeholder="e.g., A"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_academic_year">Academic Year *</Label>
                                <Input
                                    id="create_academic_year"
                                    value={formData.academic_year || ""}
                                    onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                                    placeholder="e.g., 2024"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="create_capacity">Capacity *</Label>
                                <Input
                                    id="create_capacity"
                                    type="number"
                                    min="1"
                                    value={formData.capacity || ""}
                                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 30 })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create_room_number">Room Number</Label>
                            <Input
                                id="create_room_number"
                                value={formData.room_number || ""}
                                onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                                placeholder="e.g., 101"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>Assign Core Subjects</Label>
                            <div className="grid grid-cols-2 gap-2 p-3 border rounded-md max-h-[200px] overflow-y-auto bg-muted/20">
                                {allAvailableSubjects.map(subject => (
                                    <div key={subject._id} className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id={`subject-${subject._id}`}
                                            checked={selectedSubjectIds.has(subject._id)}
                                            onChange={(e) => {
                                                const next = new Set(selectedSubjectIds)
                                                if (e.target.checked) next.add(subject._id)
                                                else next.delete(subject._id)
                                                setSelectedSubjectIds(next)
                                            }}
                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <Label
                                            htmlFor={`subject-${subject._id}`}
                                            className="text-sm font-normal cursor-pointer"
                                        >
                                            {subject.subject_name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Select subjects to be automatically assigned to this class.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                        <Button onClick={handleSaveCreate}>Create Class</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Update Dialog */}
            <Dialog open={!!editingClass} onOpenChange={(open) => !open && setEditingClass(null)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update Class</DialogTitle>
                        <DialogDescription>
                            Make changes to the class here.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="class_name">Class Name</Label>
                            <Input
                                id="class_name"
                                value={formData.class_name || ""}
                                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit_grade">Grade</Label>
                                <Input
                                    id="edit_grade"
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={formData.grade || ""}
                                    onChange={(e) => setFormData({ ...formData, grade: parseInt(e.target.value) || 1 })}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="edit_section">Section</Label>
                                <Input
                                    id="edit_section"
                                    value={formData.section || ""}
                                    onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit_academic_year">Academic Year</Label>
                            <Input
                                id="edit_academic_year"
                                value={formData.academic_year || ""}
                                onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="capacity">Capacity</Label>
                                <Input
                                    id="capacity"
                                    type="number"
                                    min="1"
                                    value={formData.capacity || ""}
                                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 30 })}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="room_number">Room Number</Label>
                                <Input
                                    id="room_number"
                                    value={formData.room_number || ""}
                                    onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData.status || ""}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSaveUpdate}>Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Alert Dialog */}
            <AlertDialog open={!!deletingClassId} onOpenChange={(open) => !open && setDeletingClassId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the class.
                            Note: Classes with active students cannot be deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
