"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog } from "@/components/shared";
import {
    ScheduleFormData,
    ClassOption,
    SubjectOption,
    TeacherOption,
    DAYS,
    HOURS
} from "./types";

interface ScheduleEntryFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: (e: React.FormEvent) => void;
    form: ScheduleFormData;
    setForm: React.Dispatch<React.SetStateAction<ScheduleFormData>>;
    classes: ClassOption[];
    subjects: SubjectOption[];
    teachers: TeacherOption[];
    error?: string | null;
    isProcessing?: boolean;
}

const selectClassName = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary";
const optionClassName = "bg-background text-foreground";

export function ScheduleEntryForm({
    open,
    onOpenChange,
    onSubmit,
    form,
    setForm,
    classes,
    subjects,
    teachers,
    error,
    isProcessing = false,
}: ScheduleEntryFormProps) {
    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title="Add Schedule Entry"
        >
            {error && (
                <div className="bg-destructive/15 text-destructive p-3 rounded-md text-xs border border-destructive/20">
                    {error}
                </div>
            )}
            <form onSubmit={onSubmit} className="space-y-4 pt-4">
                {/* Class Select */}
                <div className="grid gap-2">
                    <Label>Class <span className="text-destructive">*</span></Label>
                    <select
                        className={selectClassName}
                        value={form.class_id}
                        onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                        required
                    >
                        <option value="" className={optionClassName}>Select Class</option>
                        {classes.map(c => (
                            <option key={c._id} value={c._id} className={optionClassName}>
                                {c.class_name} ({c.grade}-{c.section})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Subject Select */}
                <div className="grid gap-2">
                    <Label>Subject <span className="text-destructive">*</span></Label>
                    <select
                        className={selectClassName}
                        value={form.subject_id}
                        onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                        required
                    >
                        <option value="" className={optionClassName}>Select Subject</option>
                        {subjects.map(s => (
                            <option key={s._id} value={s._id} className={optionClassName}>
                                {s.subject_name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Teacher Select */}
                <div className="grid gap-2">
                    <Label>Teacher <span className="text-destructive">*</span></Label>
                    <select
                        className={selectClassName}
                        value={form.teacher_id}
                        onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                        required
                    >
                        <option value="" className={optionClassName}>Select Teacher</option>
                        {teachers.map(t => (
                            <option key={t._id} value={t._id} className={optionClassName}>
                                {t.user_id?.personal_info?.first_name} {t.user_id?.personal_info?.last_name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Day and Room */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label>Day <span className="text-destructive">*</span></Label>
                        <select
                            className={selectClassName}
                            value={form.day}
                            onChange={(e) => setForm({ ...form, day: e.target.value })}
                        >
                            {DAYS.map(d => (
                                <option key={d} value={d} className={optionClassName}>{d}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label>Room</Label>
                        <Input
                            value={form.room}
                            onChange={(e) => setForm({ ...form, room: e.target.value })}
                            placeholder="e.g. 101"
                        />
                    </div>
                </div>

                {/* Time Selection */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label>Start Time <span className="text-destructive">*</span></Label>
                        <select
                            className={selectClassName}
                            value={form.start_time}
                            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                        >
                            {HOURS.map(h => (
                                <option key={h} value={h} className={optionClassName}>{h}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label>End Time <span className="text-destructive">*</span></Label>
                        <select
                            className={selectClassName}
                            value={form.end_time}
                            onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                        >
                            {HOURS.map(h => (
                                <option key={h} value={h} className={optionClassName}>{h}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="submit"
                        disabled={isProcessing || !form.class_id || !form.subject_id || !form.teacher_id}
                    >
                        {isProcessing ? "Saving..." : "Save Entry"}
                    </Button>
                </DialogFooter>
            </form>
        </FormDialog>
    );
}
