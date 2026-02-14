"use client"

import React, { useRef, useState } from 'react'
import { Award, Printer, X, ShieldCheck, Sparkles, Layout, Check } from 'lucide-react'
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

        printWindow.document.write(`
            <html>
                <head>
                    <title>Certificate - ${certificate.certificate_number}</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                    <style>
                        @media print {
                            @page { size: landscape; margin: 0; }
                            body { margin: 0; -webkit-print-color-adjust: exact; }
                            .no-print { display: none; }
                        }
                        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Great+Vibes&family=Inter:wght@400;700&family=Montserrat:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap');
                        .font-cinzel { font-family: 'Cinzel', serif; }
                        .font-signature { font-family: 'Great Vibes', cursive; }
                        .font-playfair { font-family: 'Playfair Display', serif; }
                        .font-montserrat { font-family: 'Montserrat', sans-serif; }
                    </style>
                </head>
                <body class="bg-white">
                    ${content.innerHTML}
                    <script>
                        window.onload = () => {
                            window.print();
                            window.onafterprint = () => window.close();
                        }
                    </script>
                </body>
            </html>
        `)
        printWindow.document.close()
    }

    const studentName = certificate.student_id?.personal_info ? `${certificate.student_id.personal_info.first_name} ${certificate.student_id.personal_info.last_name}` : 'N/A'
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
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 gap-4 no-print bg-white/10">
                <Tabs value={template} onValueChange={(v) => setTemplate(v as TemplateType)} className="w-full sm:w-auto">
                    <TabsList className="bg-black/20 border border-white/10 p-1 rounded-full">
                        <TabsTrigger value="classic" className="rounded-full data-[state=active]:bg-amber-600">Classic</TabsTrigger>
                        <TabsTrigger value="modern" className="rounded-full data-[state=active]:bg-blue-600">Modern</TabsTrigger>
                        <TabsTrigger value="luxury" className="rounded-full data-[state=active]:bg-slate-700">Luxury</TabsTrigger>
                    </TabsList>
                </Tabs>
                <Button onClick={handlePrint} className="gap-2 bg-white text-black hover:bg-white/90 rounded-full font-bold px-6">
                    <Printer className="w-4 h-4" /> Print
                </Button>
            </div>

            <div ref={printRef} className="bg-white p-4">
                {template === 'classic' && (
                    <div className="relative border-[12px] border-double border-amber-600 p-2 min-h-[550px] flex flex-col items-center justify-between text-center bg-amber-50/10">
                        {/* Decorative Corners */}
                        <div className="absolute top-0 left-0 w-24 h-24 border-t-4 border-l-4 border-amber-600 rounded-tl-lg" />
                        <div className="absolute top-0 right-0 w-24 h-24 border-t-4 border-r-4 border-amber-600 rounded-tr-lg" />
                        <div className="absolute bottom-0 left-0 w-24 h-24 border-b-4 border-l-4 border-amber-600 rounded-bl-lg" />
                        <div className="absolute bottom-0 right-0 w-24 h-24 border-b-4 border-r-4 border-amber-600 rounded-br-lg" />

                        <div className="py-8 space-y-6 flex flex-col items-center flex-1 justify-center w-full">
                            <div className="space-y-1">
                                <h1 className="text-5xl font-bold tracking-[0.2em] text-amber-800 uppercase font-cinzel">Certificate</h1>
                                <p className="text-xl font-medium tracking-[0.3em] text-amber-700/80 uppercase">Of Achievement</p>
                            </div>
                            <div className="w-24 h-0.5 bg-amber-600" />
                            <p className="text-lg italic text-slate-600">This is to certify that</p>
                            <h2 className="text-5xl sm:text-6xl font-bold text-slate-900 border-b-2 border-slate-200 px-8 pb-2 font-cinzel">
                                {studentName}
                            </h2>
                            <p className="text-lg italic text-slate-600">has successfully completed all requirements for</p>
                            <h3 className="text-3xl font-bold text-amber-800 font-cinzel uppercase">{certTitle}</h3>
                            <div className="space-y-1">
                                {deptInfo && <p className="text-sm font-bold text-amber-800/60 uppercase tracking-widest">{deptInfo}</p>}
                                {gradeInfo && <p className="text-sm font-bold text-slate-700">{gradeInfo}</p>}
                            </div>
                        </div>

                        <div className="w-full grid grid-cols-3 items-end px-12 pb-8">
                            <div className="text-left">
                                <p className="font-bold text-slate-800 border-b border-slate-300 pb-1">{issueDate}</p>
                                <p className="text-[10px] uppercase tracking-widest text-slate-500 mt-1">Date Issued</p>
                            </div>
                            <div className="flex justify-center">
                                <div className="relative w-24 h-24 bg-amber-600 rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                                    <ShieldCheck className="w-10 h-10 text-white" />
                                </div>
                            </div>
                            <div className="text-right flex flex-col items-end">
                                <p className="font-signature text-4xl text-slate-800 border-b border-slate-300 w-full text-right pb-1 leading-none">School Manager</p>
                                <p className="text-[10px] uppercase tracking-widest text-slate-500 mt-1">Official Signature</p>
                            </div>
                        </div>
                        <div className="absolute bottom-4 left-4">
                            <p className="text-[9px] font-mono text-slate-400 opacity-50">VERIFIED ID: {certificate.certificate_number}</p>
                        </div>
                    </div>
                )}

                {template === 'modern' && (
                    <div className="relative border-4 border-blue-600 p-1 min-h-[550px] flex flex-col bg-slate-50">
                        {/* Modern Geometric Design */}
                        <div className="absolute top-0 right-0 w-1/3 h-full bg-blue-600/5 clip-path-modern" style={{ clipPath: 'polygon(100% 0, 0% 0, 100% 100%)' }} />
                        <div className="absolute bottom-0 left-0 w-1/2 h-1/4 bg-blue-600/10" style={{ clipPath: 'polygon(0 100%, 0 0, 100% 100%)' }} />

                        <div className="relative z-10 flex flex-col flex-1 p-12 text-left">
                            <div className="flex justify-between items-start mb-12">
                                <div className="space-y-1">
                                    <h1 className="text-6xl font-black text-blue-900 font-montserrat tracking-tighter">CERTIFICATE</h1>
                                    <p className="text-blue-600 font-bold tracking-widest text-sm">ACHIEVEMENT EXCELLENCE</p>
                                </div>
                                <Award className="w-16 h-16 text-blue-600 opacity-20" />
                            </div>

                            <div className="space-y-6 flex-1 flex flex-col justify-center">
                                <p className="text-blue-800 uppercase tracking-widest font-bold text-xs">PROUDLY PRESENTED TO</p>
                                <h2 className="text-6xl font-black text-slate-900 font-montserrat uppercase underline decoration-blue-600 decoration-4 underline-offset-8">
                                    {studentName}
                                </h2>
                                <p className="text-slate-600 text-lg leading-relaxed max-w-2xl pt-4">
                                    For demonstrating outstanding proficiency and commitment in mastering the curriculum of
                                    <span className="text-blue-700 font-bold mx-2 italic font-playfair text-xl">"{certTitle}"</span>.
                                </p>
                                <div className="flex gap-6 mt-2">
                                    {deptInfo && (
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-blue-600 font-bold uppercase">Department</span>
                                            <span className="text-sm font-bold text-slate-800">{deptInfo}</span>
                                        </div>
                                    )}
                                    {gradeInfo && (
                                        <div className="flex flex-col border-l border-slate-200 pl-6">
                                            <span className="text-[10px] text-blue-600 font-bold uppercase">Result</span>
                                            <span className="text-sm font-bold text-slate-800">{gradeInfo}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mt-12 grid grid-cols-2 gap-24 items-end">
                                <div className="space-y-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mb-2">Authenticated By</span>
                                        <div className="font-signature text-4xl text-slate-800 pb-2">School Manager</div>
                                        <div className="h-0.5 w-48 bg-blue-600" />
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <div className="bg-blue-900 text-white p-2 rounded">
                                            <ShieldCheck className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] uppercase font-bold text-slate-400">Certificate ID</p>
                                            <p className="text-xs font-mono font-bold text-slate-700 underline decoration-blue-200">{certificate.certificate_number}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-5xl font-black text-blue-900/10 font-montserrat">{issueDate.split(',')[1]}</p>
                                    <p className="text-slate-700 font-bold text-lg">{issueDate}</p>
                                    <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-1 tracking-tighter">Official Issue Date</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {template === 'luxury' && (
                    <div className="relative p-2 min-h-[550px] flex flex-col bg-slate-950 text-white overflow-hidden shadow-2xl">
                        {/* Luxury Accents */}
                        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-slate-400 to-transparent opacity-30" />
                        <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-slate-400 to-transparent opacity-30" />

                        {/* Subtle Border Pattern */}
                        <div className="absolute inset-4 border border-slate-800/50" />

                        <div className="relative z-10 flex flex-col flex-1 items-center justify-center text-center px-16 py-12">
                            <div className="mb-8 p-1 bg-gradient-to-br from-slate-400/20 to-transparent rounded-full shadow-inner">
                                <div className="p-3 bg-slate-900 rounded-full">
                                    <Award className="w-8 h-8 text-slate-400" />
                                </div>
                            </div>

                            <h1 className="text-3xl font-light tracking-[0.5em] text-slate-400 uppercase font-cinzel mb-2">Premium Certification</h1>
                            <div className="w-32 h-px bg-gradient-to-r from-transparent via-slate-600 to-transparent mb-12" />

                            <div className="space-y-8">
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.4em]">Granted To</p>
                                <h2 className="text-6xl font-bold font-playfair bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent italic tracking-tight">
                                    {studentName}
                                </h2>

                                <div className="flex items-center gap-4 justify-center py-4">
                                    <div className="h-px w-12 bg-slate-800" />
                                    <p className="text-sm font-medium text-slate-400 tracking-widest underline decoration-slate-800 underline-offset-8">ACHIEVEMENT RECOGNITION</p>
                                    <div className="h-px w-12 bg-slate-800" />
                                </div>

                                <h3 className="text-4xl font-bold text-white tracking-widest uppercase font-montserrat">
                                    {certTitle}
                                </h3>
                                {(deptInfo || gradeInfo) && (
                                    <div className="flex flex-col gap-1 items-center mt-4">
                                        {deptInfo && <p className="text-xs font-bold text-slate-500 uppercase tracking-[0.3em]">{deptInfo}</p>}
                                        {gradeInfo && <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em]">{gradeInfo}</p>}
                                    </div>
                                )}
                            </div>

                            <div className="mt-16 w-full flex justify-between items-end border-t border-slate-800/50 pt-8 mt-12">
                                <div className="text-left space-y-1">
                                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em]">Validated On</p>
                                    <p className="text-sm font-medium text-slate-300">{issueDate}</p>
                                </div>

                                <div className="flex flex-col items-center gap-2">
                                    <div className="w-px h-12 bg-gradient-to-b from-transparent to-slate-800" />
                                    <ShieldCheck className="w-6 h-6 text-slate-700" />
                                    <p className="text-[8px] font-mono text-slate-700">SIG: {certificate.certificate_number.slice(-8)}</p>
                                </div>

                                <div className="text-right space-y-2 flex flex-col items-end">
                                    <div className="font-signature text-3xl text-slate-400 mb-1">Administrative Board</div>
                                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em]">Official Verification</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DialogContent>
    )
}
