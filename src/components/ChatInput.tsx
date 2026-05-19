import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Paperclip, X, FileText, Square } from 'lucide-react';
import type { Attachment } from '../types';
import { useChatStore } from '../store/chatStore';

export const ChatInput: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { sendMessage, stopStreaming, isStreaming } = useChatStore();

  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputValue, adjustTextareaHeight]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if (!inputValue.trim() && attachments.length === 0) return;
    if (isStreaming) return;

    sendMessage(inputValue, attachments);
    setInputValue('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleStop = () => {
    stopStreaming();
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    const newAttachments: Attachment[] = [];

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        newAttachments.push({
          id: Math.random().toString(36).substring(2, 11),
          name: file.name,
          type: 'image',
          url,
          size: file.size,
        });
      } else if (file.type === 'application/pdf') {
        const url = URL.createObjectURL(file);
        newAttachments.push({
          id: Math.random().toString(36).substring(2, 11),
          name: file.name,
          type: 'pdf',
          url,
          size: file.size,
        });
      }
    });

    setAttachments(prev => [...prev, ...newAttachments]);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments(prev => {
      const attachment = prev.find(a => a.id === id);
      if (attachment) {
        URL.revokeObjectURL(attachment.url);
      }
      return prev.filter(a => a.id !== id);
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div
      className={`chat-input-container ${isDragging ? 'dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragging && (
        <div className="drag-overlay">
          <div className="drag-overlay-content">
            <Paperclip size={48} className="drag-icon" />
            <p>释放文件以上传</p>
            <span className="drag-hint">支持图片和 PDF 文件</span>
          </div>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="attachments-preview">
          {attachments.map(attachment => (
            <div key={attachment.id} className="attachment-item">
              {attachment.type === 'image' ? (
                <img src={attachment.url} alt={attachment.name} className="attachment-image" />
              ) : (
                <div className="attachment-pdf">
                  <FileText size={24} />
                </div>
              )}
              <div className="attachment-info">
                <span className="attachment-name">{attachment.name}</span>
                <span className="attachment-size">{formatFileSize(attachment.size)}</span>
              </div>
              <button
                className="attachment-remove"
                onClick={() => handleRemoveAttachment(attachment.id)}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="chat-input-wrapper">
        <div className="input-actions">
          <button
            className="input-action-btn"
            onClick={() => fileInputRef.current?.click()}
            title="上传附件"
            disabled={isStreaming}
          >
            <Paperclip size={20} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            multiple
            className="hidden-file-input"
            onChange={e => handleFileSelect(e.target.files)}
          />
        </div>

        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入消息，按 Enter 发送，Shift+Enter 换行..."
          className="chat-textarea"
          rows={1}
          disabled={isStreaming}
        />

        <div className="send-actions">
          {isStreaming ? (
            <button
              className="stop-btn"
              onClick={handleStop}
              title="停止生成"
            >
              <Square size={18} fill="currentColor" />
              <span>停止</span>
            </button>
          ) : (
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!inputValue.trim() && attachments.length === 0}
              title="发送消息"
            >
              <Send size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="input-footer">
        <span className="input-hint">
          支持 Markdown 语法 · LaTeX 公式 · 代码高亮
        </span>
      </div>
    </div>
  );
};
