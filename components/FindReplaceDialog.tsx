import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, ChevronDown, ChevronUp, CaseSensitive } from 'lucide-react';

interface FindReplaceDialogProps {
    onFind: (term: string, caseSensitive: boolean, backwards: boolean) => void;
    onReplace: (replaceTerm: string) => void;
    onReplaceAll: (findTerm: string, replaceTerm: string, caseSensitive: boolean) => void;
    onClose: () => void;
}

const FindReplaceDialog: React.FC<FindReplaceDialogProps> = ({ onFind, onReplace, onReplaceAll, onClose }) => {
    const [findTerm, setFindTerm] = useState('');
    const [replaceTerm, setReplaceTerm] = useState('');
    const [caseSensitive, setCaseSensitive] = useState(false);

    const dialogRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    useEffect(() => {
        // Center the dialog on mount
        if (dialogRef.current) {
            const { innerWidth, innerHeight } = window;
            const { offsetWidth, offsetHeight } = dialogRef.current;
            setPosition({
                x: (innerWidth - offsetWidth) / 2,
                y: 100
            });
        }
    }, []);

    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        // Prevent drag from starting on input/button clicks
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement || e.target instanceof SVGElement || e.target instanceof HTMLSpanElement) {
            return;
        }
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }, [position]);

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y,
        });
    }, [isDragging, dragStart]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, handleMouseMove, handleMouseUp]);
    
    const handleReplaceClick = () => {
        onReplace(replaceTerm);
        onFind(findTerm, caseSensitive, false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onFind(findTerm, caseSensitive, e.shiftKey);
        } else if (e.key === 'Escape') {
            onClose();
        }
    };


    return (
        <div
            ref={dialogRef}
            className="absolute z-10 bg-gray-800 rounded-lg shadow-2xl border border-gray-600 text-gray-200 w-96"
            style={{ top: `${position.y}px`, left: `${position.x}px` }}
            onKeyDown={handleKeyDown}
        >
            <div
                className="flex justify-between items-center p-3 bg-gray-700 rounded-t-lg cursor-move"
                onMouseDown={handleMouseDown}
            >
                <h3 className="font-semibold">Find & Replace</h3>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-600">
                    <X size={16} />
                </button>
            </div>
            <div className="p-4 space-y-3">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Find"
                        value={findTerm}
                        onChange={(e) => setFindTerm(e.target.value)}
                        className="w-full bg-gray-900/50 border border-gray-600 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                    />
                     <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                        <button onClick={() => setCaseSensitive(!caseSensitive)} title="Case Sensitive" className={`p-1 rounded ${caseSensitive ? 'bg-blue-600 text-white' : 'hover:bg-gray-600'}`}>
                            <CaseSensitive size={16}/>
                        </button>
                        <span className="text-gray-500 mx-1">|</span>
                        <button onClick={() => onFind(findTerm, caseSensitive, true)} title="Find Previous" className="p-1 rounded hover:bg-gray-600"><ChevronUp size={16}/></button>
                        <button onClick={() => onFind(findTerm, caseSensitive, false)} title="Find Next" className="p-1 rounded hover:bg-gray-600"><ChevronDown size={16}/></button>
                    </div>
                </div>
                 <input
                    type="text"
                    placeholder="Replace with"
                    value={replaceTerm}
                    onChange={(e) => setReplaceTerm(e.target.value)}
                    className="w-full bg-gray-900/50 border border-gray-600 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex justify-end space-x-2 pt-2">
                     <button 
                        onClick={handleReplaceClick}
                        className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-1.5 px-4 rounded-md transition-colors text-sm"
                        disabled={!findTerm}
                    >
                        Replace
                    </button>
                    <button 
                        onClick={() => onReplaceAll(findTerm, replaceTerm, caseSensitive)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-4 rounded-md transition-colors text-sm"
                        disabled={!findTerm}
                    >
                        Replace All
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FindReplaceDialog;
