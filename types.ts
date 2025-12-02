export interface ActionItem {
  task: string;
  assignee: string;
  deadline: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface EmailDraft {
  id: string;
  type: 'General' | 'Specific';
  recipientName: string;
  recipientEmailPlaceholder: string;
  subject: string;
  body: string;
  context: string; // Context describing why this email was generated
}

export interface ReportSection {
  title: string;
  type: 'text' | 'mermaid' | 'list';
  content: string; // Markdown text or Mermaid code or JSON string array
}

export interface MeetingData {
  meetingTitle?: string; // AI generated title
  summary: string;
  keyPoints: string[];
  actionItems: ActionItem[];
  emailDrafts: EmailDraft[];
  reportSections: ReportSection[];
}

export interface SavedMeeting {
  id: string;
  title: string;
  date: string;
  durationSeconds: number;
  data: MeetingData;
}

export enum AppState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  VIEWING = 'VIEWING',
  ERROR = 'ERROR'
}