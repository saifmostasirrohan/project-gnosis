import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { auth, db } from './firebase';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, addDoc, getDocs, query, where, serverTimestamp } from "firebase/firestore";
import './index.css';

function App() {
  // File Upload State
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Compare State
  const [compareFile, setCompareFile] = useState(null);
  const [comparing, setComparing] = useState(false);

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef(null);

  // Firebase Auth State
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  
  // Library State
  const [viewingLibrary, setViewingLibrary] = useState(false);
  const [savedPapers, setSavedPapers] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Listen for Firebase Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchLibrary(currentUser.uid);
      } else {
        setSavedPapers([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);

  // ---- Auth Functions ----
  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setViewingLibrary(false);
  };

  // ---- Database Functions ----
  const saveToLibrary = async () => {
    if (!user || !result) return;
    setIsSaving(true);
    try {
      await addDoc(collection(db, "papers"), {
        userId: user.uid,
        title: file ? file.name : "Uploaded Paper",
        summary: result.summary,
        savedAt: serverTimestamp()
      });
      setSaveSuccess(true);
      fetchLibrary(user.uid);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving to database:", err);
      alert("Failed to save. Did you enable Firestore in Test Mode?");
    } finally {
      setIsSaving(false);
    }
  };

  const fetchLibrary = async (userId) => {
    try {
      const q = query(collection(db, "papers"), where("userId", "==", userId));
      const querySnapshot = await getDocs(q);
      const papers = [];
      querySnapshot.forEach((doc) => {
        papers.push({ id: doc.id, ...doc.data() });
      });
      setSavedPapers(papers);
    } catch (err) {
      console.error("Error fetching library:", err);
    }
  };

  // ---- Upload Functions ----
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setStatus('');
      setChatHistory([]);
      setSaveSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setStatus('loading');
    setChatHistory([]);
    setSaveSuccess(false);
    
    const formData = new FormData();
    formData.append('paper', file);

    try {
      const response = await fetch('http://localhost:5000/api/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setStatus('success');
        setResult(data);
      } else {
        setStatus('Error: ' + data.error);
      }
    } catch (err) {
      setStatus('Failed to connect to the server.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ---- Compare Functions ----
  const handleCompareFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setCompareFile(e.target.files[0]);
    }
  };

  const handleCompare = async () => {
    if (!compareFile) return;
    setComparing(true);
    setStatus('comparing');
    
    const formData = new FormData();
    formData.append('paper', compareFile);

    try {
      const response = await fetch('http://localhost:5000/api/compare-pdf', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setStatus('success');
        setResult({
          message: 'Paper Comparison Complete',
          summary: data.comparisonSummary,
          pages: 'N/A'
        });
        setCompareFile(null);
      } else {
        setStatus('Error: ' + data.error);
      }
    } catch (err) {
      setStatus('Failed to connect to the server.');
      console.error(err);
    } finally {
      setComparing(false);
    }
  };

  // ---- Chat Functions ----
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setIsChatting(true);

    const newHistory = [...chatHistory, { role: 'user', content: userMessage }];
    setChatHistory(newHistory);

    try {
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history: chatHistory }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setChatHistory([...newHistory, { role: 'model', content: data.reply }]);
      } else {
        setChatHistory([...newHistory, { role: 'model', content: "Error: " + data.error }]);
      }
    } catch (err) {
      console.error(err);
      setChatHistory([...newHistory, { role: 'model', content: "Error: Could not reach the server." }]);
    } finally {
      setIsChatting(false);
    }
  };

  // ---- Status rendering helper ----
  const renderStatus = () => {
    if (!status) return null;
    if (status === 'loading') {
      return <p className="status-text"><span className="pulse-dot"></span> Reading PDF and generating AI summary...</p>;
    }
    if (status === 'comparing') {
      return <p className="status-text"><span className="pulse-dot"></span> Analyzing and comparing both papers...</p>;
    }
    if (status === 'success') {
      return <p className="status-text success">✓ Done!</p>;
    }
    const isError = status.includes('Error') || status.includes('Failed');
    return <p className={`status-text ${isError ? 'error' : ''}`}>{status}</p>;
  };

  // ============================
  //  RENDER
  // ============================
  return (
    <div className="app-container">
      {/* ── Header & Auth ── */}
      <header className="header">
        <div>
          <h1>Gnosis</h1>
          <p>Your intelligent academic research assistant</p>
          {user && (
            <div className="nav-tabs">
              <button 
                onClick={() => setViewingLibrary(false)} 
                className={`nav-tab ${!viewingLibrary ? 'active' : ''}`}
              >
                🔬 Research
              </button>
              <button 
                onClick={() => setViewingLibrary(true)} 
                className={`nav-tab ${viewingLibrary ? 'active' : ''}`}
              >
                📚 My Library ({savedPapers.length})
              </button>
            </div>
          )}
        </div>
        
        <div className="auth-panel glass-card">
          {user ? (
            <div>
              <p className="auth-user-info">Signed in as <strong>{user.email}</strong></p>
              <button onClick={handleLogout} className="btn-danger-text">Sign out</button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
              <h3>Welcome to Gnosis</h3>
              <input 
                type="email" 
                placeholder="Email" 
                className="input-field" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
              />
              <input 
                type="password" 
                placeholder="Password" 
                className="input-field" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
              />
              <div className="auth-btn-row">
                <button onClick={handleLogin} className="btn btn-primary" style={{ flex: 1 }}>Login</button>
                <button onClick={handleSignUp} className="btn btn-secondary" style={{ flex: 1 }}>Sign Up</button>
              </div>
              {authError && <p className="auth-error">{authError}</p>}
            </form>
          )}
        </div>
      </header>

      {viewingLibrary ? (
        /* ── Library View ── */
        <div className="glass-card">
          <h2 className="section-title"><span className="icon">📚</span> My Saved Papers</h2>
          {savedPapers.length === 0 ? (
            <p className="library-empty">Your library is empty. Upload and summarize papers to start building your collection.</p>
          ) : (
            <div className="library-grid">
              {savedPapers.map((paper, i) => (
                <div key={paper.id} className="library-card" style={{ animationDelay: `${i * 0.08}s` }}>
                  <h3>{paper.title}</h3>
                  <div className="summary-content">
                    <ReactMarkdown>{paper.summary}</ReactMarkdown>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Research View ── */
        <div className="main-grid">
          {/* Left Column */}
          <div className="left-panel">
            {/* Upload Card */}
            <div className="glass-card">
              <h2 className="section-title"><span className="icon">📄</span> Upload PDF</h2>
              <p className="section-subtitle">Upload a research paper to generate an AI-powered summary and start an interactive Q&A session.</p>
              
              <input 
                type="file" 
                id="pdf-upload" 
                className="file-input" 
                accept="application/pdf" 
                onChange={handleFileChange}
              />
              <label htmlFor="pdf-upload" className="upload-label">
                📎 Choose a PDF file
              </label>

              {file && (
                <div className="selected-file">
                  <p>Selected: <strong>{file.name}</strong></p>
                  <button 
                    className="btn btn-success" 
                    onClick={handleUpload}
                    disabled={loading}
                    style={{ width: '100%', marginTop: '0.75rem' }}
                  >
                    {loading ? '⏳ Processing...' : '✨ Upload & Summarize'}
                  </button>
                </div>
              )}

              {renderStatus()}
            </div>
            
            {/* Compare Card — only visible after a paper is loaded */}
            {result && (
              <div className="glass-card compare-card" style={{ marginTop: '1.5rem' }}>
                <h2 className="section-title" style={{ color: 'var(--accent-purple)' }}>
                  <span className="icon">⚖️</span> Compare Papers
                </h2>
                <p className="section-subtitle">Upload a second PDF to see an AI-generated comparison highlighting similarities and differences.</p>
                
                <input 
                  type="file" 
                  id="compare-upload" 
                  className="file-input" 
                  accept="application/pdf" 
                  onChange={handleCompareFileChange}
                />
                <label htmlFor="compare-upload" className="upload-label purple-tint">
                  📎 Choose 2nd PDF
                </label>

                {compareFile && (
                  <div className="selected-file">
                    <p>Selected: <strong>{compareFile.name}</strong></p>
                    <button 
                      className="btn btn-purple" 
                      onClick={handleCompare}
                      disabled={comparing}
                      style={{ width: '100%', marginTop: '0.75rem' }}
                    >
                      {comparing ? '⏳ Comparing...' : '⚖️ Compare Papers'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column — AI Output & Chat */}
          <div className="right-panel">
            <div className="glass-card output-card">
              {result ? (
                <div>
                  {/* Result Header */}
                  <div className="result-header">
                    <h3>✅ {result.message}</h3>
                    {user && (
                      <button 
                        onClick={saveToLibrary} 
                        className={`btn ${saveSuccess ? 'btn-ghost' : 'btn-primary'}`}
                        disabled={isSaving || saveSuccess}
                      >
                        {saveSuccess ? '✓ Saved!' : isSaving ? 'Saving...' : '💾 Save to Library'}
                      </button>
                    )}
                  </div>
                  {!user && (
                    <p className="save-hint">Create an account to save summaries to your personal library.</p>
                  )}

                  {/* Summary */}
                  <div className="summary-content">
                    <ReactMarkdown>{result.summary}</ReactMarkdown>
                  </div>

                  {/* Chat Interface */}
                  <div className="chat-container">
                    <h3 className="chat-title">💬 Chat with this Paper</h3>
                    
                    <div className="chat-history">
                      {chatHistory.length === 0 ? (
                        <p className="chat-placeholder">
                          Ask anything about this paper — methodology, findings, key terms, or request an ELI5 explanation.
                        </p>
                      ) : (
                        chatHistory.map((msg, index) => (
                          <div key={index} className={`chat-bubble ${msg.role}`}>
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        ))
                      )}
                      {isChatting && (
                        <div className="chat-bubble model typing-indicator">
                          <span className="pulse-dot"></span> Gnosis is thinking...
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <form onSubmit={handleChatSubmit} className="chat-input-area">
                      <input 
                        type="text" 
                        className="chat-input"
                        placeholder="Ask a question about this paper..."
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        disabled={isChatting}
                      />
                      <button type="submit" className="btn btn-primary" disabled={isChatting || !chatInput.trim()}>
                        Send
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">✨</div>
                  <h3>Ready to analyze</h3>
                  <p>Upload a research paper PDF to generate an AI summary and unlock the interactive chat.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
