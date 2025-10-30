
import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import CaseManagement from './components/CaseManagement';
import Drafting from './components/Drafting';
import TemplateManager from './components/TemplateManager';
import { FileText, Briefcase, LogOut, ChevronsLeft, ChevronsRight, LayoutTemplate, Users } from 'lucide-react';
import type { Template } from './types';
import { MOCK_TEMPLATES } from './data/templates';

type ActiveView = 'case-management' | 'drafting' | 'templates';
type UserRole = 'admin' | 'user';

const navItemsConfig = {
    admin: [
        { id: 'user-management', label: 'User Management', icon: Users, view: 'case-management' },
        { id: 'templates', label: 'Templates', icon: LayoutTemplate, view: 'templates' },
    ],
    user: [
        { id: 'case-management', label: 'Case Management', icon: Briefcase, view: 'case-management' },
        { id: 'drafting', label: 'Drafting', icon: FileText, view: 'drafting' },
    ]
};


const App: React.FC = () => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState<UserRole | null>(null);
    const [activeView, setActiveView] = useState<ActiveView>('drafting');
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [templates, setTemplates] = useState<Template[]>(() => {
        try {
            const savedTemplates = localStorage.getItem('lexicraft_templates');
            return savedTemplates ? JSON.parse(savedTemplates) : MOCK_TEMPLATES;
        } catch (error) {
            console.error("Failed to load templates from localStorage", error);
            return MOCK_TEMPLATES;
        }
    });

    // This effect synchronizes template state to localStorage
    useEffect(() => {
        try {
            localStorage.setItem('lexicraft_templates', JSON.stringify(templates));
        } catch (error) {
            console.error("Failed to save templates to localStorage", error);
        }
    }, [templates]);

    // This effect listens for localStorage changes from other tabs to keep the template list in sync
    useEffect(() => {
        const handleStorageChange = (event: StorageEvent) => {
            if (event.key === 'lexicraft_templates' && event.newValue) {
                try {
                    const updatedTemplates = JSON.parse(event.newValue);
                    setTemplates(currentTemplates => {
                        // Prevent unnecessary re-renders if data is the same
                        if (JSON.stringify(currentTemplates) !== JSON.stringify(updatedTemplates)) {
                            return updatedTemplates;
                        }
                        return currentTemplates;
                    });
                } catch (error) {
                    console.error("Failed to parse templates from storage event", error);
                }
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []); // Empty dependency array ensures this effect runs only once

    const handleLogin = (role: UserRole) => {
        setIsLoggedIn(true);
        setUserRole(role);
        setActiveView('case-management');
    };
    
    const handleLogout = () => {
        setIsLoggedIn(false);
        setUserRole(null);
    };

    if (!isLoggedIn || !userRole) {
        return <Login onLogin={handleLogin} />;
    }

    const navItems = navItemsConfig[userRole];

    return (
        <div className="flex h-screen bg-gray-900 text-gray-200 font-sans">
            <aside className={`bg-gray-900/80 backdrop-blur-sm border-r border-gray-700 flex flex-col p-4 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
                {/* Header */}
                <div>
                    <div className={`font-bold text-blue-400 mb-4 text-center transition-all duration-300 ${isSidebarCollapsed ? 'text-xl' : 'text-2xl'}`}>
                        {isSidebarCollapsed ? 'LC' : 'LexiCraft AI'}
                    </div>
                    <button
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                        className="flex items-center justify-center p-3 w-full rounded-lg transition-colors hover:bg-gray-700 text-gray-400"
                        title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                    >
                        {isSidebarCollapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
                    </button>
                </div>
                
                {/* Navigation */}
                <nav className="flex flex-col space-y-2 flex-grow my-6">
                    {navItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.view as ActiveView)}
                            title={item.label}
                            className={`flex items-center p-3 rounded-lg transition-colors w-full ${activeView === item.view ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'} ${isSidebarCollapsed ? 'justify-center' : ''}`}
                        >
                            <item.icon className="h-5 w-5 flex-shrink-0" />
                            {!isSidebarCollapsed && <span className="ml-3 whitespace-nowrap">{item.label}</span>}
                        </button>
                    ))}
                </nav>

                {/* Footer */}
                <div className="flex-shrink-0">
                    <button
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                        className="flex items-center justify-center p-3 w-full rounded-lg transition-colors hover:bg-gray-700 text-gray-400"
                        title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                    >
                        {isSidebarCollapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
                    </button>
                    <button
                        onClick={handleLogout}
                        title="Logout"
                        className={`flex items-center p-3 w-full rounded-lg transition-colors hover:bg-red-800/50 text-red-400 mt-2 ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    >
                        <LogOut className="h-5 w-5 flex-shrink-0" />
                        {!isSidebarCollapsed && <span className="ml-3 whitespace-nowrap">Logout</span>}
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-auto">
                {activeView === 'drafting' && <Drafting templates={templates} />}
                {activeView === 'case-management' && userRole && <CaseManagement userRole={userRole} />}
                {activeView === 'templates' && userRole === 'admin' && <TemplateManager templates={templates} setTemplates={setTemplates} userRole={userRole} />}
            </main>
        </div>
    );
};

export default App;
