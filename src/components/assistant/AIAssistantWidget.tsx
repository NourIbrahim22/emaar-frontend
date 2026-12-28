import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Bot,
  Sparkles,
  Maximize2,
  Minimize2,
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
import { askSmartAssistant, type AssistantReply, type AssistantTurn } from '../../lib/api';
import AssistantPlot from './AssistantPlot';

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
interface Message extends Omit<AssistantReply, 'reply'> {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  partialText?: string;
  failed?: boolean;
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
        const isBullet = /^(?:[•\-✅💡]|⚠️?)/u.test(line);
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
export default function AIAssistantWidget({ userId, engineer }: { userId?: string; engineer: boolean }) {
  const storageKey = userId ? STORAGE_KEY + ':' + userId : null;
  const [messages, setMessages] = useState<Message[]>(() => {
    if (!storageKey || typeof window === 'undefined') {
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
      const saved = localStorage.getItem(storageKey);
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

  const followLatest = useRef(true);
  const widgetRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ---------- Persist ---------- */
  useEffect(() => {
    try {
      if (storageKey && !messages.some(m => m.partialText)) {
        localStorage.setItem(storageKey, JSON.stringify(messages, (key, value) =>
          key === 'partialText' ? undefined : value));
      }
    } catch {
      /* ignore */
    }
  }, [messages, storageKey]);

  // Keep the dashboard stationary, even as the reply grows or a chart appears.
  const scrollToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    followLatest.current = true;
    el.scrollTop = el.scrollHeight;
    setShowScrollBtn(false);
  }, []);

  useLayoutEffect(() => {
    if (followLatest.current) scrollToLatest();
  }, [messages, isTyping, expanded, scrollToLatest]);

  useEffect(() => {
    const onFullscreen = () => setExpanded(document.fullscreenElement === widgetRef.current);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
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
      requestRef.current?.abort();
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
    };
  }, []);

  /* ---------- Send with typing effect ---------- */
  const handleSend = useCallback(
    async (text?: string, previous = messages) => {
      const content = (text ?? input).trim();
      if (!content || isTyping || requestRef.current || typingIntervalRef.current) return;

      const userMsg: Message = {
        id: Date.now(),
        role: 'user',
        content,
      };
      followLatest.current = true;
      setMessages([...previous, userMsg]);
      setInput('');
      setIsTyping(true);

      const controller = new AbortController();
      requestRef.current = controller;
      try {
        // Only completed pairs belong in Gemini history.
        const history: AssistantTurn[] = [];
        previous.forEach((reply, index) => {
          const question = previous[index - 1];
          if (question?.role === 'user' && reply.role === 'assistant' && !reply.source && !reply.charts && !reply.failed && !reply.partialText) {
            history.push({ role: 'user', content: question.content }, { role: 'model', content: reply.content });
          }
        });
        const context = [...previous].reverse().find(m => m.role === 'assistant' && !m.failed)?.context;
        const result = engineer
          ? await askSmartAssistant(content, history.slice(-20), controller.signal, context)
          : { reply: findResponse(content) };
        const { reply: fullResponse, ...metadata } = result;
        if (controller.signal.aborted) return;
        const aiId = Date.now() + 1;
        const aiMsg: Message = {
          ...metadata,
          id: aiId,
          role: 'assistant',
          content: fullResponse,
          partialText: '',
        };
        setMessages((prev) => [...prev, aiMsg]);

        /* Typing effect */
        let idx = 0;
        const step = Math.max(1, Math.ceil(fullResponse.length / 60));
        typingIntervalRef.current = setInterval(() => {
          idx = Math.min(idx + step, fullResponse.length);
          const partial = fullResponse.slice(0, idx);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiId
                ? { ...m, partialText: idx < fullResponse.length ? partial : undefined }
                : m
            )
          );
          if (idx >= fullResponse.length && typingIntervalRef.current) {
            clearInterval(typingIntervalRef.current);
            typingIntervalRef.current = null;
          }
        }, 18);
      } catch {
        if (!controller.signal.aborted) {
          setMessages(prev => [...prev, {
            id: Date.now() + 1,
            role: 'assistant',
            failed: true,
            content: 'المساعد الذكي غير متاح حالياً. حاول مرة أخرى.',
          }]);
        }
      } finally {
        if (requestRef.current === controller) {
          requestRef.current = null;
          setIsTyping(false);
        }
      }
    },
    [input, isTyping, messages, engineer]
  );

  const handleRegenerate = () => {
    const index = messages.length - 2;
    if (messages[index]?.role === 'user') {
      void handleSend(messages[index].content, messages.slice(0, index));
    }
  };

  const handleClear = useCallback(() => {
    followLatest.current = true;
    requestRef.current?.abort();
    requestRef.current = null;
    if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
    typingIntervalRef.current = null;
    setIsTyping(false);
    setMessages([
      {
        id: Date.now(),
        role: 'assistant',
        content:
          'مرحباً مجدداً! بدأنا محادثة جديدة. كيف يمكنني مساعدتك؟ ✨',
      },
    ]);
  }, []);

  const busy = isTyping || messages[messages.length - 1]?.partialText !== undefined;

  /* ---------- Keyboard ---------- */
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div ref={widgetRef} className="flex h-[clamp(440px,65svh,620px)] [overflow-anchor:none] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      {/* ================= HEADER ================= */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#E5D5BF] bg-gradient-to-l from-[#FAF3E8] to-[#F5E6D3] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] shadow-md">
            <Sparkles className="h-4 w-4 text-white" />
            <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#6B7A4A]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#2D1B0E]">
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
          {document.fullscreenEnabled && <button
            type="button"
            onClick={() => expanded ? document.exitFullscreen() : widgetRef.current?.requestFullscreen()}
            className="grid h-7 w-7 place-items-center rounded-md text-[#96754F] transition hover:bg-white hover:text-[#6B3A1F]"
            title={expanded ? 'تصغير المحادثة' : 'فتح كامل الشاشة'}
            aria-label={expanded ? 'تصغير المحادثة' : 'فتح كامل الشاشة'}
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>}
        </div>
      </div>

      {/* ================= MESSAGES ================= */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#FAF3E8]">
        <div
          ref={scrollRef}
          aria-label="رسائل المحادثة"
          role="log"
          onScroll={({ currentTarget: el }) => {
            const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight <= 32;
            followLatest.current = atEnd;
            setShowScrollBtn(!atEnd);
          }}
          className="h-full space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain p-3 [overflow-anchor:none] [overflow-wrap:anywhere] [scrollbar-gutter:stable] sm:p-5"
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
                  className={`relative max-w-[85%] ${msg.charts?.length ? 'w-full min-w-0' : ''} ${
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
                      msg.failed ? <p role="alert" className="text-[12px] text-[#6B3A1F]">{msg.content}</p> : <Markdownish text={msg.partialText ?? msg.content} />
                    ) : (
                      <p className="whitespace-pre-wrap text-[12px] leading-6">
                        {msg.content}
                      </p>
                    )}

                    {/* Streaming caret */}
                    {msg.partialText === undefined && msg.charts?.map((chart, index) => (
                      <AssistantPlot key={index} chart={chart} onChange={type => {
                        setMessages(prev => prev.map(item => item.id !== msg.id ? item : {
                          ...item, charts: item.charts?.map((plot, i) => i === index ? { ...plot, type } : plot),
                        }));
                      }} />
                    ))}
                    {msg.partialText && (
                      <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-[#B87333]" />
                    )}
                  </div>

                  {/* Actions (copy) */}
                  {msg.role === 'assistant' && msg.partialText === undefined && (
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
            messages[messages.length - 1].partialText === undefined && (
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
        </div>

        {/* Scroll-to-bottom FAB */}
        <AnimatePresence>
          {showScrollBtn && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToLatest}
              className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-[#E5D5BF] bg-white p-2 shadow-md"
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
                disabled={busy}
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
      <div className="shrink-0 border-t border-[#E5D5BF] bg-white p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            maxLength={engineer ? 4000 : undefined}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="اسألني... (Enter للإرسال، Shift+Enter لسطر جديد)"
            rows={1}
            disabled={busy}
            className="min-h-[68px]! max-h-[120px] min-w-0 flex-1 resize-none rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] px-3 py-2 text-xs leading-5 text-[#2D1B0E] placeholder:text-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/30 disabled:opacity-60 sm:min-h-10!"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || busy}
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
