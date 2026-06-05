"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams } from "next/navigation"
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LoadingSpinner } from "@/components/shared"
import { GripVertical, Eye, Save, LayoutTemplate, Palette, PlusCircle, Trash2, Globe, LayoutList, ChevronRight, ChevronDown } from "lucide-react"
import api from "@/lib/axios"
import { useLanguage } from "@/context/LanguageContext"
import { toast } from "sonner"

const SECTION_TEMPLATES = {
    hero: { type: 'hero', content: { title: 'Welcome to our platform', subtitle: 'Start your learning journey today', buttonText: 'Get Started' } },
    features: { type: 'features', content: { title: 'Our Features', items: [{title: 'Feature 1', desc: 'Description 1'}, {title: 'Feature 2', desc: 'Description 2'}] } },
    about: { type: 'about', content: { title: 'About Us', description: 'We are dedicated to providing the best education.' } },
    cta: { type: 'cta', content: { title: 'Ready to join?', buttonText: 'Sign Up Now' } }
}

export default function WebsiteBuilder() {
    const { slug } = useParams()
    const { t, language } = useLanguage()
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
    const [activeTab, setActiveTab] = useState('sections')
    
    const [landingPage, setLandingPage] = useState<any>(null)
    const [expandedSection, setExpandedSection] = useState<string | null>(null)

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await api.get('/landing-page/settings')
                if (res.data.success) {
                    setLandingPage(res.data.data)
                }
            } catch (err) {
                console.error("Failed to load website settings", err)
                toast.error("Failed to load website settings")
            } finally {
                setLoading(false)
            }
        }
        fetchSettings()
    }, [])

    const handleSave = async () => {
        setSaving(true)
        try {
            const res = await api.put('/landing-page/settings', {
                template: landingPage.template,
                theme: landingPage.theme,
                sections: landingPage.sections,
                isPublished: landingPage.isPublished
            })
            if (res.data.success) {
                toast.success("Website settings saved successfully")
            }
        } catch (err) {
            console.error("Failed to save", err)
            toast.error("Failed to save settings")
        } finally {
            setSaving(false)
        }
    }

    const onDragEnd = (result: DropResult) => {
        if (!result.destination) return
        
        const items = Array.from(landingPage.sections)
        const [reorderedItem] = items.splice(result.source.index, 1)
        items.splice(result.destination.index, 0, reorderedItem)

        // update order fields
        const updatedItems = items.map((item: any, idx: number) => ({...item, order: idx}))
        setLandingPage({...landingPage, sections: updatedItems})
    }

    const updateSectionContent = (id: string, field: string, value: any) => {
        setLandingPage((prev: any) => ({
            ...prev,
            sections: prev.sections.map((s: any) => 
                s.id === id ? { ...s, content: { ...s.content, [field]: value } } : s
            )
        }))
    }

    const addSection = (type: keyof typeof SECTION_TEMPLATES) => {
        const template = SECTION_TEMPLATES[type]
        const newSection = {
            id: `sec-${Date.now()}`,
            type: template.type,
            order: landingPage.sections.length,
            content: { ...template.content },
            isHidden: false
        }
        setLandingPage({ ...landingPage, sections: [...landingPage.sections, newSection] })
    }

    const removeSection = (id: string) => {
        setLandingPage({ ...landingPage, sections: landingPage.sections.filter((s: any) => s.id !== id) })
    }

    const toggleSectionVisibility = (id: string) => {
        setLandingPage((prev: any) => ({
            ...prev,
            sections: prev.sections.map((s: any) => 
                s.id === id ? { ...s, isHidden: !s.isHidden } : s
            )
        }))
    }

    const renderPreview = () => {
        if (!landingPage) return null
        
        return (
            <div className={`w-full h-full bg-background overflow-y-auto ${landingPage.theme?.fontFamily === 'Inter' ? 'font-sans' : 'font-serif'}`}>
                {/* Simulated Header */}
                <header className="p-4 flex items-center justify-between border-b" style={{ borderColor: landingPage.theme?.primaryColor + '30' }}>
                    <div className="font-bold text-xl" style={{ color: landingPage.theme?.primaryColor }}>Organization Name</div>
                    <Button size="sm" style={{ backgroundColor: landingPage.theme?.primaryColor }}>Login</Button>
                </header>

                {landingPage.sections.sort((a:any, b:any) => a.order - b.order).map((section: any) => {
                    if (section.isHidden) return null;
                    
                    if (section.type === 'hero') {
                        return (
                            <div key={section.id} className="py-24 px-6 text-center bg-gradient-to-br from-primary/5 to-primary/10">
                                <h1 className="text-5xl font-extrabold tracking-tight mb-4" style={{ color: landingPage.theme?.primaryColor }}>{section.content.title}</h1>
                                <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">{section.content.subtitle}</p>
                                <Button size="lg" style={{ backgroundColor: landingPage.theme?.primaryColor }}>{section.content.buttonText}</Button>
                            </div>
                        )
                    }
                    if (section.type === 'features') {
                        return (
                            <div key={section.id} className="py-20 px-6">
                                <h2 className="text-3xl font-bold text-center mb-12">{section.content.title}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
                                    {(section.content.items || []).map((item: any, i: number) => (
                                        <div key={i} className="p-6 rounded-2xl bg-card border shadow-sm text-center">
                                            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: landingPage.theme?.primaryColor + '20', color: landingPage.theme?.primaryColor }}>
                                                <GripVertical className="h-6 w-6" />
                                            </div>
                                            <h3 className="font-bold mb-2">{item.title}</h3>
                                            <p className="text-sm text-muted-foreground">{item.desc}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    }
                    if (section.type === 'cta') {
                        return (
                            <div key={section.id} className="py-16 px-6 text-center" style={{ backgroundColor: landingPage.theme?.primaryColor }}>
                                <h2 className="text-3xl font-bold text-white mb-6">{section.content.title}</h2>
                                <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90">
                                    {section.content.buttonText}
                                </Button>
                            </div>
                        )
                    }
                    if (section.type === 'about') {
                        return (
                            <div key={section.id} className="py-20 px-6 bg-muted/30">
                                <div className="max-w-3xl mx-auto text-center">
                                    <h2 className="text-3xl font-bold mb-6">{section.content.title}</h2>
                                    <p className="text-lg text-muted-foreground">{section.content.description}</p>
                                </div>
                            </div>
                        )
                    }
                    return null;
                })}
                
                <footer className="py-8 px-6 text-center border-t text-sm text-muted-foreground">
                    &copy; 2026 Organization Name. All rights reserved.
                </footer>
            </div>
        )
    }

    if (loading) return <div className="h-full flex items-center justify-center"><LoadingSpinner /></div>

    return (
        <div className="h-[calc(100vh-65px)] flex flex-col md:flex-row overflow-hidden bg-muted/10">
            {/* Sidebar Controls */}
            <div className="w-full md:w-96 border-r bg-card flex flex-col h-full shadow-lg z-10 shrink-0">
                <div className="p-4 border-b flex items-center justify-between bg-muted/5">
                    <h2 className="font-bold text-lg flex items-center gap-2"><Globe className="w-5 h-5 text-primary" /> {t('websiteBuilder') || 'Website Builder'}</h2>
                    <Button size="sm" onClick={handleSave} disabled={saving} className="rounded-xl">
                        {saving ? <LoadingSpinner className="w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                        {t('save')}
                    </Button>
                </div>
                
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
                    <TabsList className="w-full justify-start rounded-none border-b h-12 bg-transparent p-0">
                        <TabsTrigger value="sections" className="flex-1 h-full rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary"><LayoutList className="w-4 h-4 mr-2"/> {t('sections') || 'Sections'}</TabsTrigger>
                        <TabsTrigger value="theme" className="flex-1 h-full rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary"><Palette className="w-4 h-4 mr-2"/> {t('theme') || 'Theme'}</TabsTrigger>
                        <TabsTrigger value="templates" className="flex-1 h-full rounded-none data-[state=active]:border-b-2 data-[state=active]:border-primary"><LayoutTemplate className="w-4 h-4 mr-2"/> {t('templates') || 'Templates'}</TabsTrigger>
                    </TabsList>
                    
                    <div className="flex-1 overflow-y-auto p-4">
                        <TabsContent value="sections" className="m-0 space-y-4">
                            <DragDropContext onDragEnd={onDragEnd}>
                                <Droppable droppableId="sections">
                                    {(provided) => (
                                        <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                                            {landingPage.sections.sort((a:any, b:any) => a.order - b.order).map((section: any, index: number) => (
                                                <Draggable key={section.id} draggableId={section.id} index={index}>
                                                    {(provided, snapshot) => (
                                                        <div
                                                            ref={provided.innerRef}
                                                            {...provided.draggableProps}
                                                            className={`border rounded-xl bg-background shadow-sm overflow-hidden transition-all ${snapshot.isDragging ? 'shadow-lg border-primary' : ''}`}
                                                        >
                                                            <div className="flex items-center p-3 border-b border-border/40 bg-muted/10">
                                                                <div {...provided.dragHandleProps} className="p-1.5 hover:bg-muted rounded-md cursor-grab active:cursor-grabbing text-muted-foreground mr-2">
                                                                    <GripVertical className="w-4 h-4" />
                                                                </div>
                                                                <div className="flex-1 font-semibold text-sm capitalize">{section.type}</div>
                                                                <div className="flex items-center gap-1">
                                                                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => toggleSectionVisibility(section.id)}>
                                                                        <Eye className={`w-4 h-4 ${section.isHidden ? 'text-muted-foreground opacity-40' : 'text-primary'}`} />
                                                                    </Button>
                                                                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg hover:bg-red-50 hover:text-red-600" onClick={() => removeSection(section.id)}>
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}>
                                                                        {expandedSection === section.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                            {expandedSection === section.id && (
                                                                <div className="p-4 space-y-3 bg-muted/5">
                                                                    {Object.keys(section.content).map(key => {
                                                                        if (key === 'items') return null; // Simplified items edit for now
                                                                        return (
                                                                            <div key={key}>
                                                                                <Label className="text-xs capitalize text-muted-foreground mb-1.5 block">{key}</Label>
                                                                                <Input 
                                                                                    value={section.content[key]} 
                                                                                    onChange={(e) => updateSectionContent(section.id, key, e.target.value)}
                                                                                    className="h-8 text-sm rounded-lg"
                                                                                />
                                                                            </div>
                                                                        )
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </DragDropContext>
                            
                            <div className="pt-4 border-t border-border/50">
                                <h3 className="text-sm font-semibold mb-3">{t('addSection') || 'Add Section'}</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.keys(SECTION_TEMPLATES).map(type => (
                                        <Button key={type} variant="outline" size="sm" className="justify-start rounded-xl capitalize border-dashed" onClick={() => addSection(type as any)}>
                                            <PlusCircle className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                                            {type}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </TabsContent>
                        
                        <TabsContent value="theme" className="m-0 space-y-6">
                            <div>
                                <Label className="text-sm font-bold mb-3 block">{t('primaryColor') || 'Primary Color'}</Label>
                                <div className="flex items-center gap-3">
                                    <input 
                                        type="color" 
                                        value={landingPage.theme?.primaryColor || '#3b82f6'} 
                                        onChange={(e) => setLandingPage({...landingPage, theme: {...landingPage.theme, primaryColor: e.target.value}})}
                                        className="w-12 h-12 rounded cursor-pointer border-0 p-0"
                                    />
                                    <Input 
                                        value={landingPage.theme?.primaryColor || '#3b82f6'} 
                                        onChange={(e) => setLandingPage({...landingPage, theme: {...landingPage.theme, primaryColor: e.target.value}})}
                                        className="uppercase font-mono w-28"
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <Label className="text-sm font-bold mb-3 block">{t('publishStatus') || 'Publish Status'}</Label>
                                <div className="flex items-center justify-between p-3 border rounded-xl bg-muted/10">
                                    <div>
                                        <div className="font-semibold text-sm">{landingPage.isPublished ? (t('siteIsLive') || 'Site is Live') : (t('siteIsHidden') || 'Site is Hidden')}</div>
                                        <div className="text-xs text-muted-foreground">{t('hideLandingPageDesc') || 'Turn off to hide the landing page'}</div>
                                    </div>
                                    <Switch checked={landingPage.isPublished} onCheckedChange={(v) => setLandingPage({...landingPage, isPublished: v})} />
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="templates" className="m-0 space-y-4">
                            <div className="p-4 border rounded-xl bg-primary/5 border-primary/20">
                                <h3 className="font-bold text-primary mb-1">{t('temporaryTemplates') || 'Temporary Templates'}</h3>
                                <p className="text-sm text-muted-foreground mb-4">Choose a base template. You can customize the styles later.</p>
                                <div className="grid grid-cols-1 gap-3">
                                    {['Modern', 'Classic', 'Minimal', 'Dark'].map(t => (
                                        <div key={t} className={`p-3 border rounded-xl cursor-pointer transition-all ${landingPage.template === t.toLowerCase() ? 'border-primary bg-primary/10 ring-2 ring-primary/20' : 'hover:border-primary/50 hover:bg-muted'}`} onClick={() => setLandingPage({...landingPage, template: t.toLowerCase()})}>
                                            <div className="font-semibold">{t} Template</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </TabsContent>
                    </div>
                </Tabs>
            </div>

            {/* Live Preview Area */}
            <div className="flex-1 flex flex-col min-w-0 bg-muted/20 relative">
                {/* Preview Toolbar */}
                <div className="h-12 border-b bg-background flex items-center justify-center gap-2 px-4 shadow-sm z-10 shrink-0">
                    <div className="flex items-center bg-muted rounded-lg p-1">
                        <Button variant={previewMode === 'desktop' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-3 text-xs rounded-md" onClick={() => setPreviewMode('desktop')}>{t('desktop') || 'Desktop'}</Button>
                        <Button variant={previewMode === 'mobile' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-3 text-xs rounded-md" onClick={() => setPreviewMode('mobile')}>{t('mobile') || 'Mobile'}</Button>
                    </div>
                    <a href={`/${slug}`} target="_blank" rel="noreferrer" className="ml-auto text-xs font-semibold text-primary hover:underline flex items-center">
                        {t('viewPublicPage') || 'View Public Page'} <Eye className="w-3.5 h-3.5 ml-1" />
                    </a>
                </div>
                
                {/* Preview Frame */}
                <div className="flex-1 overflow-hidden p-4 md:p-8 flex justify-center items-start">
                    <div className={`bg-background shadow-2xl rounded-xl border overflow-hidden transition-all duration-300 w-full h-full ${previewMode === 'mobile' ? 'max-w-[375px]' : 'max-w-full'}`}>
                        {renderPreview()}
                    </div>
                </div>
            </div>
        </div>
    )
}
