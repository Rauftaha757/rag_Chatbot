import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import ReactMarkdown from 'react-markdown';

function getInitialSessions() {
  const saved = localStorage.getItem('chat_sessions');
  if (saved) return JSON.parse(saved);
  return [{
    id: Date.now().toString(),
    title: 'Hi! Ask me anything about your insurance.',
    messages: [
      { sender: 'bot', text: 'Hi! Ask me anything about your insurance.' }
    ]
  }];
}

function App() {
  const [sessions, setSessions] = useState(getInitialSessions());
  const [currentSessionId, setCurrentSessionId] = useState(sessions[0].id);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState('light');
  const recognitionRef = useRef(null);

  // Persist sessions in localStorage
  useEffect(() => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Get current session
  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession ? currentSession.messages : [];

  // Web Speech API setup
  const getRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    if (!recognitionRef.current) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
    }
    return recognitionRef.current;
  };

  const handleMicClick = () => {
    const recognition = getRecognition();
    if (!recognition) {
      alert('Sorry, your browser does not support speech recognition.');
      return;
    }
    if (!listening) {
      recognition.start();
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setListening(false);
      };
      recognition.onerror = (event) => {
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
    } else {
      recognition.stop();
      setListening(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage = { sender: 'user', text: input };
    setInput('');
    setLoading(true);
    // Add user message
    setSessions(prev => prev.map(s =>
      s.id === currentSessionId
        ? { ...s, messages: [...s.messages, userMessage] }
        : s
    ));
    try {
      // Show a loading message from the bot
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? { ...s, messages: [...s.messages, { sender: 'bot', text: 'Thinking...' }] }
          : s
      ));
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userMessage.text })
      });
      const data = await res.json();
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? {
              ...s,
              messages: [
                ...s.messages.slice(0, -1),
                { sender: 'bot', text: data.answer || 'Sorry, I could not find an answer.' }
              ],
              // Set title to first user message if this is the first user message
              title: s.messages.filter(m => m.sender === 'user').length === 1 ? userMessage.text.slice(0, 30) : s.title
            }
          : s
      ));
    } catch (err) {
      setSessions(prev => prev.map(s =>
        s.id === currentSessionId
          ? {
              ...s,
              messages: [
                ...s.messages.slice(0, -1),
                { sender: 'bot', text: 'Sorry, there was an error connecting to the server.' }
              ]
            }
          : s
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    const newSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [
        { sender: 'bot', text: 'Hi! Ask me anything about your insurance.' }
      ]
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
  };

  // Delete a chat session by id
  const handleDeleteChat = (id) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    // If the current session is deleted, switch to the first remaining session
    if (id === currentSessionId && sessions.length > 1) {
      const remaining = sessions.filter(s => s.id !== id);
      setCurrentSessionId(remaining[0].id);
    } else if (sessions.length === 1) {
      // If last session deleted, create a new one
      const newSession = {
        id: Date.now().toString(),
        title: 'Hi! Ask me anything about your insurance.',
        messages: [
          { sender: 'bot', text: 'Hi! Ask me anything about your insurance.' }
        ]
      };
      setSessions([newSession]);
      setCurrentSessionId(newSession.id);
    }
  };

  return (
    <div className={`App ${theme}`}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-placeholder">💬</div>
        </div>
        <button className="new-chat-btn" onClick={handleNewChat}>+ New Chat</button>
        <div className="chat-history">
          {sessions.map(session => (
            <div
              key={session.id}
              className={`chat-history-item${session.id === currentSessionId ? ' active' : ''}`}
              onClick={() => setCurrentSessionId(session.id)}
            >
              <span>{session.title || 'New Chat'}</span>
              <button
                className="delete-chat-btn"
                onClick={e => { e.stopPropagation(); handleDeleteChat(session.id); }}
                title="Delete chat"
              >🗑️</button>
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
        </div>
      </aside>
      <main className="chat-main">
        <div className="messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.sender}`}>
              {msg.sender === 'bot' ? (
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              ) : (
                msg.text
              )}
            </div>
          ))}
        </div>
        <div className="input-area">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type your question..."
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={listening || loading}
          />
          <button className={`mic-btn${listening ? ' listening' : ''}`} onClick={handleMicClick} disabled={listening || loading}>
            {listening ? '🎤...' : '🎤'}
          </button>
          <button className="send-btn" onClick={handleSend} disabled={listening || loading}>Send</button>
        </div>
      </main>
    </div>
  );
}

export default App;
