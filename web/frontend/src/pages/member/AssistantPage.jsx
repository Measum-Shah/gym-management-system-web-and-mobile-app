import { useState } from 'react';
import { Send } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/Card';

const SUGGESTIONS = [
  'What is my daily calorie and macro target?',
  'Summarize my current diet plan.',
  'What is my weekly workout split?',
  'When does my membership expire?',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello. Ask me about your BMI, daily calorie and macro targets, active diet meals, workout routine, or membership status.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendQuestion = async (text) => {
    const q = (text || input).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.post('/ai/assistant', { question: q });
      setMessages((prev) => [...prev, { sender: 'assistant', text: res.data.answer }]);
    } catch {
      setMessages((prev) => [...prev, { sender: 'assistant', text: 'Unable to reach assistant right now.' }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title="AI FITNESS ASSISTANT" subtitle="Context-aware guidance from your live health profile and plans">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sendQuestion(s)}
              className="px-3 py-1.5 text-xs bg-[#121214] hover:bg-[#222228] text-[#F4F4F5] rounded-md border border-[#2E2E35]"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="h-80 overflow-y-auto border-[1.5px] border-[#2E2E35] rounded-md p-4 bg-[#121214] space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] p-3 rounded-md text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'ml-auto bg-[#F4F4F5] text-[#121214] font-medium'
                  : 'bg-[#1A1A1E] border border-[#2E2E35] text-[#F4F4F5]'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your plan..."
            className="flex-1 px-3 py-2 text-sm border-[1.5px] border-[#2E2E35] rounded-md bg-[#121214]"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2 bg-[#16A34A] hover:bg-[#22C55E] text-[#121214] text-xs font-bold rounded-md flex items-center gap-1.5 disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </Card>
  );
}
