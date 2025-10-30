
import { GoogleGenAI, Type } from "@google/genai";

// Assume API_KEY is set in the environment variables
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("API_KEY environment variable not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

const getModel = (pro = false) => {
    return pro ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
}

export const getAISuggestion = async (fieldName: string, clientName: string): Promise<string> => {
    if (!API_KEY) {
        return "AI is not configured. Please set your API Key.";
    }
    
    try {
        const prompt = `For a legal document concerning a client named "${clientName}", provide a concise and professional suggestion for the following field: "${fieldName}".`;

        const response = await ai.models.generateContent({
            model: getModel(),
            contents: prompt,
        });

        return response.text.trim();
    } catch (error) {
        console.error("Error fetching AI suggestion:", error);
        return "Could not get an AI suggestion at this time.";
    }
};

export const analyzeGrievance = async (grievanceText: string): Promise<{ summary: string, suggestedAction: string }> => {
    if (!API_KEY) {
        return { summary: "AI not configured.", suggestedAction: "Please set your API key." };
    }

    try {
        const response = await ai.models.generateContent({
            model: getModel(true),
            contents: `Analyze the following user grievance from a legal software application. Provide a concise summary of the problem and suggest a professional, actionable step to resolve it.
            
            Grievance: "${grievanceText}"
            
            Return the analysis in JSON format.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        summary: {
                            type: Type.STRING,
                            description: "A concise summary of the user's issue.",
                        },
                        suggestedAction: {
                            type: Type.STRING,
                            description: "A suggested professional action or response to resolve the grievance.",
                        },
                    },
                    required: ["summary", "suggestedAction"],
                },
            },
        });
        
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        console.error("Error analyzing grievance:", error);
        return { summary: "Error during analysis.", suggestedAction: "Could not get an AI suggestion at this time." };
    }
};


export const transformText = async (text: string, transformation: 'summarize' | 'improve' | 'formal' | 'concise'): Promise<string> => {
    if (!API_KEY) {
        return "AI is not configured. Please set your API Key.";
    }

    let prompt = '';
    switch (transformation) {
        case 'summarize':
            prompt = `Summarize the following text concisely:\n\n"${text}"`;
            break;
        case 'improve':
            prompt = `Improve the following text by correcting grammar, improving clarity, and making it more professional, without changing its core meaning:\n\n"${text}"`;
            break;
        case 'formal':
            prompt = `Rewrite the following text in a more formal and professional tone:\n\n"${text}"`;
            break;
        case 'concise':
            prompt = `Rewrite the following text to be more concise and to the point:\n\n"${text}"`;
            break;
    }

    try {
        const response = await ai.models.generateContent({
            model: getModel(true),
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error transforming text:", error);
        return "Could not process the text at this time.";
    }
};

export const generateText = async (prompt: string, context?: string): Promise<string> => {
     if (!API_KEY) {
        return "AI is not configured. Please set your API Key.";
    }

    const fullPrompt = context
        ? `Given the following context:\n\n---\n${context}\n---\n\nPlease perform the following task: ${prompt}`
        : prompt;
    
    try {
        const response = await ai.models.generateContent({
            model: getModel(true),
            contents: fullPrompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error generating text:", error);
        return "Could not generate text at this time.";
    }
};
