import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MeetingData } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const meetingSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    meetingTitle: {
      type: Type.STRING,
      description: "A concise, descriptive, and professional title for the meeting based on the main topic discussed (e.g., 'Q3 Marketing Strategy', 'Project Alpha Kickoff'). In the detected language."
    },
    summary: {
      type: Type.STRING,
      description: "A concise executive summary of the meeting in the primary language of the input.",
    },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of bullet points covering the main topics discussed, in the primary language.",
    },
    actionItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          task: { type: Type.STRING, description: "Task description in the primary language." },
          assignee: { type: Type.STRING, description: "Name of the person assigned or 'Unassigned'" },
          deadline: { type: Type.STRING, description: "Mentioned deadline or 'TBD'" },
          priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
        },
        required: ["task", "assignee", "priority"]
      }
    },
    emailDrafts: {
      type: Type.ARRAY,
      description: "List of email drafts in the primary language. CRITICAL: If multiple distinct emails are mentioned (e.g. to different recipients or about different topics), generate a SEPARATE draft for EACH one. Always include one general follow-up.",
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ["General", "Specific"] },
          recipientName: { type: Type.STRING, description: "Inferred name or 'All Participants'" },
          recipientEmailPlaceholder: { type: Type.STRING, description: "e.g. '[bobs.email@company.com]'" },
          subject: { type: Type.STRING, description: "Subject line in the primary language." },
          body: { type: Type.STRING, description: "Professional email body in the primary language. Use polite and clear language. Do not leave empty." },
          context: { type: Type.STRING, description: "Why this email is being drafted (e.g. 'General Follow-up' or 'Regarding the budget file')." }
        },
        required: ["type", "recipientName", "subject", "body", "context"]
      }
    },
    reportSections: {
      type: Type.ARRAY,
      description: "Sections for the full detailed report in the primary language. Include Mermaid.js flowcharts/diagrams if processes, hierarchies, or workflows are discussed.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Section title in the primary language." },
          type: { type: Type.STRING, enum: ["text", "mermaid", "list"] },
          content: { type: Type.STRING, description: "The content in the primary language. If type is mermaid, provide valid Mermaid.js syntax. If text, provide markdown with standard headers (e.g. ## Heading) and formatting." }
        },
        required: ["title", "type", "content"]
      }
    }
  },
  required: ["meetingTitle", "summary", "keyPoints", "actionItems", "emailDrafts", "reportSections"]
};

export const processMeetingInput = async (inputData: string, mimeType: string = 'audio/mp3'): Promise<MeetingData> => {
  try {
    const parts = [];

    // Handle Text Input (Rough Notes) vs Media Input (Audio/Video/Image)
    if (mimeType === 'text/plain') {
      const decodedText = atob(inputData);
      parts.push({ 
        text: `INPUT CONTEXT: The user has provided the following ROUGH NOTES from a meeting. 
        Your task is to analyze these notes as if they were a transcript and organize them into the structured format.
        
        ROUGH NOTES START:
        ${decodedText}
        ROUGH NOTES END` 
      });
    } else {
      parts.push({
        inlineData: {
          mimeType: mimeType, 
          data: inputData
        }
      });
    }

    parts.push({
      text: `You are an expert multilingual executive assistant. Analyze this meeting input (audio, video, images, or rough notes).
            
      CRITICAL INSTRUCTION: Detect the primary language used in the input. All generated text (title, summary, key points, task descriptions, email bodies, report content) MUST be in the DETECTED LANGUAGE.

      CONTEXT:
      - If Audio/Video: Listen to the speech.
      - If Image: Extract text from slides, whiteboards, or documents. Analyze visual diagrams if present.
      - If Rough Notes: Organize the unstructured text.
      
      1. Generate a concise, professional Meeting Title based on the main topic.
      2. Extract a summary and key points.
      3. Identify actionable tasks.
      4. Draft emails: 
          - Always create one "General" follow-up email to all attendees.
          - LISTEN CAREFULLY FOR MULTIPLE EMAIL INTENTS: If participants mention sending emails to different people or about different topics, create separate "Specific" email drafts for EACH distinct intent.
          - Example: If a speaker says "I'll email Bob about the budget" AND "I'll send the designs to Alice", generate TWO specific drafts (one for Bob, one for Alice) in addition to the general follow-up.
          - Ensure the email body is complete, professional, and ready to send.
      5. Create a comprehensive "Full Report":
          - Break it down into logical sections (e.g., Introduction, Discussion Details, Key Decisions, Next Steps).
          - Use standard Markdown for text content (## for headings, ** for bold, - for lists).
          - CRITICAL: If any processes, workflows, project timelines, or hierarchies are discussed or described, GENERATE A MERMAID.JS DIAGRAM (flowchart, sequenceDiagram, gantt, or classDiagram) to visualize it in a separate report section.
          - Ensure Mermaid code is valid syntactically.
      
      Return the response in JSON format.`
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: meetingSchema,
        temperature: 0.2,
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text) as any;
      // Add IDs to emails for UI handling
      if (data.emailDrafts) {
        data.emailDrafts = data.emailDrafts.map((e: any) => ({ ...e, id: crypto.randomUUID() }));
      }
      return data as MeetingData;
    } else {
      throw new Error("No text response generated.");
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onloadend = () => {
      const base64data = reader.result as string;
      // Handles "data:image/jpeg;base64,..." "data:audio/mp3;base64,..." etc.
      const base64Content = base64data.split(',')[1];
      resolve(base64Content);
    };
    reader.onerror = reject;
  });
};