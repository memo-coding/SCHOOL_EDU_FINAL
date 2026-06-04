"use client"

import React, { useRef, useState, useEffect } from 'react'
import { Award, Printer, X, ShieldCheck, Sparkles, Layout, Check, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface CertificateViewProps {
    certificate: {
        _id: string
        certificate_number: string
        issued_at: string
        title?: string
        exam_id?: {
            title: string
        }
        student_id: {
            personal_info: {
                first_name: string
                last_name: string
            }
        }
        metadata?: {
            template?: 'classic' | 'modern' | 'luxury'
            department?: string
            job_title?: string
            grade_achieved?: string
        }
    }
}

type TemplateType = 'classic' | 'modern' | 'luxury'

export function CertificateView({ certificate }: CertificateViewProps) {
    const printRef = useRef<HTMLDivElement>(null)
    const [template, setTemplate] = useState<TemplateType>(certificate.metadata?.template || 'classic')

    const handlePrint = () => {
        const content = printRef.current
        if (!content) return

        const printWindow = window.open('', '_blank')
        if (!printWindow) return

        const bgColor = template === 'luxury' ? '#020617' : '#ffffff'

        printWindow.document.write(`
            <html>
                <head>
                    <title>Certificate - ${certificate.certificate_number}</title>
                    <link rel="preconnect" href="https://fonts.googleapis.com">
                    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Great+Vibes&family=Montserrat:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
                    <script src="https://cdn.tailwindcss.com/3.4.1"></script>
                    <style>
                        @media print {
                            @page { size: landscape; margin: 0; }
                            body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            .no-print { display: none; }
                        }
                        body { background-color: ${bgColor}; color: ${template === 'luxury' ? '#ffffff' : '#0f172a'}; }
                        .font-cinzel { font-family: 'Cinzel', serif; }
                        .font-signature { font-family: 'Great Vibes', cursive; }
                        .font-playfair { font-family: 'Playfair Display', serif; }
                        .font-montserrat { font-family: 'Montserrat', sans-serif; }
                    </style>
                </head>
                <body>
                    ${content.innerHTML}
                    <script>
                        window.onload = () => {
                            setTimeout(() => {
                                window.print();
                                window.onafterprint = () => window.close();
                            }, 500);
                        }
                    <\/script>
                </body>
            </html>
        `)
        printWindow.document.close()
    }

    const handleDownload = () => {
        const content = printRef.current
        if (!content) return

        const bgColor = template === 'luxury' ? '#020617' : '#ffffff'

        const downloadWindow = window.open('', '_blank')
        if (!downloadWindow) return

        downloadWindow.document.write(`
            <html>
                <head>
                    <title>Certificate - ${certificate.certificate_number}</title>
                    <link rel="preconnect" href="https://fonts.googleapis.com">
                    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Great+Vibes&family=Montserrat:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
                    <script src="https://cdn.tailwindcss.com/3.4.1"></script>
                    <style>
                        @media print {
                            @page { size: landscape; margin: 0; }
                            body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            .no-print { display: none; }
                        }
                        body { background-color: ${bgColor}; color: ${template === 'luxury' ? '#ffffff' : '#0f172a'}; }
                        .font-cinzel { font-family: 'Cinzel', serif; }
                        .font-signature { font-family: 'Great Vibes', cursive; }
                        .font-playfair { font-family: 'Playfair Display', serif; }
                        .font-montserrat { font-family: 'Montserrat', sans-serif; }
                        .no-print { display: none !important; }
                    </style>
                </head>
                <body>
                    ${content.innerHTML}
                    <script>
                        window.onload = () => {
                            setTimeout(() => {
                                window.print();
                            }, 800);
                        }
                    <\/script>
                </body>
            </html>
        `)
        downloadWindow.document.close()
    }

    const studentObj = certificate.student_id as { first_name?: string; last_name?: string; username?: string }
    const studentName = certificate.student_id?.personal_info
        ? `${certificate.student_id.personal_info.first_name} ${certificate.student_id.personal_info.last_name}`
        : studentObj?.first_name
            ? `${studentObj.first_name} ${studentObj.last_name || ''}`
            : studentObj?.username || 'N/A'

    // Explicit styles for the preview container to ensure it matches the printed version
    const previewStyles = {
        backgroundColor: template === 'luxury' ? '#020617' : '#ffffff',
        color: template === 'luxury' ? '#ffffff' : '#0f172a',
        fontFamily: 'var(--font-cinzel), serif',
        minHeight: '550px'
    } as const;
    const certTitle = certificate.exam_id?.title || certificate.title || "Certificate of Achievement"
    const deptInfo = certificate.metadata?.department ? `${certificate.metadata.department} ${certificate.metadata.job_title ? `- ${certificate.metadata.job_title}` : ''}` : certificate.metadata?.job_title || ''
    const gradeInfo = certificate.metadata?.grade_achieved ? `Grade: ${certificate.metadata.grade_achieved}` : ''

    const issueDate = new Date(certificate.issued_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })

    return (
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-slate-900/40 backdrop-blur-xl border-white/20">
            <DialogHeader className="sr-only">
                <DialogTitle>Certificate View - {certificate.certificate_number || 'Draft'}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 gap-4 no-print bg-white/10">
                <Tabs value={template} onValueChange={(v) => setTemplate(v as TemplateType)} className="w-full sm:w-auto">
                    <TabsList className="bg-black/20 border border-white/10 p-1 rounded-full">
                        <TabsTrigger value="classic" className="rounded-full data-[state=active]:bg-amber-600">Classic</TabsTrigger>
                        <TabsTrigger value="modern" className="rounded-full data-[state=active]:bg-blue-600">Modern</TabsTrigger>
                        <TabsTrigger value="luxury" className="rounded-full data-[state=active]:bg-slate-700">Luxury</TabsTrigger>
                    </TabsList>
                </Tabs>
                <div className="flex items-center gap-2">
                    <Button onClick={handleDownload} variant="outline" className="gap-2 bg-transparent text-white border-white/20 hover:bg-white/10 rounded-full px-6">
                        <Download className="w-4 h-4" /> Download
                    </Button>
                    <Button onClick={handlePrint} className="gap-2 bg-white text-black hover:bg-white/90 rounded-full font-bold px-6">
                        <Printer className="w-4 h-4" /> Print
                    </Button>
                </div>
            </div>

            <div ref={printRef} className={cn("p-4 transition-all duration-500 rounded-lg shadow-2xl overflow-hidden", template !== 'luxury' && "light-force")} style={{ ...previewStyles, position: 'relative', zIndex: 10 }}>
                {template === 'classic' && (
                    <div className="relative p-2 min-h-[550px] flex flex-col items-center justify-between text-center shadow-inner"
                        style={{
                            backgroundColor: '#fffbeb',
                            color: '#0f172a',
                            border: '12px double #d97706',
                            width: '100%'
                        }}>
                        {/* Decorative Corners */}
                        <div className="absolute top-0 left-0 w-24 h-24 border-t-4 border-l-4 rounded-tl-lg" style={{ borderColor: '#d97706' }} />
                        <div className="absolute top-0 right-0 w-24 h-24 border-t-4 border-r-4 rounded-tr-lg" style={{ borderColor: '#d97706' }} />
                        <div className="absolute bottom-0 left-0 w-24 h-24 border-b-4 border-l-4 rounded-bl-lg" style={{ borderColor: '#d97706' }} />
                        <div className="absolute bottom-0 right-0 w-24 h-24 border-b-4 border-r-4 rounded-br-lg" style={{ borderColor: '#d97706' }} />

                        <div className="py-8 space-y-6 flex flex-col items-center flex-1 justify-center w-full">
                            <div className="space-y-1">
                                <h1 className="text-5xl font-bold tracking-[0.2em] uppercase font-cinzel" style={{ color: '#92400e' }}>Certificate</h1>
                                <p className="text-xl font-medium tracking-[0.3em] uppercase" style={{ color: 'rgba(180, 83, 9, 0.8)' }}>Of Achievement</p>
                            </div>
                            <div className="w-24 h-0.5" style={{ backgroundColor: '#d97706' }} />
                            <p className="text-lg italic" style={{ color: '#475569' }}>This is to certify that</p>
                            <h2 className="text-5xl sm:text-6xl font-bold border-b-2 px-8 pb-2 font-cinzel" style={{ color: '#0f172a', borderColor: '#e2e8f0' }}>
                                {studentName}
                            </h2>
                            <p className="text-lg italic" style={{ color: '#475569' }}>has successfully completed all requirements for</p>
                            <h3 className="text-3xl font-bold font-cinzel uppercase" style={{ color: '#92400e' }}>{certTitle}</h3>
                            <div className="space-y-1">
                                {deptInfo && <p className="text-sm font-bold uppercase tracking-widest" style={{ color: 'rgba(146, 64, 14, 0.6)' }}>{deptInfo}</p>}
                                {gradeInfo && <p className="text-sm font-bold" style={{ color: '#334155' }}>{gradeInfo}</p>}
                            </div>
                        </div>

                        <div className="w-full grid grid-cols-3 items-end px-12 pb-8">
                            <div className="text-left">
                                <p className="font-bold border-b pb-1" style={{ color: '#1e293b', borderColor: '#cbd5e1' }}>{issueDate}</p>
                                <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: '#64748b' }}>Date Issued</p>
                            </div>
                            <div className="flex justify-center">
                                <div className="relative w-24 h-24 rounded-full flex items-center justify-center shadow-lg border-4" style={{ backgroundColor: '#d97706', borderColor: '#ffffff' }}>
                                    <ShieldCheck className="w-10 h-10 text-white" />
                                </div>
                            </div>
                            <div className="text-right flex flex-col items-end">
                                <p className="font-signature text-4xl border-b w-full text-right pb-1 leading-none" style={{ color: '#1e293b', borderColor: '#cbd5e1' }}>School Manager</p>
                                <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: '#64748b' }}>Official Signature</p>
                            </div>
                        </div>
                        <div className="absolute bottom-4 left-4">
                            <p className="text-[9px] font-mono opacity-50" style={{ color: '#94a3b8' }}>VERIFIED ID: {certificate.certificate_number}</p>
                        </div>
                    </div>
                )}

                {template === 'modern' && (
                    <div className="relative p-1 min-h-[550px] flex flex-col shadow-inner" style={{ backgroundColor: '#f8fafc', border: '4px solid #2563eb' }}>
                        {/* Modern Geometric Design */}
                        <div className="absolute top-0 right-0 w-1/3 h-full clip-path-modern" style={{ clipPath: 'polygon(100% 0, 0% 0, 100% 100%)', backgroundColor: 'rgba(37, 99, 235, 0.05)' }} />
                        <div className="absolute bottom-0 left-0 w-1/2 h-1/4" style={{ clipPath: 'polygon(0 100%, 0 0, 100% 100%)', backgroundColor: 'rgba(37, 99, 235, 0.1)' }} />

                        <div className="relative z-10 flex flex-col flex-1 p-12 text-left">
                            <div className="flex justify-between items-start mb-12">
                                <div className="space-y-1">
                                    <h1 className="text-6xl font-black font-montserrat tracking-tighter" style={{ color: '#1e3a8a' }}>CERTIFICATE</h1>
                                    <p className="font-bold tracking-widest text-sm" style={{ color: '#2563eb' }}>ACHIEVEMENT EXCELLENCE</p>
                                </div>
                                <Award className="w-16 h-16 opacity-20" style={{ color: '#2563eb' }} />
                            </div>

                            <div className="space-y-6 flex-1 flex flex-col justify-center">
                                <p className="uppercase tracking-widest font-bold text-xs" style={{ color: '#1e40af' }}>PROUDLY PRESENTED TO</p>
                                <h2 className="text-6xl font-black font-montserrat uppercase underline decoration-4 underline-offset-8" style={{ color: '#0f172a', textDecorationColor: '#2563eb' }}>
                                    {studentName}
                                </h2>
                                <p className="text-lg leading-relaxed max-w-2xl pt-4" style={{ color: '#475569' }}>
                                    For demonstrating outstanding proficiency and commitment in mastering the curriculum of
                                    <span className="font-bold mx-2 italic font-playfair text-xl" style={{ color: '#1d4ed8' }}>"{certTitle}"</span>.
                                </p>
                                <div className="flex gap-6 mt-2">
                                    {deptInfo && (
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-bold uppercase" style={{ color: '#2563eb' }}>Department</span>
                                            <span className="text-sm font-bold" style={{ color: '#1e293b' }}>{deptInfo}</span>
                                        </div>
                                    )}
                                    {gradeInfo && (
                                        <div className="flex flex-col border-l pl-6" style={{ borderColor: '#e2e8f0' }}>
                                            <span className="text-[10px] font-bold uppercase" style={{ color: '#2563eb' }}>Result</span>
                                            <span className="text-sm font-bold" style={{ color: '#1e293b' }}>{gradeInfo}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mt-12 grid grid-cols-2 gap-24 items-end">
                                <div className="space-y-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: '#2563eb' }}>Authenticated By</span>
                                        <div className="font-signature text-4xl pb-2" style={{ color: '#1e293b' }}>School Manager</div>
                                        <div className="h-0.5 w-48" style={{ backgroundColor: '#2563eb' }} />
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <div className="text-white p-2 rounded" style={{ backgroundColor: '#1e3a8a' }}>
                                            <ShieldCheck className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] uppercase font-bold" style={{ color: '#94a3b8' }}>Certificate ID</p>
                                            <p className="text-xs font-mono font-bold underline decoration-blue-200" style={{ color: '#334155' }}>{certificate.certificate_number}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-5xl font-black font-montserrat" style={{ color: 'rgba(30, 58, 138, 0.1)' }}>{issueDate.split(',')[1]}</p>
                                    <p className="font-bold text-lg" style={{ color: '#334155' }}>{issueDate}</p>
                                    <p className="text-[10px] font-bold uppercase tracking-widest mt-1 tracking-tighter" style={{ color: '#2563eb' }}>Official Issue Date</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {template === 'luxury' && (
                    <div className="relative p-2 min-h-[550px] flex flex-col overflow-hidden shadow-2xl" 
                         style={{ backgroundColor: '#020617', color: '#ffffff' }}>
                        {/* Luxury Accents */}
                        <div className="absolute top-0 inset-x-0 h-1 opacity-30" 
                             style={{ background: 'linear-gradient(to right, transparent, #94a3b8, transparent)' }} />
                        <div className="absolute bottom-0 inset-x-0 h-1 opacity-30" 
                             style={{ background: 'linear-gradient(to right, transparent, #94a3b8, transparent)' }} />

                        {/* Subtle Border Pattern */}
                        <div className="absolute inset-4 border" style={{ borderColor: 'rgba(30, 41, 59, 0.5)' }} />

                        <div className="relative z-10 flex flex-col flex-1 items-center justify-center text-center px-16 py-12">
                            <div className="mb-8 p-1 rounded-full shadow-inner" style={{ background: 'linear-gradient(to bottom right, rgba(148, 163, 184, 0.2), transparent)' }}>
                                <div className="p-3 rounded-full" style={{ backgroundColor: '#0f172a' }}>
                                    <Award className="w-8 h-8" style={{ color: '#94a3b8' }} />
                                </div>
                            </div>

                            <h1 className="text-3xl font-light tracking-[0.5em] uppercase font-cinzel mb-2" style={{ color: '#94a3b8' }}>Premium Certification</h1>
                            <div className="w-32 h-px mb-12" style={{ background: 'linear-gradient(to right, transparent, #475569, transparent)' }} />

                            <div className="space-y-8">
                                <p className="text-xs font-bold uppercase tracking-[0.4em]" style={{ color: '#64748b' }}>Granted To</p>
                                <h2 className="text-6xl font-bold font-playfair italic tracking-tight" style={{ color: '#ffffff' }}>
                                    {studentName}
                                </h2>

                                <div className="flex items-center gap-4 justify-center py-4">
                                    <div className="h-px w-12" style={{ backgroundColor: '#1e293b' }} />
                                    <p className="text-sm font-medium tracking-widest underline underline-offset-8" style={{ color: '#94a3b8', textDecorationColor: '#1e293b' }}>ACHIEVEMENT RECOGNITION</p>
                                    <div className="h-px w-12" style={{ backgroundColor: '#1e293b' }} />
                                </div>

                                <h3 className="text-4xl font-bold tracking-widest uppercase font-montserrat" style={{ color: '#ffffff' }}>
                                    {certTitle}
                                </h3>
                                {(deptInfo || gradeInfo) && (
                                    <div className="flex flex-col gap-1 items-center mt-4">
                                        {deptInfo && <p className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: '#64748b' }}>{deptInfo}</p>}
                                        {gradeInfo && <p className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: '#94a3b8' }}>{gradeInfo}</p>}
                                    </div>
                                )}
                            </div>

                            <div className="mt-16 w-full flex justify-between items-end border-t pt-8 mt-12" style={{ borderColor: 'rgba(30, 41, 59, 0.5)' }}>
                                <div className="text-left space-y-1">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: '#475569' }}>Validated On</p>
                                    <p className="text-sm font-medium" style={{ color: '#cbd5e1' }}>{issueDate}</p>
                                </div>

                                <div className="flex flex-col items-center gap-2">
                                    <div className="w-px h-12" style={{ background: 'linear-gradient(to bottom, transparent, #1e293b)' }} />
                                    <ShieldCheck className="w-6 h-6" style={{ color: '#334155' }} />
                                    <p className="text-[8px] font-mono" style={{ color: '#334155' }}>SIG: {certificate.certificate_number?.slice(-8) || 'DRAFT'}</p>
                                </div>

                                <div className="text-right space-y-2 flex flex-col items-end">
                                    <div className="font-signature text-3xl mb-1" style={{ color: '#94a3b8' }}>Administrative Board</div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: '#475569' }}>Official Verification</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DialogContent>
    )
}
