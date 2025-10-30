
export interface Case {
    id: string;
    caseNumber: string;
    clientName: string;
    status: 'Open' | 'Closed' | 'Pending';
    lastUpdated: string;
}

export interface User {
    id: string;
    userId: string;
    name: string;
    status: 'Active' | 'Suspended' | 'Pending Grievance';
    lastActive: string;
    templatesUsed: number;
    revenueGenerated: number;
    timeSpent: string;
    grievance?: string;
}

export interface Template {
    id: string;
    name: string;
    content: string;
    placeholders: string[];
    pageSize: 'A4';
    orientation?: 'Portrait' | 'Landscape';
}

export type ClientData = Record<string, string>;
export type AllClientsData = Record<string, ClientData>;