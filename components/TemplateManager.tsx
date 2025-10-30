import React, { useState, useRef } from 'react';
import type { Template } from '../types';
import { PlusCircle, X, FileText, UploadCloud, Save } from 'lucide-react';
import TemplateEditor from './TemplateEditor';

interface TemplateManagerProps {
    templates: Template[];
    setTemplates: React.Dispatch<React.SetStateAction<Template[]>>;
    userRole: 'admin' | 'user';
}

type EditableTemplate = {
    name: string;
    content: string;
    pageSize: NonNullable<Template['pageSize']>;
    orientation: NonNullable<Template['orientation']>;
};

const TemplateManager: React.FC<TemplateManagerProps> = ({ templates, setTemplates, userRole }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newTemplate, setNewTemplate] = useState<EditableTemplate>({ name: '', content: '', pageSize: 'A4', orientation: 'Portrait' });
    const [previewTemplate, setPreviewTemplate] = useState<EditableTemplate | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddTemplate = () => {
        if (newTemplate.name && newTemplate.content) {
            const placeholders = [...new Set(newTemplate.content.match(/{{[a-zA-Z0-9_]+}}/g)?.map(p => p.substring(2, p.length - 2)) || [])];
            
            const templateToAdd: Template = {
                id: Date.now().toString(),
                ...newTemplate,
                placeholders,
            };
            setTemplates([templateToAdd, ...templates]);
            setNewTemplate({ name: '', content: '', pageSize: 'A4', orientation: 'Portrait' });
            setIsModalOpen(false);
        }
    };
    
    const handleConfirmAddTemplate = () => {
        if (!previewTemplate) return;
        
        const { name, content } = previewTemplate;
        const placeholders = [...new Set(content.match(/{{[a-zA-Z0-9_]+}}/g)?.map(p => p.substring(2, p.length - 2)) || [])];
        const templateToAdd: Template = {
            id: Date.now().toString(),
            ...previewTemplate,
            placeholders,
        };
        setTemplates(prev => [templateToAdd, ...prev]);
        setPreviewTemplate(null);
    };


    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const showPreview = (content: string, fileName: string) => {
            setPreviewTemplate({
                name: fileName,
                content: content,
                pageSize: 'A4',
                orientation: 'Portrait',
            });
        };

        const fileName = file.name.replace(/\.[^/.]+$/, "");
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (fileExtension === 'docx') {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const arrayBuffer = e.target?.result as ArrayBuffer;
                if (arrayBuffer) {
                    try {
                        if (!(window as any).mammoth) {
                            console.error('mammoth.js not loaded');
                            alert('Document parsing library is not loaded. Please refresh the page.');
                            return;
                        }
                        const result = await (window as any).mammoth.convertToHtml({ arrayBuffer });
                        showPreview(result.value, fileName);
                    } catch (error) {
                        console.error("Error parsing .docx file:", error);
                        alert("Failed to parse .docx file. Please ensure it is a valid document.");
                    }
                }
            };
            reader.onerror = () => {
                console.error("Failed to read file");
                alert("Error reading file. Please try again.");
            };
            reader.readAsArrayBuffer(file);
        } else if (fileExtension === 'doc') {
            alert("'.doc' files are not supported. Please save the document as a '.docx' file and try again.");
        } else if (['txt', 'md', 'text', 'html'].includes(fileExtension || '')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                if (content) {
                    // For plain text, convert newlines to <br> tags for HTML editor
                    const htmlContent = content.replace(/\n/g, '<br />');
                    showPreview(htmlContent, fileName);
                }
            };
            reader.onerror = () => {
                console.error("Failed to read file");
                alert("Error reading file. Please try again.");
            };
            reader.readAsText(file);
        } else {
            alert("Unsupported file type. Please upload a .txt, .md, .text, .html or .docx file.");
        }

        event.target.value = '';
    };
    
    return (
        <div className="p-8 h-full">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-100">Template Library</h1>
                {userRole === 'admin' && (
                    <div className="flex gap-4">
                         <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept=".txt,.md,.text,.doc,.docx,.html"
                        />
                        <button
                            onClick={handleUploadClick}
                            className="flex items-center bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            <UploadCloud className="mr-2 h-5 w-5" />
                            Upload Template
                        </button>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            <PlusCircle className="mr-2 h-5 w-5" />
                            Add New Template
                        </button>
                    </div>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {templates.map(template => (
                    <div key={template.id} className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 flex flex-col hover:border-blue-500/50 transition-all">
                        <div className="flex items-center mb-3">
                           <FileText className="h-5 w-5 text-blue-400 mr-3 flex-shrink-0" />
                           <h2 className="text-lg font-semibold text-gray-200 truncate">{template.name}</h2>
                        </div>
                        <p className="text-sm text-gray-400 flex-grow mb-4 line-clamp-3" dangerouslySetInnerHTML={{ __html: template.content }}></p>
                        <div>
                            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Placeholders</h3>
                            <div className="flex flex-wrap gap-2">
                                {template.placeholders.map(p => (
                                    <span key={p} className="bg-gray-700/80 text-gray-300 text-xs font-mono px-2 py-1 rounded">
                                        {`{{${p}}}`}
                                    </span>
                                ))}
                                 {template.placeholders.length === 0 && <span className="text-xs text-gray-500 italic">None</span>}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Manual Add Modal */}
             {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-6xl h-[90vh] shadow-2xl border border-gray-700 flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold">Add New Template</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">
                                <X />
                            </button>
                        </div>
                        <div className="space-y-4 flex-grow flex flex-col min-h-0">
                             <input
                                type="text"
                                placeholder="Template Name"
                                value={newTemplate.name}
                                onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                                className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-shrink-0"
                            />
                            <div className="flex-grow min-h-0">
                                <TemplateEditor 
                                    initialContent={newTemplate.content}
                                    onChange={(content) => setNewTemplate(t => ({...t, content}))}
                                    pageSize={newTemplate.pageSize}
                                    orientation={newTemplate.orientation}
                                    // Fix: Cast layout properties to the correct types to resolve TypeScript error.
                                    onLayoutChange={(layout) => setNewTemplate(t => ({
                                        ...t,
                                        ...(layout.pageSize && { pageSize: layout.pageSize as NonNullable<Template['pageSize']> }),
                                        ...(layout.orientation && { orientation: layout.orientation as NonNullable<Template['orientation']> })
                                    }))}
                                />
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={handleAddTemplate}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                Save Template
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Upload Preview Modal */}
            {previewTemplate && (
                 <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-6xl h-[90vh] shadow-2xl border border-gray-700 flex flex-col">
                        <div className="flex justify-between items-center mb-6 flex-shrink-0">
                            <h2 className="text-xl font-bold">Template Preview & Edit</h2>
                            <button onClick={() => setPreviewTemplate(null)} className="text-gray-400 hover:text-white">
                                <X />
                            </button>
                        </div>
                        <div className="flex flex-col gap-4 flex-grow min-h-0">
                            <input
                                type="text"
                                placeholder="Template Name"
                                value={previewTemplate.name}
                                onChange={(e) => setPreviewTemplate({ ...previewTemplate, name: e.target.value })}
                                className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-shrink-0"
                            />
                            <div className="flex-grow min-h-0">
                                <TemplateEditor
                                     initialContent={previewTemplate.content}
                                     onChange={(content) => setPreviewTemplate(t => t ? ({...t, content}) : null)}
                                     pageSize={previewTemplate.pageSize}
                                     orientation={previewTemplate.orientation}
                                     // Fix: Cast layout properties to the correct types to resolve TypeScript error.
                                     onLayoutChange={(layout) => setPreviewTemplate(t => t ? ({
                                        ...t,
                                        ...(layout.pageSize && { pageSize: layout.pageSize as NonNullable<Template['pageSize']> }),
                                        ...(layout.orientation && { orientation: layout.orientation as NonNullable<Template['orientation']> })
                                     }) : null)}
                                />
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-4 flex-shrink-0">
                             <button
                                onClick={() => setPreviewTemplate(null)}
                                className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmAddTemplate}
                                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                <Save className="mr-2" size={18} />
                                Save Template
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TemplateManager;