import type { Message, SSEMessage } from '../types';

const mockResponses: Record<string, string> = {
  default: `好的！我来帮你解答这个问题。

## 核心要点

这是一个**企业级 AI 对话界面**的演示，具备以下特性：

### 主要功能

1. **流式输出** - 支持 SSE 逐字渲染，呈现打字机效果
2. **Markdown 渲染** - 完整支持标题、列表、引用、表格和公式
3. **代码高亮** - 支持多种编程语言的语法高亮和一键复制

### 代码示例

\`\`\`typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const sendMessage = async (content: string) => {
  const response = await fetch('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
  return response.json();
};
\`\`\`

### 数学公式

行内公式：$E = mc^2$

块级公式：
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

### 数据表格

| 功能 | 状态 | 说明 |
|------|------|------|
| 流式输出 | ✅ | SSE 逐字渲染 |
| Markdown | ✅ | 完整支持 |
| 代码高亮 | ✅ | highlight.js |
| LaTeX 公式 | ✅ | KaTeX 渲染 |

> 💡 **提示**：这是一个模拟响应，实际使用时请接入真实的 AI 服务接口。

如果你有其他问题，随时告诉我！`,
  react: `## React 18 新特性详解

React 18 引入了许多令人兴奋的新特性：

### 1. 并发渲染 (Concurrent Rendering)

\`\`\`jsx
import { startTransition } from 'react';

// 紧急更新
setInputValue(input);

// 过渡更新
startTransition(() => {
  setSearchQuery(input);
});
\`\`\`

### 2. 自动批处理 (Automatic Batching)

React 18 会自动对多个状态更新进行批处理：

\`\`\`jsx
function handleClick() {
  setCount(c => c + 1);
  setFlag(f => !f);
  // React 18 只会重新渲染一次！
}
\`\`\`

### 3. Suspense for Data Fetching

\`\`\`jsx
<Suspense fallback={<Spinner />}>
  <Comments />
</Suspense>
\`\`\`

### 4. 新的 Hooks

- \`useId\` - 生成唯一 ID
- \`useTransition\` - 标记非紧急更新
- \`useDeferredValue\` - 延迟更新值

$$
\\text{渲染性能提升} = \\frac{\\text{并发渲染}}{\\text{阻塞渲染}} \\times 100\\%
$$

希望这些信息对你有帮助！`,
  code: `这里是一个完整的 TypeScript 代码示例：

\`\`\`typescript
import { useState, useCallback } from 'react';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);

  const addTodo = useCallback((text: string) => {
    setTodos(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        text,
        completed: false,
      },
    ]);
  }, []);

  const toggleTodo = useCallback((id: string) => {
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  }, []);

  const deleteTodo = useCallback((id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  }, []);

  return {
    todos,
    addTodo,
    toggleTodo,
    deleteTodo,
  };
}
\`\`\`

**使用方式：**

\`\`\`tsx
function TodoList() {
  const { todos, addTodo, toggleTodo, deleteTodo } = useTodos();

  return (
    <div>
      <input onKeyDown={e => e.key === 'Enter' && addTodo(e.target.value)} />
      {todos.map(todo => (
        <div key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => toggleTodo(todo.id)}
          />
          <span>{todo.text}</span>
          <button onClick={() => deleteTodo(todo.id)}>删除</button>
        </div>
      ))}
    </div>
  );
}
\`\`\`

这就是一个完整的 React Hooks 示例！`,
};

export const mockStreamChat = (
  messages: Message[],
  onMessage: (msg: SSEMessage) => void,
  onComplete: () => void
): (() => void) => {
  const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
  const userContent = lastUserMessage?.content?.toLowerCase() || '';

  let responseText = mockResponses.default;
  if (userContent.includes('react') || userContent.includes('react18')) {
    responseText = mockResponses.react;
  } else if (userContent.includes('代码') || userContent.includes('code')) {
    responseText = mockResponses.code;
  }

  let index = 0;
  let isCancelled = false;

  const streamNext = () => {
    if (isCancelled || index >= responseText.length) {
      onMessage({ type: 'done', data: '' });
      onComplete();
      return;
    }

    const chunkSize = Math.floor(Math.random() * 5) + 1;
    const chunk = responseText.slice(index, index + chunkSize);
    index += chunkSize;

    onMessage({ type: 'content', data: chunk });

    const delay = Math.random() * 30 + 10;
    setTimeout(streamNext, delay);
  };

  setTimeout(streamNext, 500);

  return () => {
    isCancelled = true;
  };
};

export const estimateTokens = (text: string): number => {
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = text.split(/\s+/).filter(w => w.length > 0).length;
  return Math.ceil(chineseChars * 1.5 + englishWords * 0.8);
};

export const truncateMessages = (
  messages: Message[],
  maxTokens: number = 4000
): Message[] => {
  let totalTokens = 0;
  const result: Message[] = [];

  for (let i = messages.length - 1; i >= 0; i--) {
    const tokens = estimateTokens(messages[i].content);
    if (totalTokens + tokens > maxTokens && result.length > 0) {
      break;
    }
    totalTokens += tokens;
    result.unshift(messages[i]);
  }

  return result;
};
