import Header from './header';
import Chat from './chat';

export default function HomePage() {
  return (
    <div>
      <Header title="AI Chatbot — Next.js + Groq" />
      <Chat />
    </div>
  );
}