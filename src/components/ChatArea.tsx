import React, { useRef, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { useChatStore } from '../store/chatStore';

export const ChatArea: React.FC = () => {
  const { currentSessionId, sessions } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <main className="chat-area">
      <div className="chat-header">
        <div className="chat-header-content">
          <h2 className="chat-title">
            {currentSession?.title || '新会话'}
          </h2>
          {messages.length > 0 && (
            <span className="chat-message-count">
              {messages.length} 条消息
            </span>
          )}
        </div>
      </div>

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <MessageSquare size={64} />
            </div>
            <h3 className="empty-title">开始新对话</h3>
            <p className="empty-description">
              输入你的问题，我会尽力为你解答。支持 Markdown、代码高亮和 LaTeX 公式。
            </p>
            <div className="empty-suggestions">
              <div className="suggestion-item">
                <span className="suggestion-title">解释 React 18 新特性</span>
                <span className="suggestion-hint">了解并发渲染、自动批处理等</span>
              </div>
              <div className="suggestion-item">
                <span className="suggestion-title">写一个 TypeScript 示例</span>
                <span className="suggestion-hint">带代码高亮的完整示例</span>
              </div>
              <div className="suggestion-item">
                <span className="suggestion-title">展示 Markdown 渲染效果</span>
                <span className="suggestion-hint">标题、列表、表格、公式等</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                isLast={index === messages.length - 1}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="chat-input-section">
        <ChatInput />
      </div>
    </main>
  );
};
