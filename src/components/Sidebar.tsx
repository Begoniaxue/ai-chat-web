import React, { useState } from 'react';
import { Plus, MessageSquare, Trash2, Edit, Check, X, Menu, Sun, Moon } from 'lucide-react';
import { useChatStore } from '../store/chatStore';

export const Sidebar: React.FC = () => {
  const {
    sessions,
    currentSessionId,
    createSession,
    deleteSession,
    renameSession,
    selectSession,
    toggleTheme,
    theme,
    sidebarOpen,
    toggleSidebar,
  } = useChatStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const handleRename = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      renameSession(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = () => {
    setEditingId(null);
    setEditTitle('');
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) return '今天';
    if (diffDays === 1) return '昨天';
    if (diffDays < 7) return `${diffDays} 天前`;
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  const sortedSessions = [...sessions].sort(
    (a, b) => b.updatedAt - a.updatedAt
  );

  return (
    <>
      <button
        className={`sidebar-toggle ${!sidebarOpen ? 'floating' : ''}`}
        onClick={toggleSidebar}
      >
        <Menu size={20} />
      </button>

      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <h1 className="sidebar-title">AI 对话</h1>
          <div className="header-actions">
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </div>

        <button className="new-chat-btn" onClick={createSession}>
          <Plus size={18} />
          新建会话
        </button>

        <div className="sessions-list">
          <div className="sessions-group">
            {sortedSessions.map(session => (
              <div
                key={session.id}
                className={`session-item ${
                  session.id === currentSessionId ? 'active' : ''
                }`}
                onClick={() => selectSession(session.id)}
              >
                <div className="session-icon">
                  <MessageSquare size={16} />
                </div>

                {editingId === session.id ? (
                  <div className="session-edit" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleSaveRename(session.id);
                        if (e.key === 'Escape') handleCancelRename();
                      }}
                      className="session-edit-input"
                      autoFocus
                    />
                    <div className="session-edit-actions">
                      <button
                        className="edit-action-btn"
                        onClick={() => handleSaveRename(session.id)}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        className="edit-action-btn"
                        onClick={handleCancelRename}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="session-info">
                    <span className="session-title">
                      {session.title || '新会话'}
                    </span>
                    <span className="session-date">
                      {formatDate(session.updatedAt)}
                    </span>
                  </div>
                )}

                {editingId !== session.id && (
                  <div className="session-actions" onClick={e => e.stopPropagation()}>
                    <button
                      className="session-action-btn"
                      onClick={() => handleRename(session.id, session.title)}
                      title="重命名"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      className="session-action-btn delete"
                      onClick={() => deleteSession(session.id)}
                      title="删除会话"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="footer-info">
            <span className="footer-version">v1.0.0</span>
            <span className="footer-text">企业级 AI 对话界面</span>
          </div>
        </div>
      </aside>
    </>
  );
};
