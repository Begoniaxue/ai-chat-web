import React, { useState, useRef, useEffect } from 'react';
import { Copy, Check, RotateCcw, Edit, CheckCircle, XCircle, User, Bot } from 'lucide-react';
import type { Message } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { useChatStore } from '../store/chatStore';

interface MessageBubbleProps {
  message: Message;
  isLast: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isLast }) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showActions, setShowActions] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { copyMessage, regenerateMessage, editMessage, isStreaming } = useChatStore();

  const isUser = message.role === 'user';

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }
  }, [isEditing]);

  const handleCopy = async () => {
    await copyMessage(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = () => {
    regenerateMessage(message.id);
  };

  const handleEdit = () => {
    setEditContent(message.content);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      editMessage(message.id, editContent.trim());
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins} 分钟前`;
    if (diffHours < 24) return `${diffHours} 小时前`;
    if (diffDays < 7) return `${diffDays} 天前`;
    return date.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      className={`message-bubble ${isUser ? 'user-message' : 'assistant-message'}`}
      onMouseEnter={() => !isStreaming && setShowActions(true)}
      onMouseLeave={() => !isStreaming && setShowActions(false)}
    >
      {!isUser && (
        <div className="message-avatar">
          <div className="avatar assistant-avatar">
            <Bot size={18} />
          </div>
        </div>
      )}

      <div className="message-content-wrapper">
        <div className="message-header">
          <span className="message-role">
            {isUser ? '你' : 'AI 助手'}
          </span>
          <span className="message-time">{formatTime(message.timestamp)}</span>
        </div>

        <div className="message-content">
          {isEditing ? (
            <div className="message-edit-container">
              <textarea
                ref={textareaRef}
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                className="message-edit-textarea"
                rows={Math.min(10, Math.max(3, editContent.split('\n').length + 2))}
              />
              <div className="message-edit-actions">
                <button className="edit-btn save-btn" onClick={handleSaveEdit}>
                  <CheckCircle size={16} />
                  保存
                </button>
                <button className="edit-btn cancel-btn" onClick={handleCancelEdit}>
                  <XCircle size={16} />
                  取消
                </button>
              </div>
            </div>
          ) : (
            <>
              {isUser ? (
                <div className="message-text">{message.content}</div>
              ) : (
                <MarkdownRenderer content={message.content} />
              )}
              {message.isStreaming && (
                <span className="typing-indicator">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </span>
              )}
            </>
          )}
        </div>

        {!isEditing && !message.isStreaming && (
          <div className={`message-actions ${showActions ? 'visible' : ''}`}>
            <button
              className="message-action-btn"
              onClick={handleCopy}
              title="复制内容"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            {isUser && (
              <button
                className="message-action-btn"
                onClick={handleEdit}
                title="编辑消息"
              >
                <Edit size={14} />
              </button>
            )}
            {!isUser && isLast && (
              <button
                className="message-action-btn"
                onClick={handleRegenerate}
                title="重新生成"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="message-avatar">
          <div className="avatar user-avatar">
            <User size={18} />
          </div>
        </div>
      )}
    </div>
  );
};
