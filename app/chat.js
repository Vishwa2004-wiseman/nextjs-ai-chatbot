'use client';

import { useEffect, useRef, useState } from 'react';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // Auto-scroll to bottom on new content
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);

    // Append an empty assistant message we will stream into.
    setMessages((m) => [...m, { role: 'assistant', content: '' }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Request failed: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: 'assistant', content: acc };
          return copy;
        });
      }
    } catch (err) {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: 'assistant',
          content: `Error: ${err.message}`,
        };
        return copy;
      });
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div style={styles.wrap}>
      <div ref={scrollRef} style={styles.messages}>
        {messages.length === 0 && (
          <p style={styles.empty}>
            Ask anything. e.g. &quot;Explain React Server Components in 2 lines.&quot;
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              ...styles.bubbleRow,
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                ...styles.bubble,
                background: m.role === 'user' ? '#2563eb' : '#e5e7eb',
                color: m.role === 'user' ? 'white' : '#111',
              }}
            >
              {m.content || (loading ? '…' : '')}
            </div>
          </div>
        ))}
      </div>

      <div style={styles.inputRow}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Type your message..."
          style={styles.input}
          disabled={loading}
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          style={{
            ...styles.button,
            opacity: loading || !input.trim() ? 0.6 : 1,
          }}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    maxWidth: 720,
    margin: '24px auto',
    padding: 16,
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    fontFamily: 'system-ui, sans-serif',
  },
  messages: {
    height: 420,
    overflowY: 'auto',
    padding: 12,
    background: '#fafafa',
    borderRadius: 8,
    marginBottom: 12,
  },
  empty: { color: '#6b7280', textAlign: 'center', marginTop: 160 },
  bubbleRow: { display: 'flex', marginBottom: 8 },
  bubble: {
    maxWidth: '75%',
    padding: '10px 12px',
    borderRadius: 12,
    whiteSpace: 'pre-wrap',
    lineHeight: 1.4,
  },
  inputRow: { display: 'flex', gap: 8 },
  input: {
    flex: 1,
    padding: '10px 12px',
    border: '1px solid #d1d5db',
    borderRadius: 8,
    fontSize: 14,
    outline: 'none',
  },
  button: {
    padding: '10px 16px',
    background: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 600,
  },
};
