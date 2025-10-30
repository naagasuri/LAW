
import React from 'react';
import { Sparkles } from 'lucide-react';

interface AILoadingOverlayProps {
    message?: string;
}

const AILoadingOverlay: React.FC<AILoadingOverlayProps> = ({ message = "AI is thinking..." }) => (
    <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 transition-opacity duration-300">
        <Sparkles className="h-12 w-12 text-blue-400 animate-pulse" />
        <p className="mt-4 text-lg font-semibold text-gray-300">{message}</p>
    </div>
);

export default AILoadingOverlay;
