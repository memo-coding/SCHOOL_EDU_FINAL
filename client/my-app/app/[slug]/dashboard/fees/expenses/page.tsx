"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Plus, Search, Receipt, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared"

const EXPENSE_TYPES = ['supplies', 'activities', 'uniform', 'books', 'transportation', 'medical', 'other']

interface StudentExpense {
  _id: string
  student_id: {
    _id: string
    student_code: string
    user_id?: {
      personal_info?: {
        first_name: string
        last_name: string
      }
    }
  }
  expense_type: string
  amount: number
  description?: string
  date: string
  status: 'pending' | 'paid' | 'cancelled'
  paid_amount: number
  notes?: string
  createdAt: string
}

export default function StudentExpensesPage() {
  const { t, language } = useLanguage()
  const { user } = useAppSelector((state) => state.auth)
  const [expenses, setExpenses] = useState<StudentExpense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [summary, setSummary] = useState<{ _id: string; total: number; count: number }[]>([])
  const [pagination, setPagination] = useState({ current_page: 1, total_pages: 1, total_records: 0 })

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [formData, setFormData] = useState({
    student_id: "", student_code: "", expense_type: "", amount: 0, description: "", notes: ""
  })
  const [saving, setSaving] = useState(false)

  const fetchExpenses = useCallback(async (page = 1) => {
    try {
      setIsLoading(true)
      const params: Record<string, string> = { page: String(page), limit: "20" }
      if (statusFilter) params.status = statusFilter
      if (typeFilter) params.expense_type = typeFilter
      if (search) params.student_id = search

      const res = await api.get("/student-expenses", { params })
      if (res.data.success) {
        setExpenses(res.data.data.expenses)
        setSummary(res.data.data.summary || [])
        setPagination(res.data.data.pagination)
      }
    } catch (error) {
      console.error("Failed to fetch expenses", error)
    } finally {
      setIsLoading(false)
    }
  }, [statusFilter, typeFilter, search])

  useEffect(() => { fetchExpenses() }, [fetchExpenses])

  const handleCreate = useCallback(async () => {
    if (!formData.student_id || !formData.student_code || !formData.expense_type || !formData.amount) {
      toast.error(language === 'ar' ? 'يرجى ملء جميع الحقول المطلوبة' : 'Please fill all required fields')
      return
    }
    setSaving(true)
    try {
      const res = await api.post("/student-expenses", {
        student_id: formData.student_id,
        expense_type: formData.expense_type,
        amount: formData.amount,
        description: formData.description,
        notes: formData.notes
      })
      if (res.data.success) {
        toast.success(language === 'ar' ? 'تم إضافة المصروف' : 'Expense created')
        setIsCreateOpen(false)
        setFormData({ student_id: "", student_code: "", expense_type: "", amount: 0, description: "", notes: "" })
        fetchExpenses()
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to create expense")
    } finally {
      setSaving(false)
    }
  }, [formData, fetchExpenses, language])

  const handleUpdateStatus = useCallback(async (id: string, newStatus: string) => {
    try {
      const res = await api.put(`/student-expenses/${id}`, { status: newStatus })
      if (res.data.success) {
        toast.success(language === 'ar' ? 'تم تحديث الحالة' : 'Status updated')
        fetchExpenses()
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to update")
    }
  }, [fetchExpenses, language])

  const handleDelete = useCallback(async (id: string) => {
    try {
      const res = await api.delete(`/student-expenses/${id}`)
      if (res.data.success) {
        toast.success(language === 'ar' ? 'تم الحذف' : 'Deleted')
        fetchExpenses()
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to delete")
    }
  }, [fetchExpenses, language])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge className="bg-green-500/10 text-green-500 dark:text-green-400">{language === 'ar' ? 'مدفوع' : 'Paid'}</Badge>
      case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-500 dark:text-yellow-400">{language === 'ar' ? 'معلق' : 'Pending'}</Badge>
      case 'cancelled': return <Badge variant="outline">{language === 'ar' ? 'ملغي' : 'Cancelled'}</Badge>
      default: return <Badge variant="outline">{status}</Badge>
    }
  }

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      supplies: language === 'ar' ? 'مستلزمات' : 'Supplies',
      activities: language === 'ar' ? 'أنشطة' : 'Activities',
      uniform: language === 'ar' ? 'زي مدرسي' : 'Uniform',
      books: language === 'ar' ? 'كتب' : 'Books',
      transportation: language === 'ar' ? 'مواصلات' : 'Transportation',
      medical: language === 'ar' ? 'طبي' : 'Medical',
      other: language === 'ar' ? 'أخرى' : 'Other'
    }
    return labels[type] || type
  }

  const studentName = (exp: StudentExpense) =>
    exp.student_id?.user_id?.personal_info
      ? `${exp.student_id.user_id.personal_info.first_name} ${exp.student_id.user_id.personal_info.last_name || ''}`
      : exp.student_id?.student_code || 'Unknown'

  return (
    <div className="p-6 font-sans" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">{language === 'ar' ? 'مصروفات الطلاب' : 'Student Expenses'}</h1>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {language === 'ar' ? 'إضافة مصروف' : 'Add Expense'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {['pending', 'paid', 'cancelled'].map(status => {
          const s = summary.find(x => x._id === status)
          return (
            <Card key={status}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  {status === 'pending' ? (language === 'ar' ? 'معلق' : 'Pending') :
                   status === 'paid' ? (language === 'ar' ? 'مدفوع' : 'Paid') :
                   (language === 'ar' ? 'ملغي' : 'Cancelled')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{s ? `${s.total.toLocaleString()}` : '0'}</div>
                <p className="text-xs text-muted-foreground">{s ? `${s.count} ${language === 'ar' ? 'مصروف' : 'expenses'}` : `0 ${language === 'ar' ? 'مصروف' : 'expenses'}`}</p>
              </CardContent>
            </Card>
          )
        })}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">{language === 'ar' ? 'الإجمالي' : 'Total'}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.reduce((sum, s) => sum + s.total, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">{pagination.total_records} {language === 'ar' ? 'مصروف' : 'total expenses'}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={language === 'ar' ? 'بحث بكود الطالب...' : 'Search by student code...'}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-48"
          />
        </div>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder={language === 'ar' ? 'الحالة' : 'Status'} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === 'ar' ? 'الكل' : 'All'}</SelectItem>
            <SelectItem value="pending">{language === 'ar' ? 'معلق' : 'Pending'}</SelectItem>
            <SelectItem value="paid">{language === 'ar' ? 'مدفوع' : 'Paid'}</SelectItem>
            <SelectItem value="cancelled">{language === 'ar' ? 'ملغي' : 'Cancelled'}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={v => setTypeFilter(v)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder={language === 'ar' ? 'النوع' : 'Type'} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === 'ar' ? 'الكل' : 'All'}</SelectItem>
            {EXPENSE_TYPES.map(t => (
              <SelectItem key={t} value={t}>{getTypeLabel(t)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{language === 'ar' ? 'الطالب' : 'Student'}</TableHead>
              <TableHead>{language === 'ar' ? 'النوع' : 'Type'}</TableHead>
              <TableHead>{language === 'ar' ? 'المبلغ' : 'Amount'}</TableHead>
              <TableHead>{language === 'ar' ? 'المدفوع' : 'Paid'}</TableHead>
              <TableHead>{language === 'ar' ? 'التاريخ' : 'Date'}</TableHead>
              <TableHead>{language === 'ar' ? 'الوصف' : 'Description'}</TableHead>
              <TableHead>{language === 'ar' ? 'الحالة' : 'Status'}</TableHead>
              <TableHead className="text-right">{language === 'ar' ? 'إجراءات' : 'Actions'}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8"><LoadingSpinner /></TableCell>
              </TableRow>
            ) : expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  {language === 'ar' ? 'لا توجد مصروفات' : 'No expenses found'}
                </TableCell>
              </TableRow>
            ) : (
              expenses.map(exp => (
                <TableRow key={exp._id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{studentName(exp)}</span>
                      <span className="text-xs text-muted-foreground">{exp.student_id?.student_code}</span>
                    </div>
                  </TableCell>
                  <TableCell>{getTypeLabel(exp.expense_type)}</TableCell>
                  <TableCell className="font-medium">${exp.amount.toLocaleString()}</TableCell>
                  <TableCell>{exp.paid_amount > 0 ? `$${exp.paid_amount}` : '-'}</TableCell>
                  <TableCell>{new Date(exp.date).toLocaleDateString()}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{exp.description || '-'}</TableCell>
                  <TableCell>{getStatusBadge(exp.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {exp.status === 'pending' && (
                        <>
                          <Button size="sm" variant="ghost" className="text-green-600" onClick={() => handleUpdateStatus(exp._id, 'paid')}>
                            {language === 'ar' ? 'دفع' : 'Pay'}
                          </Button>
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleUpdateStatus(exp._id, 'cancelled')}>
                            {language === 'ar' ? 'إلغاء' : 'Cancel'}
                          </Button>
                        </>
                      )}
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(exp._id)}>
                        {language === 'ar' ? 'حذف' : 'Delete'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.total_pages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(p => (
            <Button key={p} variant={p === pagination.current_page ? "default" : "outline"} size="sm" onClick={() => fetchExpenses(p)}>
              {p}
            </Button>
          ))}
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{language === 'ar' ? 'إضافة مصروف طالب' : 'Add Student Expense'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{language === 'ar' ? 'كود الطالب' : 'Student Code'}</Label>
                <Input
                  value={formData.student_code}
                  onChange={e => setFormData(prev => ({ ...prev, student_code: e.target.value }))}
                  placeholder="STU24001"
                  onBlur={async () => {
                    if (formData.student_code) {
                      try {
                        const res = await api.get("/students", { params: { search: formData.student_code, limit: "1" } })
                        const s = res.data.data?.students?.[0]
                        if (s) {
                          setFormData(prev => ({ ...prev, student_id: s._id }))
                          toast.success(language === 'ar' ? 'تم العثور على الطالب' : 'Student found')
                        } else {
                          toast.error(language === 'ar' ? 'الطالب غير موجود' : 'Student not found')
                        }
                      } catch { /* ignore */ }
                    }
                  }}
                />
              </div>
              <div>
                <Label>{language === 'ar' ? 'النوع' : 'Type'}</Label>
                <Select value={formData.expense_type} onValueChange={v => setFormData(prev => ({ ...prev, expense_type: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder={language === 'ar' ? 'اختر النوع' : 'Select type'} />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_TYPES.map(t => (
                      <SelectItem key={t} value={t}>{getTypeLabel(t)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>{language === 'ar' ? 'المبلغ' : 'Amount'}</Label>
              <Input
                type="number"
                value={formData.amount || ''}
                onChange={e => setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
              />
            </div>
            <div>
              <Label>{language === 'ar' ? 'الوصف' : 'Description'}</Label>
              <Input
                value={formData.description}
                onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div>
              <Label>{language === 'ar' ? 'ملاحظات' : 'Notes'}</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              {language === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {language === 'ar' ? 'إضافة' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
