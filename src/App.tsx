import { useEffect } from 'react';
import { Sidebar, ChatArea } from './components';
import { useChatStore } from './store/chatStore';
import './App.css';

function App() {
  const theme = useChatStore(state => state.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div className="app-container">
      <Sidebar />
      <ChatArea />
    </div>
  );
}

export default App;
