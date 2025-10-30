import type { Template } from '../types';

export const MOCK_TEMPLATES: Template[] = [
    {
        id: '1', name: 'Client Engagement Letter',
        content: `Dear {{client_name}},\n\nThis letter confirms our engagement to represent you in the matter of {{case_matter}}. Our legal fees will be billed at a rate of {{billing_rate}} per hour. The case reference number is {{case_number}}.\n\nSincerely,\n{{attorney_name}}`,
        placeholders: ['client_name', 'case_matter', 'billing_rate', 'case_number', 'attorney_name'],
        pageSize: 'A4',
        orientation: 'Portrait'
    },
    {
        id: '2', name: 'Cease and Desist Letter',
        content: `To {{recipient_name}},\n\nThis letter serves as a formal demand that you cease and desist all {{infringing_activity}} immediately. Your actions are in violation of our client's, {{client_name}}'s, rights. This matter is filed under case number {{case_number}}. Failure to comply by {{deadline_date}} will result in legal action.\n\nRegards,\n{{attorney_name}}`,
        placeholders: ['recipient_name', 'infringing_activity', 'client_name', 'case_number', 'deadline_date', 'attorney_name'],
        pageSize: 'A4',
        orientation: 'Portrait'
    },
];