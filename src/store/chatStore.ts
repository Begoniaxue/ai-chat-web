import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Message, Session, ChatStore, Attachment } from '../types';
import { mockStreamChat, truncateMessages } from '../services/mockApi';

const generateId = () => Math.random().toString(36).substring(2, 11);

const createNewSession = (): Session => ({
  id: generateId(),
  title: '新会话',
  messages: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

const initialSession = createNewSession();

let stopStream: (() => void) | null = null;

export const useChatStore = create<ChatStore>()(
  persist(
    (set, get) => ({
      sessions: [initialSession],
      currentSessionId: initialSession.id,
      isLoading: false,
      isStreaming: false,
      theme: 'light',
      sidebarOpen: true,

      createSession: () => {
        const newSession = createNewSession();
        set(state => ({
          sessions: [newSession, ...state.sessions],
          currentSessionId: newSession.id,
        }));
      },

      deleteSession: (id: string) => {
        set(state => {
          const sessions = state.sessions.filter(s => s.id !== id);
          const currentSessionId =
            state.currentSessionId === id
              ? sessions[0]?.id || null
              : state.currentSessionId;
          if (sessions.length === 0) {
            const newSession = createNewSession();
            return {
              sessions: [newSession],
              currentSessionId: newSession.id,
            };
          }
          return { sessions, currentSessionId };
        });
      },

      renameSession: (id: string, title: string) => {
        set(state => ({
          sessions: state.sessions.map(s =>
            s.id === id ? { ...s, title, updatedAt: Date.now() } : s
          ),
        }));
      },

      selectSession: (id: string) => {
        set({ currentSessionId: id });
      },

      sendMessage: async (content: string, _attachments?: Attachment[]) => {
        const { currentSessionId, isStreaming } = get();
        if (!currentSessionId || isStreaming || !content.trim()) return;

        const userMessage: Message = {
          id: generateId(),
          role: 'user',
          content: content.trim(),
          timestamp: Date.now(),
        };

        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
          isStreaming: true,
        };

        set(state => ({
          sessions: state.sessions.map(s =>
            s.id === currentSessionId
              ? {
                  ...s,
                  messages: [...s.messages, userMessage, assistantMessage],
                  updatedAt: Date.now(),
                  title: s.messages.length === 0 ? content.slice(0, 30) : s.title,
                }
              : s
          ),
          isLoading: true,
          isStreaming: true,
        }));

        const currentSession = get().sessions.find(s => s.id === currentSessionId);
        if (!currentSession) return;

        const contextMessages = truncateMessages(currentSession.messages, 4000);

        stopStream = mockStreamChat(
          contextMessages,
          msg => {
            if (msg.type === 'content') {
              set(state => ({
                sessions: state.sessions.map(s =>
                  s.id === currentSessionId
                    ? {
                        ...s,
                        messages: s.messages.map(m =>
                          m.id === assistantMessage.id
                            ? { ...m, content: m.content + msg.data }
                            : m
                        ),
                      }
                    : s
                ),
              }));
            }
          },
          () => {
            set(state => ({
              sessions: state.sessions.map(s =>
                s.id === currentSessionId
                  ? {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === assistantMessage.id
                          ? { ...m, isStreaming: false }
                          : m
                      ),
                    }
                  : s
              ),
              isLoading: false,
              isStreaming: false,
            }));
            stopStream = null;
          }
        );
      },

      stopStreaming: () => {
        if (stopStream) {
          stopStream();
          stopStream = null;
        }
        set(state => ({
          sessions: state.sessions.map(s => ({
            ...s,
            messages: s.messages.map(m =>
              m.isStreaming ? { ...m, isStreaming: false } : m
            ),
          })),
          isLoading: false,
          isStreaming: false,
        }));
      },

      regenerateMessage: async (messageId: string) => {
        const { currentSessionId, sessions, isStreaming } = get();
        if (!currentSessionId || isStreaming) return;

        const currentSession = sessions.find(s => s.id === currentSessionId);
        if (!currentSession) return;

        const messageIndex = currentSession.messages.findIndex(
          m => m.id === messageId
        );
        if (messageIndex === -1 || currentSession.messages[messageIndex].role !== 'assistant') return;

        const userMessage = currentSession.messages[messageIndex - 1];
        if (!userMessage || userMessage.role !== 'user') return;

        const newAssistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
          isStreaming: true,
        };

        set(state => ({
          sessions: state.sessions.map(s =>
            s.id === currentSessionId
              ? {
                  ...s,
                  messages: [
                    ...s.messages.slice(0, messageIndex),
                    newAssistantMessage,
                  ],
                  updatedAt: Date.now(),
                }
              : s
          ),
          isLoading: true,
          isStreaming: true,
        }));

        const updatedSession = get().sessions.find(s => s.id === currentSessionId);
        if (!updatedSession) return;

        const contextMessages = truncateMessages(updatedSession.messages, 4000);

        stopStream = mockStreamChat(
          contextMessages,
          msg => {
            if (msg.type === 'content') {
              set(state => ({
                sessions: state.sessions.map(s =>
                  s.id === currentSessionId
                    ? {
                        ...s,
                        messages: s.messages.map(m =>
                          m.id === newAssistantMessage.id
                            ? { ...m, content: m.content + msg.data }
                            : m
                        ),
                      }
                    : s
                ),
              }));
            }
          },
          () => {
            set(state => ({
              sessions: state.sessions.map(s =>
                s.id === currentSessionId
                  ? {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === newAssistantMessage.id
                          ? { ...m, isStreaming: false }
                          : m
                      ),
                    }
                  : s
              ),
              isLoading: false,
              isStreaming: false,
            }));
            stopStream = null;
          }
        );
      },

      editMessage: async (messageId: string, content: string) => {
        const { currentSessionId, sessions, isStreaming } = get();
        if (!currentSessionId || isStreaming) return;

        const currentSession = sessions.find(s => s.id === currentSessionId);
        if (!currentSession) return;

        const messageIndex = currentSession.messages.findIndex(
          m => m.id === messageId
        );
        if (messageIndex === -1) return;

        const editedMessage: Message = {
          ...currentSession.messages[messageIndex],
          content,
          timestamp: Date.now(),
        };

        const newMessages = [...currentSession.messages.slice(0, messageIndex + 1)];

        if (editedMessage.role === 'user') {
          const newAssistantMessage: Message = {
            id: generateId(),
            role: 'assistant',
            content: '',
            timestamp: Date.now(),
            isStreaming: true,
          };
          newMessages.push(newAssistantMessage);

          set(state => ({
            sessions: state.sessions.map(s =>
              s.id === currentSessionId
                ? {
                    ...s,
                    messages: newMessages,
                    updatedAt: Date.now(),
                  }
                : s
            ),
            isLoading: true,
            isStreaming: true,
          }));

          const contextMessages = truncateMessages(newMessages, 4000);

          stopStream = mockStreamChat(
            contextMessages,
            msg => {
              if (msg.type === 'content') {
                set(state => ({
                  sessions: state.sessions.map(s =>
                    s.id === currentSessionId
                      ? {
                          ...s,
                          messages: s.messages.map(m =>
                            m.id === newAssistantMessage.id
                              ? { ...m, content: m.content + msg.data }
                              : m
                          ),
                        }
                      : s
                  ),
                }));
              }
            },
            () => {
              set(state => ({
                sessions: state.sessions.map(s =>
                  s.id === currentSessionId
                    ? {
                        ...s,
                        messages: s.messages.map(m =>
                          m.id === newAssistantMessage.id
                            ? { ...m, isStreaming: false }
                            : m
                        ),
                      }
                    : s
                ),
                isLoading: false,
                isStreaming: false,
              }));
              stopStream = null;
            }
          );
        } else {
          set(state => ({
            sessions: state.sessions.map(s =>
              s.id === currentSessionId
                ? {
                    ...s,
                    messages: newMessages,
                    updatedAt: Date.now(),
                  }
                : s
            ),
          }));
        }
      },

      copyMessage: async (content: string) => {
        try {
          await navigator.clipboard.writeText(content);
        } catch (err) {
          console.error('复制失败:', err);
        }
      },

      toggleTheme: () => {
        set(state => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        }));
      },

      toggleSidebar: () => {
        set(state => ({
          sidebarOpen: !state.sidebarOpen,
        }));
      },
    }),
    {
      name: 'ai-chat-storage',
      partialize: state => ({
        sessions: state.sessions,
        currentSessionId: state.currentSessionId,
        theme: state.theme,
      }),
    }
  )
);
