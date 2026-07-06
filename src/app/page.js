"use client";

import { useState } from 'react';

export default function Home() {
  const [inputMode, setInputMode] = useState('text');
  const [textInput, setTextInput] = useState('');
  const [file, setFile] = useState(null);
  
  const [length, setLength] = useState('Standard');
  const [focusArea, setFocusArea] = useState('');
  const [audience, setAudience] = useState('General reader');
  
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSummary(null);

    try {
      const formData = new FormData();
      formData.append('mode', inputMode);
      formData.append('length', length);
      formData.append('focusArea', focusArea);
      formData.append('audience', audience);

      if (inputMode === 'text') {
        if (!textInput.trim()) throw new Error("Please enter some text to summarize.");
        formData.append('text', textInput);
      } else {
        if (!file) throw new Error("Please select a PDF file.");
        formData.append('file', file);
      }

      const res = await fetch('/api/summarize', {
        method: 'POST',
        body: formData,
      });

      let data = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Server Error: ${res.status} ${res.statusText}. ${text ? 'Details: ' + text.substring(0,100) : 'Empty response'}`);
      }
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate summary');
      }

      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <div className="glass">
        <h1 className="title">Document AI</h1>
        <p className="subtitle">Expert Summarization Assistant</p>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          Developed by Mizanur Rahman
        </p>

        <div className="toggle-group">
          <button 
            type="button"
            className={`toggle-btn ${inputMode === 'text' ? 'active' : ''}`}
            onClick={() => setInputMode('text')}
          >
            Paste Text
          </button>
          <button 
            type="button"
            className={`toggle-btn ${inputMode === 'pdf' ? 'active' : ''}`}
            onClick={() => setInputMode('pdf')}
          >
            Upload PDF
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {inputMode === 'text' ? (
            <div className="form-group">
              <label>Text Content</label>
              <textarea 
                placeholder="Paste your long text passages here..."
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
              />
            </div>
          ) : (
            <div className="form-group">
              <label>PDF Document</label>
              <label className="file-drop">
                <input 
                  type="file" 
                  accept=".pdf" 
                  onChange={handleFileChange} 
                  style={{ display: 'none' }}
                />
                <div>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)', marginBottom: '1rem' }}>
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="12" y1="18" x2="12" y2="12"></line>
                    <line x1="9" y1="15" x2="15" y2="15"></line>
                  </svg>
                  <p>{file ? file.name : "Click to select or drop a PDF here"}</p>
                </div>
              </label>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Summary Length</label>
              <select value={length} onChange={(e) => setLength(e.target.value)}>
                <option value="Brief">Brief (2-3 sentences)</option>
                <option value="Standard">Standard (1 paragraph)</option>
                <option value="Detailed">Detailed (multiple paragraphs + bullets)</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Target Audience</label>
              <select value={audience} onChange={(e) => setAudience(e.target.value)}>
                <option value="General reader">General Reader</option>
                <option value="Technical expert">Technical Expert</option>
                <option value="ELI5">ELI5 (Explain like I'm 5)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Focus Area (Optional)</label>
            <input 
              type="text" 
              placeholder="e.g., Summarize only the methodology section" 
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
            />
          </div>

          {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px' }}>{error}</div>}

          <button type="submit" className="btn" disabled={loading}>
            {loading ? <span className="loader"></span> : 'Generate Summary'}
          </button>
        </form>

        {summary && (
          <div className="summary-result glass" style={{ marginTop: '2rem', border: '1px solid var(--primary)' }}>
            <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Analysis Result</h2>
            <div 
              className="summary-content"
              dangerouslySetInnerHTML={{ __html: summary.replace(/\n/g, '<br/>') }}
            />
          </div>
        )}
      </div>
    </main>
  );
}
