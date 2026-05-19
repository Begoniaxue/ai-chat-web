export type Role = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  isEditing?: boolean;
}

export interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'pdf';
  url: string;
  size: number;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ThemeMode {
  mode: 'light' | 'dark';
}

export interface SSEMessage {
  type: 'content' | 'done' | 'error';
  data: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ChatState {
  sessions: Session[];
  currentSessionId: string | null;
  isLoading: boolean;
  isStreaming: boolean;
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
}

export interface ChatActions {
  createSession: () => void;
  deleteSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  selectSession: (id: string) => void;
  sendMessage: (content: string, attachments?: Attachment[]) => Promise<void>;
  stopStreaming: () => void;
  regenerateMessage: (messageId: string) => Promise<void>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  copyMessage: (content: string) => Promise<void>;
  toggleTheme: () => void;
  toggleSidebar: () => void;
}

export type ChatStore = ChatState & ChatActions;
