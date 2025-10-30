
import React from 'react';
import { User, UserCog } from 'lucide-react';

interface LoginProps {
    onLogin: (role: 'admin' | 'user') => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center font-sans">
            <div className="w-full max-w-4xl p-8 text-center">
                <h1 className="text-4xl font-bold text-blue-400 mb-4">Welcome to LexiCraft AI</h1>
                <p className="text-lg text-gray-400 mb-12">Please select your role to continue</p>
                <div className="grid md:grid-cols-2 gap-8">
                    <button 
                        onClick={() => onLogin('admin')}
                        className="p-8 bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-700 hover:border-blue-500 hover:bg-gray-800 transition-all duration-300 transform hover:-translate-y-1"
                    >
                        <UserCog className="h-12 w-12 mx-auto mb-4 text-blue-400" />
                        <h2 className="text-2xl font-semibold mb-2 text-gray-100">Administrator</h2>
                        <p className="text-gray-400">Manage templates, cases, and application settings.</p>
                    </button>
                    <button 
                        onClick={() => onLogin('user')}
                        className="p-8 bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-700 hover:border-green-500 hover:bg-gray-800 transition-all duration-300 transform hover:-translate-y-1"
                    >
                        <User className="h-12 w-12 mx-auto mb-4 text-green-400" />
                        <h2 className="text-2xl font-semibold mb-2 text-gray-100">User</h2>
                        <p className="text-gray-400">Create legal documents and manage your cases.</p>
                    </button>
                </div>
                 <p className="text-xs text-gray-600 mt-12">
                    User login simulates an open sign-up system. Any number of users can log in.
                </p>
            </div>
        </div>
    );
};

export default Login;
