'use client'; //This component use React hooks(useState, useEffect, useRef) and event Handlers(onClick,onChange,onKeyDown).Those only run in the browser. The use client tells Next.js ship this code to the browser , and give it a JS runtime.

import { useEffect, useRef, useState } from 'react'; //Hiring workers for our cafe. React offers the workers.

//useState - Worker for remembering things
//useEffect - Worker for doing something after changes happen
//useRef - Worker for remembering actual physical objects.

export default function Chat() { //create a component -> Chat
  const [messages, setMessages] = useState([]); //Put an empty message notebook on the table(message=[] contains nothing)
  const [input, setInput] = useState(''); //User typing box , initially empty. if user types "Hello", then input="Hello".
  const [loading, setLoading] = useState(false);//traffic signal - false => Not busy, when sending - True => means busy.This prevents spamming.
  const scrollRef = useRef(null);//adding a sticky note to the message container. "This box is important."

  // Auto-scroll to bottom on new content
  useEffect(() => {  //run this after rendering
    scrollRef.current?.scrollTo({ //scrollRef.current becomes <div> the actual message container.Find message container and scroll it, ?. => means If it exists , continue, Otherwise stop quietly.W/O it "null.scrollTo()" => would crash
      top: scrollRef.current.scrollHeight,//Move to total content height, means Conatiner = height = 400px, Messages = height=1200px, Scroll to 1200px, Bottom reached.
      behavior: 'smooth', //instead of JUMP!, it moves "slowly".
    });
  }, [messages, loading]);//Dependency => run whenever messages change, loading changes.

  async function send() { //User presses Send, Waiter begins working.
    const text = input.trim();//eg:"    hello      " -> removes useless spaves becomes "hello"
    if (!text || loading) return;//if no msgs or already busy, loading=True -> Stop immediately.

    const next = [...messages, { role: 'user', content: text }];//suppose old = {role:'user',content:'Hi'} and add new = {role:'user',content:'Hi'},{:'user',content:'How are you'}, ...messages means Take all old items.
    setMessages(next);//Update state
    setInput('');//Clear typing box
    setLoading(true);//Busy Mode ON.

    // Append an empty assistant message we will stream into.
    setMessages((m) => [...m, { role: 'assistant', content: '' }]);//Create an empty AI bubble -> Initially AI: (Nothing inside yet) , Lter streaming fils it.

    try {
      const res = await fetch('/api/chat', { //Waiter leaves cafe and goes to kirchen.
        method: 'POST',//I'm sending data, GET - give data, POST - Take this data.
        headers: { 'Content-Type': 'application/json' },//Attach a label, Inside box = JSON.
        body: JSON.stringify({ messages: next }),//turns {messages:[...]} into string data - because network transports text.
      });

      if (!res.ok || !res.body) { //Checks Did server fail? Possible 404,500.
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Request failed: ${res.status}`);//if bad throw a new error meaning something exploded, jump to catch.
      }
//Streaming
      const reader = res.body.getReader();//Imagine water pipe. Instead of receiing whole water, "Hello I am AI" - you receive Hel , lo, I , am , AI(piece- by - piece)
      const decoder = new TextDecoder();//Decoder translates "Hello" = 101010100101(computer receives binary).
      let acc = '';//Accumulator(Basket collecting words) , Initially = ""

      while (true) { //Infinite reading loop, means Keep reading forever.
        const { done, value } = await reader.read();//wor-by-word until we get a full word(done=True),eg.First,value="Hel",done="false", Second: value="lo",done-false,Third:done=True.
        if (done) break; //if done=true - break.(exit the loop)
        acc += decoder.decode(value, { stream: true });//collect chunks - step-by-step "Hel","Hello","Hello AI"...
        setMessages((m) => { //Update UI, copy current messages
          const copy = [...m];//Replace last assistant bubble.
          copy[copy.length - 1] = { role: 'assistant', content: acc };
          return copy;//Screen updates , AI:H, AI:He, AI:Hel, AI:Hello (Lke ChatGPT typing).
        });
      }
    } catch (err) { //If anything fails -> Network issue, api dead, server error
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: 'assistant',
          content: `Error: ${err.message}`,//inside assistant bubble.
        };
        return copy;
      });
    } finally { //ALways runs - Busy Mode -ON, OFF.
      setLoading(false);
    }
  }

  function handleKey(e) { //Listens for keyboard.
    if (e.key === 'Enter' && !e.shiftKey) {//Pressed enter , but NOT Shift+Enter
      e.preventDefault(); //stops browser default behaviour.
      send();
    }
  }

  return (
    <div style={styles.wrap}> //Big Box
      <div ref={scrollRef} style={styles.messages}> //Messages container, Attach reference("Put sticky note on this box")
        {messages.length === 0 && ( //empty state : If no message show "Ask anything".
          <p style={styles.empty}>
            Ask anything. e.g. &quot;Explain React Server Components in 2 lines.&quot;
          </p>
        )}
        {messages.map((m, i) => ( //message display, -> Take every message and create chat bubbles.
          <div
            key={i}//Eg. {role:'user',content:'Hi'},{role:'assistant',content:'Hello'} => Output: User: Hi, AI: Hello.
            style={{
              ...styles.bubbleRow,
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', //Bubble positioning - User(right), AI(left) Like Whatsapp.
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
          value={input}//textbox value always equals state.
          onChange={(e) => setInput(e.target.value)}//every key types updates memory. eg.User types: H -> input="H",User types: He-> input="He"
          onKeyDown={handleKey}
          placeholder="Type your message..."
          style={styles.input}
          disabled={loading}
        />
        <button
          onClick={send} //Send Button, Press button-> run send()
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

const styles = { //Just a box containing CSS. 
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
