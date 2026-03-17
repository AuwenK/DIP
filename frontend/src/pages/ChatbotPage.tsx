import { FormEvent, useState } from 'react';
import { generateGeminiReply } from '../api/gemini';
import { Button } from '../components/ui/Button';
import { MathText } from '../components/ui/MathText';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatbotPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hi! I am Owen your friendly AI assistant. Ask me anything about engineering or just have a chat!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    setError('');
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    setLoading(true);

    try {
      const reply = await generateGeminiReply(prompt);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: reply || 'I could not generate a response.' },
      ]);
    } catch {
      setError('Failed to get a response. Check your Gemini backend configuration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-text-main">AI Chatbot</h1>
        <p className="text-sm text-gray-500 mt-1">Powered by NTU's No.1 EEE student.</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-4 h-[60vh] overflow-y-auto space-y-3">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
              message.role === 'user'
                ? 'ml-auto bg-primary text-white'
                : 'mr-auto bg-gray-100 text-text-main'
            }`}
          >
            {message.role === 'assistant' ? (
              <MathText content={message.content} />
            ) : (
              <p className="whitespace-pre-wrap">{message.content}</p>
            )}
          </div>
        ))}

        {loading && (
          <div className="mr-auto bg-gray-100 text-text-main rounded-2xl px-4 py-3 text-sm">
            Thinking...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <textarea
          className="input h-24 resize-none"
          placeholder="Ask a question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" disabled={!input.trim()} isLoading={loading}>
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
