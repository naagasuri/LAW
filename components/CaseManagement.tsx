
import React, { useState } from 'react';
import type { Case, User } from '../types';
import { Search, PlusCircle, X, ShieldCheck, AlertTriangle, Sparkles } from 'lucide-react';
import { analyzeGrievance } from '../services/geminiService';
import AILoadingOverlay from './AILoadingOverlay';

interface CaseManagementProps {
    userRole: 'admin' | 'user';
}

const initialCases: Case[] = [
    { id: '1', caseNumber: 'C-2024-101', clientName: 'John Doe', status: 'Open', lastUpdated: '2024-07-28' },
    { id: '2', caseNumber: 'C-2024-102', clientName: 'Jane Smith', status: 'Closed', lastUpdated: '2024-07-25' },
    { id: '3', caseNumber: 'C-2024-103', clientName: 'Peter Jones', status: 'Pending', lastUpdated: '2024-07-29' },
    { id: '4', caseNumber: 'C-2023-554', clientName: 'Alice Williams', status: 'Open', lastUpdated: '2024-07-20' },
];

const initialUsers: User[] = [
    { id: '1', userId: 'U-2024-001', name: 'Emily Carter', status: 'Pending Grievance', lastActive: '2024-07-29', templatesUsed: 42, revenueGenerated: 1260, timeSpent: '15h 30m', grievance: 'Generated document had incorrect formatting and placeholder data was missing.' },
    { id: '2', userId: 'U-2024-002', name: 'Benjamin Lee', status: 'Active', lastActive: '2024-07-28', templatesUsed: 15, revenueGenerated: 450, timeSpent: '6h 15m' },
    { id: '3', userId: 'U-2024-003', name: 'Olivia Garcia', status: 'Suspended', lastActive: '2024-07-20', templatesUsed: 5, revenueGenerated: 150, timeSpent: '2h 05m' },
    { id: '4', userId: 'U-2024-004', name: 'Daniel Chen', status: 'Active', lastActive: '2024-07-29', templatesUsed: 88, revenueGenerated: 2640, timeSpent: '32h 45m' },
]

const CaseManagement: React.FC<CaseManagementProps> = ({ userRole }) => {
    // State for both roles
    const [cases, setCases] = useState<Case[]>(initialCases);
    const [users, setUsers] = useState<User[]>(initialUsers);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    // AI State
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<{ summary: string; suggestedAction: string } | null>(null);


    // Common state for add modal
    const [newItem, setNewItem] = useState({ id: '', name: '' });
    
    const isUserManagement = userRole === 'admin';

    // Filter logic
    const filteredCases = cases.filter(c =>
        c.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.caseNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.userId.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Handlers
    const handleAddItem = () => {
        if (isUserManagement) {
            if (newItem.id && newItem.name) {
                const userToAdd: User = {
                    id: (users.length + 1).toString(),
                    userId: newItem.id,
                    name: newItem.name,
                    status: 'Active',
                    lastActive: new Date().toISOString().split('T')[0],
                    templatesUsed: 0,
                    revenueGenerated: 0,
                    timeSpent: '0h 0m'
                };
                setUsers([userToAdd, ...users]);
                setNewItem({ id: '', name: '' });
                setIsAddModalOpen(false);
            }
        } else {
            if (newItem.id && newItem.name) {
                const caseToAdd: Case = {
                    id: (cases.length + 1).toString(),
                    caseNumber: newItem.id,
                    clientName: newItem.name,
                    status: 'Open',
                    lastUpdated: new Date().toISOString().split('T')[0],
                };
                setCases([caseToAdd, ...cases]);
                setNewItem({ id: '', name: '' });
                setIsAddModalOpen(false);
            }
        }
    };
    
    const handleResolveGrievance = (userId: string) => {
        setUsers(users.map(u => u.id === userId ? { ...u, status: 'Active', grievance: undefined } : u));
        setSelectedUser(null);
        setAnalysisResult(null);
    };
    
    const handleAnalyzeGrievance = async () => {
        if (!selectedUser?.grievance) return;
        setIsAnalyzing(true);
        setAnalysisResult(null);
        try {
            const result = await analyzeGrievance(selectedUser.grievance);
            setAnalysisResult(result);
        } catch (error) {
            console.error("Analysis failed:", error);
            setAnalysisResult({ summary: "Analysis Failed", suggestedAction: "Could not connect to the AI service." });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleCloseGrievanceModal = () => {
        setSelectedUser(null);
        setAnalysisResult(null);
    };

    // UI Helpers
    const getStatusColor = (status: Case['status'] | User['status']) => {
        switch (status) {
            // User statuses
            case 'Active': return 'bg-green-500/20 text-green-400';
            case 'Suspended': return 'bg-red-500/20 text-red-400';
            case 'Pending Grievance': return 'bg-yellow-500/20 text-yellow-400';
            // Case statuses
            case 'Open': return 'bg-green-500/20 text-green-400';
            case 'Closed': return 'bg-red-500/20 text-red-400';
            case 'Pending': return 'bg-yellow-500/20 text-yellow-400';
            default: return 'bg-gray-500/20 text-gray-400';
        }
    };
    
    // Render Admin View
    const renderAdminView = () => (
        <>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-gray-700">
                        <tr className="text-sm text-gray-400">
                            <th className="p-4">User</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-center">Templates Used</th>
                            <th className="p-4 text-right">Revenue</th>
                            <th className="p-4 text-center">Time Spent</th>
                            <th className="p-4">Last Active</th>
                            <th className="p-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((user) => (
                            <tr key={user.id} className="border-b border-gray-800 hover:bg-gray-800/60 transition-colors">
                                <td className="p-4 font-medium">
                                    <div className="flex flex-col">
                                        <span>{user.name}</span>
                                        <span className="text-xs text-gray-500 font-mono">{user.userId}</span>
                                    </div>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(user.status)}`}>
                                        {user.status}
                                    </span>
                                </td>
                                <td className="p-4 text-center font-mono">{user.templatesUsed}</td>
                                <td className="p-4 text-right font-mono text-green-400">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(user.revenueGenerated)}</td>
                                <td className="p-4 text-center font-mono">{user.timeSpent}</td>
                                <td className="p-4 text-gray-400">{user.lastActive}</td>
                                <td className="p-4 text-center">
                                    {user.grievance && (
                                        <button onClick={() => setSelectedUser(user)} className="text-yellow-400 hover:text-yellow-300 font-semibold text-sm flex items-center justify-center w-full">
                                            <AlertTriangle size={16} className="mr-2"/> View
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {filteredUsers.length === 0 && <p className="text-center py-8 text-gray-500">No users found.</p>}
        </>
    );

    // Render User View
    const renderUserView = () => (
        <>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-gray-700">
                        <tr className="text-sm text-gray-400">
                            <th className="p-4">Case Number</th>
                            <th className="p-4">Client Name</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Last Updated</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCases.map((c) => (
                            <tr key={c.id} className="border-b border-gray-800 hover:bg-gray-800/60 transition-colors">
                                <td className="p-4 font-mono">{c.caseNumber}</td>
                                <td className="p-4 font-medium">{c.clientName}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(c.status)}`}>
                                        {c.status}
                                    </span>
                                </td>
                                <td className="p-4 text-gray-400">{c.lastUpdated}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {filteredCases.length === 0 && <p className="text-center py-8 text-gray-500">No cases found.</p>}
        </>
    );
    
    return (
        <div className="p-8 h-full">
            <h1 className="text-3xl font-bold text-gray-100 mb-6">
                {isUserManagement ? 'User Management' : 'Case Management'}
            </h1>
            <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700">
                <div className="flex justify-between items-center mb-6">
                    <div className="relative w-full max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                        <input
                            type="text"
                            placeholder={isUserManagement ? "Search users by name or ID..." : "Search cases by client or number..."}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                    >
                        <PlusCircle className="mr-2 h-5 w-5" />
                        {isUserManagement ? 'Add New User' : 'Add New Case'}
                    </button>
                </div>
                
                {isUserManagement ? renderAdminView() : renderUserView()}

            </div>

            {/* Grievance Modal */}
            {selectedUser && (
                 <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-2xl shadow-2xl border border-gray-700 relative">
                         {isAnalyzing && <AILoadingOverlay message="Analyzing Grievance..."/>}
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Grievance from {selectedUser.name}</h2>
                            <button onClick={handleCloseGrievanceModal} className="text-gray-400 hover:text-white">
                                <X />
                            </button>
                        </div>
                        <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700 mb-4">
                            <p className="text-gray-300">{selectedUser.grievance}</p>
                        </div>

                        {analysisResult && (
                            <div className="border border-blue-500/30 bg-blue-900/20 p-4 rounded-lg mb-4">
                                <h3 className="text-lg font-semibold text-blue-300 mb-2">AI Analysis</h3>
                                <div className="space-y-3">
                                    <div>
                                        <h4 className="font-bold text-sm text-gray-400 uppercase">Summary</h4>
                                        <p className="text-gray-300">{analysisResult.summary}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm text-gray-400 uppercase">Suggested Action</h4>
                                        <p className="text-gray-300">{analysisResult.suggestedAction}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-between items-center">
                            <button
                                onClick={handleAnalyzeGrievance}
                                disabled={isAnalyzing}
                                className="flex items-center bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                <Sparkles className="mr-2" size={18} />
                                {isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                            </button>

                            <div className="flex justify-end gap-4">
                                <button
                                    onClick={handleCloseGrievanceModal}
                                    className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => handleResolveGrievance(selectedUser.id)}
                                    className="flex items-center bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                                >
                                    <ShieldCheck className="mr-2" size={18} />
                                    Mark as Resolved
                                </button>
                            </div>
                        </div>
                    </div>
                 </div>
            )}

            {/* Add Item Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md shadow-2xl border border-gray-700">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold">{isUserManagement ? 'Add New User' : 'Add New Case'}</h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-white">
                                <X />
                            </button>
                        </div>
                        <div className="space-y-4">
                             <input
                                type="text"
                                placeholder={isUserManagement ? "User ID (e.g., U-2024-104)" : "Case Number (e.g., C-2024-104)"}
                                value={newItem.id}
                                onChange={(e) => setNewItem({ ...newItem, id: e.target.value })}
                                className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                                type="text"
                                placeholder={isUserManagement ? "User Name" : "Client Name"}
                                value={newItem.name}
                                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                                className="w-full bg-gray-900/50 border border-gray-600 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={handleAddItem}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                            >
                                {isUserManagement ? 'Save User' : 'Save Case'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CaseManagement;
