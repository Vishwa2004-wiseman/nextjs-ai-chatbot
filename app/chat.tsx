'use client'; // This component uses React hooks (useState, useEffect, useRef) and event handlers (onClick, onChange, onKeyDown). Those only run in the browser. 'use client' tells Next.js to ship this code to the browser and give it a JS runtime.

import { useEffect, useRef, useState } from 'react'; // Hiring workers for our cafe. React offers the workers.

// useState - Worker for remembering things
// useEffect - Worker for doing something after changes happen
// useRef   - Worker for remembering actual physical objects.

// ── TYPE 1: Message ──────────────────────────────────────────────
// A Message has exactly two shapes — it's either FROM a user or FROM the assistant.
// The 'user' | 'assistant' part is called a "union type". role can ONLY be one of
// these two exact strings. If I try to set role = 'admin', TypeScript will error.
type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export default function Chat() {
  // ── TYPE 2: useState<Message[]> ────────────────────────────────
  // The <Message[]> tells useState: this state holds an ARRAY of Message objects.
  // Without it, TS would guess from [] that it's "never[]" — a useless empty array
  // type that you can't push anything into.
  const [messages, setMessages] = useState<Message[]>([]); // Empty message notebook on the table.
  const [input, setInput] = useState<string>('');           // User typing box, initially empty.
  const [loading, setLoading] = useState<boolean>(false);   // Traffic signal — false = free, true = busy. Prevents spamming.

  // ── TYPE 3: useRef<HTMLDivElement | null> ──────────────────────
  // The ref will eventually point to a <div> in the DOM, but BEFORE the component
  // mounts it's null. So the type is "either an HTMLDivElement or null".
  const scrollRef = useRef<HTMLDivElement | null>(null); // Sticky note on the message container.

  // Auto-scroll to bottom on new content
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight, // Scroll all the way to the bottom of the container.
      behavior: 'smooth',                  // Smooth animation instead of a jump.
    });
  }, [messages, loading]); // Re-run this effect whenever messages OR loading changes.

  async function send() {
    const text = input.trim();             // Remove leading/trailing whitespace.
    if (!text || loading) return;          // Don't send empty messages or if already sending.

    const next: Message[] = [...messages, { role: 'user', content: text }];
    // Note: the `: Message[]` annotation isn't strictly needed because TS can infer it,
    // but writing it makes the intent obvious to any reader.

    setMessages(next);
    setInput('');
    setLoading(true);

    // Append an empty assistant message we will stream into.
    setMessages((m) => [...m, { role: 'assistant', content: '' }]); // Empty AI bubble — fills as the stream arrives.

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

      // Streaming — read the response body chunk by chunk like a water pipe.
      const reader = res.body.getReader();
      const decoder = new TextDecoder(); // Translates bytes (Uint8Array) into a string.
      let acc = '';                       // Accumulator — collects chunks as they arrive.

      while (true) {
        const { done, value } = await reader.read();
        // done = true means the server closed the stream.
        // value = a chunk of bytes (Uint8Array) on this iteration.
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: 'assistant', content: acc }; // Replace the last (empty assistant) bubble with the accumulated text so far.
          return copy;
        });
      }
    } catch (err) {
      // ── TYPE 4: Error narrowing ─────────────────────────────────
      // In strict TS, `err` in a catch block is `unknown` by default — we don't
      // know what was thrown. We narrow it with `instanceof Error` before reading .message.
      const errorMessage = err instanceof Error ? err.message : 'Something went wrong';
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: 'assistant',
          content: `Error: ${errorMessage}`,
        };
        return copy;
      });
    } finally {
      setLoading(false); // Always runs — turn busy mode off whether success or failure.
    }
  }

  // ── TYPE 5: React.KeyboardEvent<HTMLInputElement> ─────────────
  // The event object passed to onKeyDown when it fires on an <input>.
  // The <HTMLInputElement> generic tells TS what kind of element e.target is.
  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Stop the browser's default Enter behavior.
      send();
    }
  }

  return (
    <div style={styles.wrap}>
      {/* Messages container — scrollRef points to this div */}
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
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', // User right, assistant left.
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
          // ── TYPE 6: React.ChangeEvent<HTMLInputElement> ───────
          // e.target is fully typed — TS knows e.target.value is a string.
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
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

// ── TYPE 7: Record<string, React.CSSProperties> ───────────────────
// styles is an object where every key is a string and every value is a valid
// CSS-in-JS style object. React.CSSProperties is built-in — it knows that
// `overflowY` must be 'auto' | 'scroll' | 'hidden' | ..., not just any string.
const styles: Record<string, React.CSSProperties> = {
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
