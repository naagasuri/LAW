import React, { useRef, useEffect, useState } from 'react';
import EditorToolbar from './EditorToolbar';
import FindReplaceDialog from './FindReplaceDialog';
import type { Template } from '../types';

// Fix: Add find to the Window interface to fix TypeScript errors.
declare global {
    interface Window {
        find(aString: string, aCaseSensitive?: boolean, aBackwards?: boolean, aWrapAround?: boolean, aWholeWord?: boolean, aSearchInFrames?: boolean, aShowDialog?: boolean): boolean;
    }
}

interface TemplateEditorProps {
    initialContent: string;
    onChange: (content: string) => void;
    pageSize: NonNullable<Template['pageSize']>;
    orientation: NonNullable<Template['orientation']>;
    onLayoutChange: (layout: { pageSize?: string; orientation?: string }) => void;
}

const TemplateEditor: React.FC<TemplateEditorProps> = ({ initialContent, onChange, pageSize, orientation, onLayoutChange }) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const [isSourceView, setIsSourceView] = useState(false);
    const [sourceContent, setSourceContent] = useState('');
    const [isFindReplaceVisible, setIsFindReplaceVisible] = useState(false);

    const pageLayoutClass = `page-${pageSize.toLowerCase()}-${orientation.toLowerCase()}`;
    const sourceLayoutClass = `source-${pageSize.toLowerCase()}-${orientation.toLowerCase()}`;
    const pageHostClass = `page-host ${orientation === 'Portrait' ? 'page-host-portrait' : 'page-host-landscape'}`;
    
    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== initialContent) {
            editorRef.current.innerHTML = initialContent;
        }
        // Only run this when the initial content changes from the outside
    }, [initialContent]);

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
        
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };
    
    const executeCommand = (command: string, value?: string) => {
        if (command === 'setColumns' && value) {
            applyColumnLayout(parseInt(value, 10));
            return;
        }

        if (command === 'toggleSourceView') {
            if (!isSourceView) {
                // Entering source view
                setSourceContent(editorRef.current?.innerHTML || '');
            } else {
                // Exiting source view
                if (editorRef.current) {
                    editorRef.current.innerHTML = sourceContent;
                    onChange(sourceContent); // Propagate change on exit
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
            // Trigger onChange after command execution
            onChange(editorRef.current.innerHTML);
        }
    };

    // Find and Replace Handlers
    const handleFind = (term: string, cs: boolean, backwards: boolean) => {
        if (!editorRef.current || !term) return;
        editorRef.current.focus();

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
            selection?.collapse(editorRef.current, backwards ? 1 : 0);
            window.find(term, cs, backwards);
        }
    };

    const handleReplace = (replaceTerm: string) => {
        if (!editorRef.current) return;
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed) {
            document.execCommand('insertText', false, replaceTerm);
            onChange(editorRef.current.innerHTML); // Manually trigger onchange
        }
    };
    
    const handleReplaceAll = (findTerm: string, replaceTerm: string, cs: boolean) => {
        if (!editorRef.current || !findTerm) return;
        editorRef.current.focus();
        
        const selection = window.getSelection();
        selection?.collapse(editorRef.current, 0); 

        while(window.find(findTerm, cs)) {
            document.execCommand('insertText', false, replaceTerm);
            selection?.collapseToEnd();
        }
        onChange(editorRef.current.innerHTML); // Manually trigger onchange
    };


    const handleContentChange = (e: React.FormEvent<HTMLDivElement>) => {
        onChange(e.currentTarget.innerHTML);
    };

    const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setSourceContent(e.target.value);
        // Also update the parent component's state in real-time
        onChange(e.target.value);
    }

    return (
        <div className="bg-gray-800/50 rounded-xl border border-gray-700 h-full flex flex-col overflow-hidden relative">
            <EditorToolbar
                onCommand={executeCommand}
                pageSize={pageSize}
                orientation={orientation}
                onLayoutChange={onLayoutChange}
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
                    onChange={handleSourceChange}
                    className={`source-view-container ${sourceLayoutClass} ${isSourceView ? '' : 'hidden'}`}
                    aria-label="HTML Source Editor"
                />
                <div
                    ref={editorRef}
                    contentEditable={true}
                    onInput={handleContentChange}
                    className={`page-container ${pageLayoutClass} ${isSourceView ? 'hidden' : ''}`}
                    suppressContentEditableWarning={true}
                    aria-label="Rich Text Editor"
                >
                </div>
            </div>
        </div>
    );
};

export default TemplateEditor;