import { useState, useRef, useEffect } from 'react';
import { Send, Bot, Sparkles, Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';

// نفس قاعدة المعرفة (Rule-Based)
const knowledgeBase = [
  {
    keywords: ['مشاريع', 'مشروع', 'نشطة'],
    response: 'لديك حالياً **86 مشروعاً نشطاً**. أعلى 3 مشاريع:\n1. إعادة بناء 200 وحدة سكنية - حمص\n2. تأهيل مستشفى دوما\n3. فتح طريق حلب - دمشق',
  },
  {
    keywords: ['تكلفة', 'تكاليف', 'ميزانية'],
    response: 'التكلفة الإجمالية للمشاريع النشطة: **21.6 مليون دولار**.\nأعلى التكاليف:\n• إعادة بناء 200 وحدة سكنية: 12.5M $\n• تأهيل مستشفى دوما: 4.8M $',
  },
  {
    keywords: ['أضرار', 'مدمرة', 'مباني'],
    response: 'إجمالي الأضرار المقيّمة: **108 مليار $**.\nأعلى المناطق: حلب (45%)، دمشق (34%)، حمص (28%).',
  },
  {
    keywords: ['أولويات', 'أولوية', 'ترتيب'],
    response: 'أعلى 3 مناطق:\n1. **حي الجلوم - حلب** (94%)\n2. حي القدم - دمشق (89%)\n3. حي الوعر - حمص (85%)',
  },
  {
    keywords: ['roi', 'عائد'],
    response: 'ROI للمشاريع:\n• طريق حلب - دمشق: **A** (57.1)\n• مستشفى دوما: **A** (5.8)\n• مدرسة الجلوم: **C** (1.25)',
  },
  {
    keywords: ['توصية', 'توصيات', 'نصيحة'],
    response: 'التوصيات:\n✅ نوصي بالبدء بمشروع المياه في حي الجلوم.\n⚠️ تحذير: خطر ألغام في حي الوعر.\n💡 اقتراح: إعادة توزيع 20% من ميزانية الطرق للصحة.',
  },
];

function findResponse(msg: string): string {
  const lower = msg.toLowerCase();
  for (const entry of knowledgeBase) {
    if (entry.keywords.some(k => lower.includes(k.toLowerCase()))) {
      return entry.response;
    }
  }
  return 'عذراً، لم أفهم. جرب: "كم عدد المشاريع؟" أو "ما أعلى أولوية؟"';
}

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

export default function AIAssistantWidget() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: 'assistant', content: 'مرحباً! أنا مساعد إعمار. اسألني عن المشاريع، التكاليف، أو الأولويات. 👋' },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg: Message = { id: Date.now(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setTimeout(() => {
      const aiMsg: Message = { id: Date.now() + 1, role: 'assistant', content: findResponse(input) };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-[#E5D9CC] flex flex-col h-full min-h-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[#E5D9CC] bg-[#FAF6F0] rounded-t-xl">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#D97706] rounded-lg">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#3E2A20]">مساعد إعمار الذكي</h3>
            <p className="text-[10px] text-[#6B5B4A]">اسألني عن أي شيء</p>
          </div>
        </div>
        <Link to="/assistant" className="p-1.5 hover:bg-white rounded-lg transition" title="فتح كامل الشاشة">
          <Maximize2 className="h-4 w-4 text-[#6B5B4A]" />
        </Link>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#FAF6F0]">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`flex-shrink-0 h-6 w-6 rounded-full flex items-center justify-center ${
              msg.role === 'assistant' ? 'bg-[#7A8B5A]' : 'bg-[#D97706]'
            }`}>
              {msg.role === 'assistant' ? <Bot className="h-3.5 w-3.5 text-white" /> : <span className="text-white text-[10px] font-bold">أ</span>}
            </div>
            <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
              msg.role === 'assistant' ? 'bg-white border border-[#E5D9CC] text-[#3E2A20]' : 'bg-[#D97706] text-white'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-2">
            <div className="h-6 w-6 rounded-full bg-[#7A8B5A] flex items-center justify-center">
              <Bot className="h-3.5 w-3.5 text-white" />
            </div>
            <div className="bg-white border border-[#E5D9CC] rounded-xl px-3 py-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-[#E5D9CC]">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="اسألني..."
            className="flex-1 px-3 py-2 bg-white border border-[#E5D9CC] rounded-lg text-xs text-[#3E2A20] placeholder:text-[#A89080] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
            disabled={isTyping}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="px-3 py-2 bg-[#D97706] text-white rounded-lg hover:bg-[#B45309] transition disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}