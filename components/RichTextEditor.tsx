import React, { useRef, useEffect, useState } from 'react';
import EditorToolbar from './EditorToolbar';
import FindReplaceDialog from './FindReplaceDialog';
import AILoadingOverlay from './AILoadingOverlay';
import { ArrowLeft, Download, ChevronDown, FileText } from 'lucide-react';
import type { ClientData, Template } from '../types';
import { generateText, transformText } from '../services/geminiService';

// Fix: Add find to the Window interface to fix TypeScript errors.
declare global {
    interface Window {
        find(aString: string, aCaseSensitive?: boolean, aBackwards?: boolean, aWrapAround?: boolean, aWholeWord?: boolean, aSearchInFrames?: boolean, aShowDialog?: boolean): boolean;
        jspdf: any;
        html2canvas: any;
        htmlToDocx: any;
    }
}

interface CustomRichTextEditorProps {
    templateContent: string;
    data: ClientData;
    onBack: () => void;
    clientName: string;
    pageSize: NonNullable<Template['pageSize']>;
    orientation: NonNullable<Template['orientation']>;
}

const CustomRichTextEditor: React.FC<CustomRichTextEditorProps> = ({ templateContent, data, onBack, clientName, pageSize: initialPageSize, orientation: initialOrientation }) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const downloadMenuRef = useRef<HTMLDivElement>(null);
    const [isSourceView, setIsSourceView] = useState(false);
    const [sourceContent, setSourceContent] = useState('');
    const [isFindReplaceVisible, setIsFindReplaceVisible] = useState(false);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);

    const [pageSize, setPageSize] = useState(initialPageSize);
    const [orientation, setOrientation] = useState(initialOrientation);
    
    const pageLayoutClass = `page-${pageSize.toLowerCase()}-${orientation.toLowerCase()}`;
    const sourceLayoutClass = `source-${pageSize.toLowerCase()}-${orientation.toLowerCase()}`;
    const pageHostClass = `page-host ${orientation === 'Portrait' ? 'page-host-portrait' : 'page-host-landscape'}`;

    useEffect(() => {
        if (editorRef.current) {
            // A simple regex to check for the presence of any HTML tag.
            const isHtml = /<[a-z][\s\S]*>/i.test(templateContent);

            let finalHtml: string;

            // Function to create the non-editable placeholder span.
            // It escapes the value and handles newlines within the value.
            const createPlaceholderSpan = (value: string): string => {
                const processedValue = value
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/\n/g, '<br />');
                return `&nbsp;<span contenteditable="false" style="background-color: #2D3748; color: #A0AEC0; border: 1px solid #4A5568; border-radius: 9999px; padding: 2px 8px; font-family: monospace; font-size: 0.9em; user-select: none; display: inline-block;">${processedValue}</span>&nbsp;`;
            };
            
            if (isHtml) {
                // If the template is already HTML, just substitute the placeholders.
                finalHtml = templateContent.replace(/{{([a-zA-Z0-9_]+)}}/g, (match, placeholderName) => {
                    const value = data[placeholderName] || `[${placeholderName}]`;
                    return createPlaceholderSpan(value);
                });
            } else {
                // If the template is plain text, convert it to HTML with paragraphs.
                const paragraphs = templateContent.split(/\n\s*\n/);
                finalHtml = paragraphs.map(para => {
                    if (para.trim() === '') {
                        return '<p><br></p>';
                    }

                    // Split paragraph by placeholders to isolate them from regular text
                    const parts = para.split(/({{.*?}})/g);
                    
                    const processedParts = parts.map(part => {
                        const match = part.match(/^{{([a-zA-Z0-9_]+)}}$/);
                        if (match) {
                            // This part is a placeholder e.g., '{{name}}'
                            const placeholderName = match[1];
                            const value = data[placeholderName] || `[${placeholderName}]`;
                            return createPlaceholderSpan(value);
                        } else if (part) {
                            // This part is regular text
                            return part
                                .replace(/&/g, '&amp;')
                                .replace(/</g, '&lt;')
                                .replace(/>/g, '&gt;')
                                .replace(/\n/g, '<br />');
                        }
                        return '';
                    });

                    return `<p>${processedParts.join('')}</p>`;
                }).join('');
            }
            
            // Cleanup: remove multiple consecutive empty paragraphs that might result from the conversion.
            finalHtml = finalHtml.replace(/(<p><br\s*\/?>\s*<\/p>\s*){2,}/g, '<p><br></p>');

            editorRef.current.innerHTML = finalHtml;
        }
    }, [templateContent, data]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
                setIsDownloadMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const applyColumnLayout = (cols: number) => {
        if (isSourceView || !editorRef.current) return;
        editorRef.current.focus();

        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        let columnWrapper: HTMLElement | null = null;
        let node = selection.getRangeAt(0).commonAncestorContainer;
        while (node && node !== editorRef.current) {
            if (node.nodeType === Node.ELEMENT_NODE) {
                const el = node as HTMLElement;
                if (el.className.includes('editor-cols-')) {
                    columnWrapper = el;
                    break;
                }
            }
            node = node.parentNode;
        }

        if (columnWrapper) {
            if (cols === 1) {
                const range = document.createRange();
                range.selectNode(columnWrapper);
                selection.removeAllRanges();
                selection.addRange(range);
                document.execCommand('insertHTML', false, columnWrapper.innerHTML);
            } else {
                columnWrapper.className = columnWrapper.className.replace(/editor-cols-\d/g, `editor-cols-${cols}`);
                columnWrapper.style.columnCount = `${cols}`;
            }
        } else {
            if (cols > 1 && !selection.isCollapsed) {
                const range = selection.getRangeAt(0);
                const selectedContent = range.cloneContents();
                if (selectedContent.textContent?.trim() === "") return;

                const tempDiv = document.createElement('div');
                tempDiv.appendChild(selectedContent);
                const selectedHTML = tempDiv.innerHTML;
                
                const wrappedHTML = `<div class="editor-cols-${cols}" style="column-count: ${cols}; column-gap: 40px; margin-bottom: 1em;">${selectedHTML}</div>`;
                document.execCommand('insertHTML', false, wrappedHTML);
            }
        }
    };
    
    const handleLayoutChange = (layout: { pageSize?: string; orientation?: string }) => {
        if (layout.pageSize) {
            setPageSize(layout.pageSize as NonNullable<Template['pageSize']>);
        }
        if (layout.orientation) {
            setOrientation(layout.orientation as NonNullable<Template['orientation']>);
        }
    };

    const executeAICommand = async (command: string, prompt?: string) => {
        if (isSourceView || !editorRef.current) return;
        editorRef.current.focus();

        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        const selectedText = range ? range.toString().trim() : '';

        if (command !== 'ai_generate' && !selectedText) {
            alert("Please select some text to use this AI feature.");
            return;
        }

        setLoadingMessage('AI is processing...');
        setIsAiLoading(true);
        try {
            let result = '';
            if (command === 'ai_generate') {
                if (!prompt) {
                    alert("Please enter a prompt for the AI to generate text.");
                    return;
                }
                result = await generateText(prompt, editorRef.current.innerText);
            } else {
                const transformation = command.replace('ai_', '') as 'summarize' | 'improve' | 'formal' | 'concise';
                result = await transformText(selectedText, transformation);
            }
            
            if (range) {
                selection?.removeAllRanges();
                selection?.addRange(range);
            }
            // Sanitize result to be inserted as HTML
            const sanitizedResult = result.replace(/\n/g, '<br />');
            document.execCommand('insertHTML', false, sanitizedResult);

        } catch (error) {
            console.error("AI command failed:", error);
            alert("The AI command failed. Please check the console for details.");
        } finally {
            setIsAiLoading(false);
        }
    };

    const executeCommand = (command: string, value?: string) => {
        if (command.startsWith('ai_')) {
            executeAICommand(command, value);
            return;
        }

        if (command === 'setColumns' && value) {
            applyColumnLayout(parseInt(value, 10));
            return;
        }
        
        if (command === 'toggleSourceView') {
            if (!isSourceView) {
                setSourceContent(editorRef.current?.innerHTML || '');
            } else {
                if (editorRef.current) {
                    editorRef.current.innerHTML = sourceContent;
                }
            }
            setIsSourceView(!isSourceView);
            return;
        }

        if (command === 'toggleFindReplace') {
            setIsFindReplaceVisible(prev => !prev);
            return;
        }

        if (command === 'print') {
            if (editorRef.current) {
                const content = editorRef.current.innerHTML;
                const iframe = document.createElement('iframe');
                iframe.style.position = 'absolute';
                iframe.style.width = '0';
                iframe.style.height = '0';
                iframe.style.border = '0';
                document.body.appendChild(iframe);
                const doc = iframe.contentWindow?.document;
                if (doc) {
                    // Styles are now handled globally by @media print
                    doc.open();
                    doc.write(`<html><head><title>Print</title></head><body>${content}</body></html>`);
                    doc.close();
                    iframe.contentWindow?.focus();
                    iframe.contentWindow?.print();
                    document.body.removeChild(iframe);
                }
            }
            return;
        }

        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

        document.execCommand(command, false, value);
        
        if (editorRef.current && !isSourceView) {
            editorRef.current.focus();
            if (selection && range) {
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    };

    // Find and Replace Handlers
    const handleFind = (term: string, cs: boolean, backwards: boolean) => {
        if (!editorRef.current || !term) return;
        editorRef.current.focus();

        // Workaround for Firefox which doesn't automatically re-focus inside the editor
        const selection = window.getSelection();
        if (selection && !editorRef.current.contains(selection.anchorNode)) {
            selection.removeAllRanges();
            const range = document.createRange();
            range.selectNodeContents(editorRef.current);
            selection.addRange(range);
            selection.collapse(editorRef.current, backwards ? 1 : 0);
        }
        
        const found = window.find(term, cs, backwards);
        if (!found) {
            // If not found, wrap around and search from the beginning/end
            selection?.collapse(editorRef.current, backwards ? 1 : 0);
            window.find(term, cs, backwards);
        }
    };

    const handleReplace = (replaceTerm: string) => {
        if (!editorRef.current) return;
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed) {
            document.execCommand('insertText', false, replaceTerm);
        }
    };

    const handleReplaceAll = (findTerm: string, replaceTerm: string, cs: boolean) => {
        if (!editorRef.current || !findTerm) return;
        editorRef.current.focus();
        
        const selection = window.getSelection();
        selection?.collapse(editorRef.current, 0); // Start from the beginning

        while(window.find(findTerm, cs)) {
            document.execCommand('insertText', false, replaceTerm);
            selection?.collapseToEnd(); // Prevent infinite loops
        }
    };
    
    const handleDownloadPdf = async () => {
        if (!editorRef.current || !window.jspdf || !window.html2canvas) {
            alert('Editor content or required download libraries are not available.');
            return;
        }

        setLoadingMessage('Generating PDF...');
        setIsAiLoading(true);
        setIsDownloadMenuOpen(false);

        const { jsPDF } = window.jspdf;
        const contentNode = editorRef.current;
        
        const clonedNode = contentNode.cloneNode(true) as HTMLElement;

        const chips = clonedNode.querySelectorAll('span[contenteditable="false"]');
        chips.forEach(chip => {
            const text = document.createTextNode(chip.textContent || '');
            chip.parentNode?.replaceChild(text, chip);
        });

        clonedNode.style.position = 'absolute';
        clonedNode.style.left = '-9999px';
        clonedNode.style.top = '0';
        clonedNode.style.width = `${contentNode.offsetWidth}px`;
        document.body.appendChild(clonedNode);
        
        try {
            const canvas = await window.html2canvas(clonedNode, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });
            
            document.body.removeChild(clonedNode);

            const imgData = canvas.toDataURL('image/png');
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;

            const pdf = orientation === 'Portrait'
                ? new jsPDF('p', 'pt', 'a4')
                : new jsPDF('l', 'pt', 'a4');
            
            const pdfPageWidth = pdf.internal.pageSize.getWidth();
            const pdfPageHeight = pdf.internal.pageSize.getHeight();

            const ratio = imgWidth / pdfPageWidth;
            const scaledImgHeight = imgHeight / ratio;

            let heightLeft = scaledImgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, scaledImgHeight);
            heightLeft -= pdfPageHeight;

            while (heightLeft > 0) {
                position -= pdfPageHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfPageWidth, scaledImgHeight);
                heightLeft -= pdfPageHeight;
            }
            
            const fileName = `${clientName.replace(/\s+/g, '_')}_document_${new Date().toISOString().split('T')[0]}.pdf`;
            pdf.save(fileName);

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF. Please check the console for details.');
            if (document.body.contains(clonedNode)) {
                document.body.removeChild(clonedNode);
            }
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleDownloadDocx = async () => {
        if (!editorRef.current || !window.htmlToDocx) {
            alert('Editor content or required download libraries are not available.');
            return;
        }
    
        setLoadingMessage("Generating Word Document...");
        setIsAiLoading(true);
        setIsDownloadMenuOpen(false);
    
        const contentNode = editorRef.current;
        const clonedNode = contentNode.cloneNode(true) as HTMLElement;
    
        // Replace placeholder spans with plain text
        const chips = clonedNode.querySelectorAll('span[contenteditable="false"]');
        chips.forEach(chip => {
            const text = document.createTextNode(chip.textContent || '');
            chip.parentNode?.replaceChild(text, chip);
        });
    
        // Flatten column layouts as they are not supported well in DOCX conversion
        const columnDivs = clonedNode.querySelectorAll('div[class*="editor-cols-"]');
        columnDivs.forEach(div => {
            const parent = div.parentNode;
            if (parent) {
                // Move all children of the div to be siblings before the div
                while (div.firstChild) {
                    parent.insertBefore(div.firstChild, div);
                }
                // Remove the now-empty div
                parent.removeChild(div);
            }
        });
        
        const htmlString = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>${clonedNode.innerHTML}</body></html>`;
    
        try {
            const fileBuffer = await window.htmlToDocx.asBlob(htmlString, {
                orientation: orientation.toLowerCase(),
                margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 }, // 1 inch = 1440 twentieths of a point
            });
    
            const fileName = `${clientName.replace(/\s+/g, '_')}_document_${new Date().toISOString().split('T')[0]}.docx`;
    
            const link = document.createElement('a');
            link.href = URL.createObjectURL(fileBuffer);
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
    
        } catch (error) {
            console.error('Error generating DOCX:', error);
            alert('Failed to generate Word document. Please check the console for details.');
        } finally {
            setIsAiLoading(false);
        }
    };


    return (
        <div className="p-8 h-full flex flex-col">
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <button onClick={onBack} className="flex items-center text-sm text-blue-400 hover:text-blue-300">
                    <ArrowLeft size={16} className="mr-2" /> Back to Form
                </button>
                <div className="relative" ref={downloadMenuRef}>
                    <button
                        onClick={() => setIsDownloadMenuOpen(prev => !prev)}
                        className="flex items-center bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                    >
                        <Download size={16} className="mr-2" />
                        Download
                        <ChevronDown size={16} className={`ml-2 transition-transform ${isDownloadMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isDownloadMenuOpen && (
                        <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-gray-700 ring-1 ring-black ring-opacity-5 z-20">
                            <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                <button
                                    onClick={handleDownloadPdf}
                                    className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-200 hover:bg-gray-600"
                                    role="menuitem"
                                >
                                    <FileText size={16} className="mr-3 text-red-400" />
                                    Download as PDF
                                </button>
                                <button
                                    onClick={handleDownloadDocx}
                                    className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-200 hover:bg-gray-600"
                                    role="menuitem"
                                >
                                    <FileText size={16} className="mr-3 text-blue-400" />
                                    Download as Word (.docx)
                                </button>
                                <button
                                    onClick={handleDownloadDocx}
                                    className="w-full text-left flex items-center px-4 py-2 text-sm text-gray-200 hover:bg-gray-600"
                                    role="menuitem"
                                >
                                   <FileText size={16} className="mr-3 text-yellow-400" />
                                    Open with Google Docs
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-gray-800/50 rounded-xl border border-gray-700 flex-grow flex flex-col overflow-hidden relative">
                {isAiLoading && <AILoadingOverlay message={loadingMessage} />}
                <EditorToolbar 
                    onCommand={executeCommand}
                    pageSize={pageSize}
                    orientation={orientation}
                    onLayoutChange={handleLayoutChange}
                />
                
                {isFindReplaceVisible && (
                    <FindReplaceDialog
                        onFind={handleFind}
                        onReplace={handleReplace}
                        onReplaceAll={handleReplaceAll}
                        onClose={() => setIsFindReplaceVisible(false)}
                    />
                )}

                <div className={`${pageHostClass} flex-grow overflow-auto`}>
                    <textarea
                        value={sourceContent}
                        onChange={(e) => setSourceContent(e.target.value)}
                        className={`source-view-container ${sourceLayoutClass} ${isSourceView ? '' : 'hidden'}`}
                    />
                    <div
                        ref={editorRef}
                        contentEditable={true}
                        className={`page-container ${pageLayoutClass} ${isSourceView ? 'hidden' : ''}`}
                        suppressContentEditableWarning={true}
                    >
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomRichTextEditor;