
import React, { useState } from 'react';
import {
    Bold, Italic, Underline, Strikethrough, Palette, PaintBucket,
    AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered,
    Link, Image, Table, Undo, Redo, Expand, Type, CaseSensitive,
    Quote, Minus, CalendarClock, Scissors, ClipboardCopy, ClipboardPaste,
    Scan, Eraser, Code, Printer, Indent, Outdent, Superscript, Subscript,
    Columns, FileText, FileSearch, Sparkles
} from 'lucide-react';

const ToolbarButton = ({ children, onClick, title, active = false }: { children: React.ReactNode, onClick: () => void, title: string, active?: boolean }) => (
    <button
        onClick={onClick}
        title={title}
        className={`p-2 rounded transition-colors focus:outline-none ${active ? 'bg-blue-600 text-white' : 'hover:bg-gray-600 focus:bg-gray-600'}`}
        onMouseDown={e => e.preventDefault()} // Prevent editor from losing focus
    >
        {children}
    </button>
);

const FONT_FAMILIES = ['Arial', 'Verdana', 'Helvetica', 'Times New Roman', 'Georgia', 'Garamond', 'Courier New', 'Calibri', 'Cambria', 'Futura', 'monospace'];
const FONT_SIZES = [
    { name: 'X-Small', value: '1' },
    { name: 'Small', value: '2' },
    { name: 'Normal', value: '3' },
    { name: 'Large', value: '4' },
    { name: 'X-Large', value: '5' },
    { name: 'XX-Large', value: '6' },
    { name: 'Huge', value: '7' },
];
const HEADING_LEVELS = [
    { name: 'Paragraph', value: 'p' },
    { name: 'Heading 1', value: 'h1' },
    { name: 'Heading 2', value: 'h2' },
    { name: 'Heading 3', value: 'h3' },
    { name: 'Heading 4', value: 'h4' },
];

interface EditorToolbarProps {
    onCommand: (command: string, value?: string) => void;
    pageSize?: string;
    orientation?: string;
    onLayoutChange?: (layout: { pageSize?: string; orientation?: string }) => void;
}


const EditorToolbar: React.FC<EditorToolbarProps> = ({ onCommand, pageSize = 'A4', orientation = 'Portrait', onLayoutChange }) => {
    const [activeTab, setActiveTab] = useState('Home');
    const [aiPrompt, setAiPrompt] = useState('');
    const tabs = ['File', 'Home', 'Insert', 'Format', 'Layout', 'Edit', 'View', 'AI'];

    const handleLink = () => {
        const url = prompt('Enter URL:');
        if (url) onCommand('createLink', url);
    };

    const handleImage = () => {
        const url = prompt('Enter Image URL:');
        if (url) onCommand('insertImage', url);
    };

    const handleTable = () => {
        const rows = prompt('Enter number of rows:', '2');
        const cols = prompt('Enter number of columns:', '2');
        if (rows && cols) {
            let table = '<table border="1" style="width:100%; border-collapse: collapse;">';
            for (let i = 0; i < parseInt(rows); i++) {
                table += '<tr>';
                for (let j = 0; j < parseInt(cols); j++) {
                    table += '<td style="border: 1px solid black; padding: 8px;">&nbsp;</td>';
                }
                table += '</tr>';
            }
            table += '</table>';
            onCommand('insertHTML', table);
        }
    };

    const handleGenerate = () => {
        if (aiPrompt.trim()) {
            onCommand('ai_generate', aiPrompt);
            setAiPrompt('');
        }
    };


    return (
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-t-xl border-b border-gray-700 p-2 text-gray-200">
            <div className="flex border-b border-gray-700 mb-2">
                {tabs.map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 min-h-[40px]">
                {activeTab === 'File' && (
                    <div className="flex items-center p-1 rounded bg-gray-900/50">
                        <ToolbarButton onClick={() => onCommand('print')} title="Print"><Printer size={18} /></ToolbarButton>
                    </div>
                )}
                {activeTab === 'Home' && (
                    <>
                        <div className="flex items-center gap-2 p-1 rounded bg-gray-900/50">
                            <select onChange={e => onCommand('formatBlock', e.target.value)} title="Styles" className="bg-gray-700 text-sm rounded p-1.5 focus:outline-none">
                                {HEADING_LEVELS.map(h => <option key={h.value} value={h.value}>{h.name}</option>)}
                            </select>
                        </div>
                         <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <ToolbarButton onClick={() => onCommand('bold')} title="Bold"><Bold size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('italic')} title="Italic"><Italic size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('underline')} title="Underline"><Underline size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('strikethrough')} title="Strikethrough"><Strikethrough size={18} /></ToolbarButton>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center gap-2 p-1 rounded bg-gray-900/50">
                            <select onChange={e => onCommand('fontName', e.target.value)} title="Font Family" className="bg-gray-700 text-sm rounded p-1.5 focus:outline-none">
                                {FONT_FAMILIES.map(font => <option key={font} value={font}>{font}</option>)}
                            </select>
                            <select onChange={e => onCommand('fontSize', e.target.value)} defaultValue="3" title="Font Size" className="bg-gray-700 text-sm rounded p-1.5 focus:outline-none">
                                {FONT_SIZES.map(size => <option key={size.value} value={size.value}>{size.name}</option>)}
                            </select>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                         <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <label title="Text Color" className="p-2 hover:bg-gray-600 rounded cursor-pointer relative">
                                <Palette size={18} />
                                <input type="color" className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer" onInput={e => onCommand('foreColor', (e.target as HTMLInputElement).value)} />
                            </label>
                            <label title="Highlight Color" className="p-2 hover:bg-gray-600 rounded cursor-pointer relative">
                                <PaintBucket size={18} />
                                <input type="color" className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer" onInput={e => onCommand('hiliteColor', (e.target as HTMLInputElement).value)} />
                            </label>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <ToolbarButton onClick={() => onCommand('justifyLeft')} title="Align Left"><AlignLeft size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('justifyCenter')} title="Align Center"><AlignCenter size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('justifyRight')} title="Align Right"><AlignRight size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('justifyFull')} title="Justify"><AlignJustify size={18} /></ToolbarButton>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <ToolbarButton onClick={() => onCommand('insertUnorderedList')} title="Bulleted List"><List size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('insertOrderedList')} title="Numbered List"><ListOrdered size={18} /></ToolbarButton>
                        </div>
                    </>
                )}
                {activeTab === 'Insert' && (
                    <div className="flex items-center p-1 rounded bg-gray-900/50">
                        <ToolbarButton onClick={handleLink} title="Insert Link"><Link size={18} /></ToolbarButton>
                        <ToolbarButton onClick={handleImage} title="Insert Image"><Image size={18} /></ToolbarButton>
                        <ToolbarButton onClick={handleTable} title="Insert Table"><Table size={18} /></ToolbarButton>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => onCommand('formatBlock', 'blockquote')} title="Blockquote"><Quote size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('insertHorizontalRule')} title="Horizontal Line"><Minus size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('insertHTML', new Date().toLocaleString())} title="Insert Date/Time"><CalendarClock size={18} /></ToolbarButton>
                    </div>
                )}
                 {activeTab === 'Format' && (
                     <div className="flex items-center p-1 rounded bg-gray-900/50">
                        <ToolbarButton onClick={() => onCommand('superscript')} title="Superscript"><Superscript size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('subscript')} title="Subscript"><Subscript size={18} /></ToolbarButton>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => onCommand('removeFormat')} title="Clear Formatting"><Eraser size={18} /></ToolbarButton>
                    </div>
                )}
                 {activeTab === 'Layout' && (
                    <>
                        <div className="flex items-center gap-2 p-1 rounded bg-gray-900/50">
                            <div title="Page Size" className="bg-gray-700 text-sm rounded p-1.5 focus:outline-none px-4">
                                A4
                            </div>
                            <select 
                                value={orientation} 
                                onChange={e => onLayoutChange?.({ orientation: e.target.value })} 
                                title="Orientation" 
                                className="bg-gray-700 text-sm rounded p-1.5 focus:outline-none"
                            >
                                <option value="Portrait">Portrait</option>
                                <option value="Landscape">Landscape</option>
                            </select>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <ToolbarButton onClick={() => onCommand('setColumns', '1')} title="One Column"><Columns size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('setColumns', '2')} title="Two Columns"><Columns size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('setColumns', '3')} title="Three Columns"><Columns size={18} /></ToolbarButton>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                            <ToolbarButton onClick={() => onCommand('indent')} title="Increase Indent"><Indent size={18} /></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('outdent')} title="Decrease Indent"><Outdent size={18} /></ToolbarButton>
                        </div>
                    </>
                )}
                {activeTab === 'Edit' && (
                     <div className="flex items-center p-1 rounded bg-gray-900/50">
                        <ToolbarButton onClick={() => onCommand('undo')} title="Undo"><Undo size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('redo')} title="Redo"><Redo size={18} /></ToolbarButton>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => onCommand('cut')} title="Cut"><Scissors size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('copy')} title="Copy"><ClipboardCopy size={18} /></ToolbarButton>
                        <ToolbarButton onClick={() => onCommand('paste')} title="Paste"><ClipboardPaste size={18} /></ToolbarButton>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => onCommand('selectAll')} title="Select All"><Scan size={18} /></ToolbarButton>
                         <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => onCommand('toggleFindReplace')} title="Find & Replace"><FileSearch size={18} /></ToolbarButton>
                    </div>
                )}
                 {activeTab === 'View' && (
                     <div className="flex items-center p-1 rounded bg-gray-900/50">
                        <ToolbarButton onClick={() => onCommand('toggleSourceView')} title="View Source"><Code size={18} /></ToolbarButton>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <ToolbarButton onClick={() => {
                            const editor = document.querySelector('.p-8.h-full.flex.flex-col')?.parentElement;
                            if (editor && document.fullscreenEnabled) {
                                if (!document.fullscreenElement) {
                                    editor.requestFullscreen();
                                } else {
                                    document.exitFullscreen();
                                }
                            }
                        }} title="Fullscreen">
                            <Expand size={18} />
                        </ToolbarButton>
                    </div>
                )}
                 {activeTab === 'AI' && (
                     <>
                        <div className="flex items-center p-1 rounded bg-gray-900/50">
                             <span className="text-xs font-semibold text-gray-400 ml-2 mr-3 uppercase">Transform Selection</span>
                            <ToolbarButton onClick={() => onCommand('ai_summarize')} title="Summarize"><div className="flex items-center gap-2 text-sm">Summarize</div></ToolbarButton>
                            <ToolbarButton onClick={() => onCommand('ai_improve')} title="Improve Writing"><div className="flex items-center gap-2 text-sm">Improve Writing</div></ToolbarButton>
                             <ToolbarButton onClick={() => onCommand('ai_formal')} title="Make Formal"><div className="flex items-center gap-2 text-sm">Make Formal</div></ToolbarButton>
                              <ToolbarButton onClick={() => onCommand('ai_concise')} title="Make Concise"><div className="flex items-center gap-2 text-sm">Make Concise</div></ToolbarButton>
                        </div>
                        <div className="h-6 w-px bg-gray-600 mx-2"></div>
                        <div className="flex items-center p-1 rounded bg-gray-900/50 w-full max-w-lg">
                            <input
                                type="text"
                                placeholder="Enter a prompt to generate text..."
                                value={aiPrompt}
                                onChange={e => setAiPrompt(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                                className="bg-gray-700 text-sm rounded-l p-1.5 focus:outline-none w-full"
                            />
                            <button
                                onClick={handleGenerate}
                                title="Generate with AI"
                                className="p-2 rounded-r bg-blue-600 hover:bg-blue-700 text-white transition-colors focus:outline-none flex items-center"
                                onMouseDown={e => e.preventDefault()}
                            >
                                <Sparkles size={16} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default EditorToolbar;