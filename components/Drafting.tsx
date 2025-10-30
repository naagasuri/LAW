import React, { useState, useEffect, useCallback } from 'react';
import type { Template, AllClientsData, ClientData } from '../types';
import { ChevronDown, FileText } from 'lucide-react';
import RichTextEditor from './RichTextEditor';

interface DraftingProps {
    templates: Template[];
}

const Drafting: React.FC<DraftingProps> = ({ templates }) => {
    const [clientName, setClientName] = useState('');
    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
    const [allClientsData, setAllClientsData] = useState<AllClientsData>(() => {
        // Load client data from localStorage on initial render
        try {
            const savedData = localStorage.getItem('lexicraft_allClientsData');
            return savedData ? JSON.parse(savedData) : {};
        } catch (error) {
            console.error("Failed to parse client data from localStorage", error);
            return {};
        }
    });
    const [formData, setFormData] = useState<ClientData>({});
    const [isEditorVisible, setIsEditorVisible] = useState(false);

    const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

    useEffect(() => {
        // Save all client data to localStorage whenever it's updated
        try {
            localStorage.setItem('lexicraft_allClientsData', JSON.stringify(allClientsData));
        } catch (error) {
            console.error("Failed to save client data to localStorage", error);
        }
    }, [allClientsData]);

    useEffect(() => {
        // This effect manages the form data based on the current client and template.
        // It ensures the correct form fields are displayed and populated with any saved client data.
        const clientDataForForm = (clientName && allClientsData[clientName]) || {};

        if (selectedTemplate) {
            const templateDrivenFormData: ClientData = {};
            selectedTemplate.placeholders.forEach(p => {
                templateDrivenFormData[p] = clientDataForForm[p] || '';
            });
            setFormData(templateDrivenFormData);
        } else {
            // If no template is selected, form is either the client's general data or empty.
            setFormData(clientDataForForm);
        }
    }, [clientName, selectedTemplate, allClientsData]);


    const handleInputChange = (placeholder: string, value: string) => {
        const newFormData = { ...formData, [placeholder]: value };
        setFormData(newFormData);

        if (clientName) {
            setAllClientsData(prev => ({
                ...prev,
                [clientName]: { ...prev[clientName], ...newFormData }
            }));
        }
    };

    const showEditor = () => {
        if (!selectedTemplate) return;
        setIsEditorVisible(true);
    };

    const handleBackToForm = useCallback(() => {
        setIsEditorVisible(false);
    }, []);

    if (isEditorVisible && selectedTemplate) {
        return <RichTextEditor 
                    templateContent={selectedTemplate.content} 
                    data={formData} 
                    onBack={handleBackToForm} 
                    clientName={clientName}
                    pageSize={selectedTemplate.pageSize}
                    orientation={selectedTemplate.orientation || 'Portrait'}
                />;
    }

    return (
        <div className="flex h-full">
            <div className="flex-1 p-8 overflow-auto">
                <h1 className="text-3xl font-bold text-gray-100 mb-6">Create a New Document</h1>
                <div className="space-y-6 max-w-4xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <div className="flex justify-between items-baseline mb-2">
                                <label htmlFor="client-name" className="block text-sm font-medium text-gray-400">Client Name</label>
                                {!clientName && (
                                    <span className="text-xs text-red-500">Please enter client name to continue</span>
                                )}
                            </div>
                            <input
                                id="client-name"
                                type="text"
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                                placeholder="Enter client's full name"
                                className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Select Template</label>
                            <div className="relative">
                                <select
                                    value={selectedTemplateId || ''}
                                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                                    className="w-full appearance-none bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                >
                                    <option value="" disabled>Select a template</option>
                                    {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500 pointer-events-none" />
                            </div>
                        </div>
                    </div>

                    {selectedTemplate && (
                        <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700">
                            <h2 className="text-xl font-semibold mb-6">Fill in Template Details</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                {selectedTemplate.placeholders.map(placeholder => (
                                    <div key={placeholder}>
                                        <label className="block text-sm font-medium text-gray-400 mb-2 capitalize">{placeholder.replace(/_/g, ' ')}</label>
                                        <textarea
                                            value={formData[placeholder] || ''}
                                            onChange={(e) => handleInputChange(placeholder, e.target.value)}
                                            rows={3}
                                            className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="mt-8 flex justify-end">
                                <button
                                    onClick={showEditor}
                                    className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                                >
                                    <FileText className="mr-2" size={18}/>
                                    Generate Document
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Drafting;