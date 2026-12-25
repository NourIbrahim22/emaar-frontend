import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Bot,
  Sparkles,
  Maximize2,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Loader2,
  User,
  MessageSquare,
  ArrowDown,
  Lightbulb,
} from 'lucide-react';
import { Link } from 'react-router-dom';

/* ============================================================
   Knowledge Base
   ============================================================ */
interface KBEntry {
  keywords: string[];
  response: string;
  category: 'projects' | 'costs' | 'damage' | 'priority' | 'roi' | 'advice';
}

const knowledgeBase: KBEntry[] = [
  {
    keywords: ['مشاريع', 'مشروع', 'نشطة'],
    category: 'projects',
    response:
      'لديك حالياً **86 مشروعاً نشطاً**. أعلى 3 مشاريع:\n\n1. **إعادة بناء 200 وحدة سكنية** — حمص\n2. **تأهيل مستشفى دوما** — ريف دمشق\n3. **فتح طريق حلب – دمشق** — الطريق الدولي',
  },
  {
    keywords: ['تكلفة', 'تكاليف', 'ميزانية'],
    category: 'costs',
    response:
      'التكلفة الإجمالية للمشاريع النشطة: **21.6 مليون دولار**.\n\nأعلى التكاليف:\n- إعادة بناء 200 وحدة سكنية: `12.5M $`\n- تأهيل مستشفى دوما: `4.8M $`\n- فتح طريق حلب – دمشق: `2.1M $`',
  },
  {
    keywords: ['أضرار', 'مدمرة', 'مباني'],
    category: 'damage',
    response:
      'إجمالي الأضرار المقيّمة: **108 مليار دولار**.\n\nأعلى المناطق:\n- حلب: **45%**\n- دمشق: **34%**\n- حمص: **28%**',
  },
  {
    keywords: ['أولويات', 'أولوية', 'ترتيب'],
    category: 'priority',
    response:
      'أعلى 3 مناطق بالأولوية:\n\n1. **حي الجلوم – حلب** — 94%\n2. حي القدم – دمشق — 89%\n3. حي الوعر – حمص — 85%',
  },
  {
    keywords: ['roi', 'عائد'],
    category: 'roi',
    response:
      'ROI للمشاريع:\n\n- **طريق حلب – دمشق**: درجة A (57.1)\n- **مستشفى دوما**: درجة A (5.8)\n- **مدرسة الجلوم**: درجة C (1.25)',
  },
  {
    keywords: ['توصية', 'توصيات', 'نصيحة'],
    category: 'advice',
    response:
      'التوصيات:\n\n✅ **نوصي** بالبدء بمشروع المياه في حي الجلوم.\n⚠️ **تحذير**: خطر ألغام في حي الوعر.\n💡 **اقتراح**: إعادة توزيع 20% من ميزانية الطرق للصحة.',
  },
];

const QUICK_PROMPTS = [
  { label: 'كم عدد المشاريع النشطة؟', icon: MessageSquare },
  { label: 'ما أعلى أولوية؟', icon: Lightbulb },
  { label: 'ما إجمالي التكاليف؟', icon: Sparkles },
  { label: 'ما توصياتك؟', icon: Lightbulb },
];

const STORAGE_KEY = 'emaar:assistant-history';

/* ============================================================
   Types
   ============================================================ */
interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
}

/* ============================================================
   Response finder
   ============================================================ */
function findResponse(msg: string): string {
  const lower = msg.toLowerCase();
  const match = knowledgeBase.find((entry) =>
    entry.keywords.some((k) => lower.includes(k.toLowerCase()))
  );
  if (match) return match.response;
  return 'عذراً، لم أفهم سؤالك تماماً. جرّب:\n\n- "كم عدد المشاريع؟"\n- "ما أعلى أولوية؟"\n- "ما توصياتك؟"';
}

/* ============================================================
   Lightweight markdown renderer
   يدعم: **bold**, `code`, _italic_, line breaks, lists
   ============================================================ */
function Markdownish({ text }: { text: string }) {
  const blocks = useMemo(() => text.split('\n'), [text]);

  const renderInline = (line: string) => {
    const parts: Array<{ type: 'text' | 'bold' | 'code'; value: string }> = [];
    const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let m: RegExpExecArray | null;

    while ((m = regex.exec(line)) !== null) {
      if (m.index > lastIndex) {
        parts.push({ type: 'text', value: line.slice(lastIndex, m.index) });
      }
      const token = m[0];
      if (token.startsWith('**')) {
        parts.push({ type: 'bold', value: token.slice(2, -2) });
      } else {
        parts.push({ type: 'code', value: token.slice(1, -1) });
      }
      lastIndex = m.index + token.length;
    }
    if (lastIndex < line.length) {
      parts.push({ type: 'text', value: line.slice(lastIndex) });
    }

    return parts.map((p, i) => {
      if (p.type === 'bold')
        return (
          <strong key={i} className="font-bold text-[#2D1B0E]">
            {p.value}
          </strong>
        );
      if (p.type === 'code')
        return (
          <code
            key={i}
            className="rounded bg-[#E8B67A]/30 px-1 py-0.5 font-mono text-[11px] text-[#6B3A1F]"
          >
            {p.value}
          </code>
        );
      return <span key={i}>{p.value}</span>;
    });
  };

  return (
    <div className="space-y-1.5">
      {blocks.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const isNumbered = /^\d+\./.test(line);
        const isBullet = /^[•\-✅⚠️💡]/.test(line);
        if (isNumbered || isBullet) {
          return (
            <div
              key={i}
              className="flex gap-1.5 pr-1 text-[12px] leading-6 text-[#2D1B0E]"
            >
              <span className="mt-0.5 shrink-0 text-[#B87333]">
                {isNumbered ? '◆' : ''}
              </span>
              <span className="flex-1">{renderInline(line)}</span>
            </div>
          );
        }
        return (
          <p key={i} className="text-[12px] leading-6 text-[#2D1B0E]">
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
}

/* ============================================================
   Copy button
   ============================================================ */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return (
    <button
      onClick={onCopy}
      className="grid h-6 w-6 place-items-center rounded-md text-[#96754F] opacity-0 transition group-hover:opacity-100 hover:bg-[#E5D5BF]/50 hover:text-[#6B3A1F]"
      aria-label="نسخ"
    >
      {copied ? (
        <Check className="h-3 w-3 text-[#6B7A4A]" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function AIAssistantWidget() {
  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window === 'undefined') {
      return [
        {
          id: 1,
          role: 'assistant',
          content:
            'مرحباً! أنا **مساعد إعمار**. اسألني عن المشاريع، التكاليف، أو الأولويات. 👋',
        },
      ];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return [
      {
        id: 1,
        role: 'assistant',
        content:
          'مرحباً! أنا **مساعد إعمار**. اسألني عن المشاريع، التكاليف، أو الأولويات. 👋',
      },
    ];
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ---------- Persist ---------- */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      /* ignore */
    }
  }, [messages]);

  /* ---------- Auto scroll ---------- */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  /* ---------- Scroll button visibility ---------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowScrollBtn(distance > 80);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  /* ---------- Auto-resize textarea ---------- */
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  }, [input]);

  /* ---------- Cleanup ---------- */
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
    };
  }, []);

  /* ---------- Send with streaming ---------- */
  const handleSend = useCallback(
    (text?: string) => {
      const content = (text ?? input).trim();
      if (!content || isTyping) return;

      const userMsg: Message = {
        id: Date.now(),
        role: 'user',
        content,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      const fullResponse = findResponse(content);

      timeoutRef.current = setTimeout(() => {
        const aiId = Date.now() + 1;
        const aiMsg: Message = {
          id: aiId,
          role: 'assistant',
          content: '',
          streaming: true,
        };
        setMessages((prev) => [...prev, aiMsg]);
        setIsTyping(false);

        /* Typing effect */
        let idx = 0;
        const step = Math.max(1, Math.ceil(fullResponse.length / 60));
        typingIntervalRef.current = setInterval(() => {
          idx = Math.min(idx + step, fullResponse.length);
          const partial = fullResponse.slice(0, idx);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiId
                ? { ...m, content: partial, streaming: idx < fullResponse.length }
                : m
            )
          );
          if (idx >= fullResponse.length && typingIntervalRef.current) {
            clearInterval(typingIntervalRef.current);
            typingIntervalRef.current = null;
          }
        }, 18);
      }, 700);
    },
    [input, isTyping]
  );

  /* ---------- Regenerate last ---------- */
  const handleRegenerate = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser || isTyping) return;
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === lastUser.id);
      return idx >= 0 ? prev.slice(0, idx) : prev;
    });
    setTimeout(() => handleSend(lastUser.content), 100);
  }, [messages, isTyping, handleSend]);

  /* ---------- Clear ---------- */
  const handleClear = useCallback(() => {
    setMessages([
      {
        id: Date.now(),
        role: 'assistant',
        content:
          'مرحباً مجدداً! بدأنا محادثة جديدة. كيف يمكنني مساعدتك؟ ✨',
      },
    ]);
  }, []);

  /* ---------- Keyboard ---------- */
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      {/* ================= HEADER ================= */}
      <div className="flex items-center justify-between border-b border-[#E5D5BF] bg-gradient-to-l from-[#FAF3E8] to-[#F5E6D3] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] shadow-md">
            <Sparkles className="h-4 w-4 text-white" />
            <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#6B7A4A]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#2D1B0E]">
              مساعد إعمار الذكي
            </h3>
            <p className="flex items-center gap-1 text-[10px] text-[#6B4A2E]">
              <span className="h-1 w-1 rounded-full bg-[#6B7A4A]" />
              متصل · اسألني عن أي شيء
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleClear}
            className="grid h-7 w-7 place-items-center rounded-md text-[#96754F] transition hover:bg-white hover:text-[#6B3A1F]"
            title="محادثة جديدة"
            aria-label="محادثة جديدة"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <Link
            to="/assistant"
            className="grid h-7 w-7 place-items-center rounded-md text-[#96754F] transition hover:bg-white hover:text-[#6B3A1F]"
            title="فتح كامل الشاشة"
            aria-label="فتح كامل الشاشة"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* ================= MESSAGES ================= */}
      <div
        ref={scrollRef}
        className="relative flex-1 space-y-3 overflow-y-auto bg-[#FAF3E8] p-3"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`group flex gap-2 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              {/* Avatar */}
              <div
                className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full shadow-sm ${
                  msg.role === 'assistant'
                    ? 'bg-gradient-to-br from-[#6B7A4A] to-[#4D5938]'
                    : 'bg-gradient-to-br from-[#D2691E] to-[#8B4513]'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <Bot className="h-3.5 w-3.5 text-white" />
                ) : (
                  <User className="h-3.5 w-3.5 text-white" />
                )}
              </div>

              {/* Bubble */}
              <div
                className={`relative max-w-[85%] ${
                  msg.role === 'user' ? 'items-end' : ''
                }`}
              >
                <div
                  className={`rounded-2xl px-3 py-2 shadow-sm ${
                    msg.role === 'assistant'
                      ? 'rounded-tr-sm border border-[#E5D5BF] bg-white'
                      : 'rounded-tr-sm bg-gradient-to-br from-[#D2691E] to-[#B87333] text-white'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <Markdownish text={msg.content} />
                  ) : (
                    <p className="whitespace-pre-wrap text-[12px] leading-6">
                      {msg.content}
                    </p>
                  )}

                  {/* Streaming caret */}
                  {msg.streaming && (
                    <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-[#B87333]" />
                  )}
                </div>

                {/* Actions (copy) */}
                {msg.role === 'assistant' && !msg.streaming && (
                  <div className="mt-1 flex items-center gap-1">
                    <CopyButton text={msg.content} />
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing dots */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex gap-2"
            >
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#6B7A4A] to-[#4D5938] shadow-sm">
                <Bot className="h-3.5 w-3.5 text-white" />
              </div>
              <div className="flex items-center gap-1 rounded-2xl rounded-tr-sm border border-[#E5D5BF] bg-white px-3 py-2.5 shadow-sm">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-[#B87333]"
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 0.7,
                      repeat: Infinity,
                      delay: i * 0.15,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Regenerate */}
        {!isTyping &&
          messages.length > 1 &&
          messages[messages.length - 1].role === 'assistant' &&
          !messages[messages.length - 1].streaming && (
            <div className="flex justify-center pt-1">
              <button
                onClick={handleRegenerate}
                className="flex items-center gap-1.5 rounded-full border border-[#E5D5BF] bg-white px-2.5 py-1 text-[10px] font-medium text-[#6B4A2E] shadow-sm transition hover:border-[#B87333] hover:text-[#B87333]"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                إعادة المحاولة
              </button>
            </div>
          )}

        <div ref={messagesEndRef} />

        {/* Scroll-to-bottom FAB */}
        <AnimatePresence>
          {showScrollBtn && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() =>
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="sticky bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#E5D5BF] bg-white p-1.5 shadow-md"
              aria-label="العودة للأسفل"
            >
              <ArrowDown className="h-3 w-3 text-[#6B3A1F]" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* ================= QUICK PROMPTS ================= */}
      {messages.length <= 1 && (
        <div className="border-t border-[#E5D5BF] bg-white px-3 py-2">
          <p className="mb-1.5 text-[10px] font-bold text-[#96754F]">
            جرّب:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p.label}
                onClick={() => handleSend(p.label)}
                disabled={isTyping}
                className="flex items-center gap-1 rounded-full border border-[#E5D5BF] bg-[#FAF3E8] px-2.5 py-1 text-[10px] font-medium text-[#6B4A2E] transition hover:border-[#B87333] hover:bg-[#E8B67A]/20 hover:text-[#6B3A1F] disabled:opacity-50"
              >
                <p.icon className="h-2.5 w-2.5" />
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================= INPUT ================= */}
      <div className="border-t border-[#E5D5BF] bg-white p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="اسألني... (Enter للإرسال، Shift+Enter لسطر جديد)"
            rows={1}
            disabled={isTyping}
            className="max-h-[120px] flex-1 resize-none rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] px-3 py-2 text-xs leading-5 text-[#2D1B0E] placeholder:text-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/30 disabled:opacity-60"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isTyping}
            className="group relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-[#D2691E] to-[#8B4513] text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="إرسال"
          >
            {isTyping ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4 transition group-hover:-translate-x-0.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}