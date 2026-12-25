import { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  FileText,
  ScanSearch,
  FolderKanban,
  MapPin,
  X,
  Clock,
  TrendingUp,
  ArrowUpLeft,
  CornerDownLeft,
  Sparkles,
} from 'lucide-react';

/* ============================================================
   Types
   ============================================================ */
type ItemType = 'report' | 'assessment' | 'project' | 'field_task';

interface SearchItem {
  id: string;
  type: ItemType;
  title: string;
  description: string;
  url: string;
  meta?: string;
}

/* ============================================================
   Mock Data (للاستبدال لاحقاً بالـ API)
   ============================================================ */
const mockSearchData: SearchItem[] = [
  { id: '1', type: 'report', title: 'تقرير مبنى بحلب - حي الجلوم', description: 'تقرير تقييم الأضرار - 2026-01-15', url: '/reports/1', meta: 'حلب' },
  { id: '2', type: 'report', title: 'تقرير تكاليف مشروع طريق القدم', description: 'جدول BOQ - 2026-01-10', url: '/reports/2', meta: 'دمشق' },
  { id: '3', type: 'report', title: 'تقرير أولويات حلب', description: 'ترتيب المناطق حسب الأولوية', url: '/reports/3', meta: 'حلب' },
  { id: '4', type: 'assessment', title: 'تقييم التحقق الميداني لمشفى بدمشق', description: 'المشفى الوطني - القدم', url: '/damage-analysis/4', meta: 'دمشق' },
  { id: '5', type: 'assessment', title: 'تقييم مبنى سكني - حي الوعر', description: 'حمص - 2026-01-12', url: '/damage-analysis/5', meta: 'حمص' },
  { id: '6', type: 'project', title: 'مشروع طريق القدم', description: 'قيد التنفيذ - ميزانية 2.1 مليون $', url: '/projects/6', meta: 'دمشق' },
  { id: '7', type: 'project', title: 'مشروع إعادة بناء مدرسة الجلوم', description: 'تخطيط - ميزانية 1.2 مليون $', url: '/projects/7', meta: 'حلب' },
  { id: '8', type: 'field_task', title: 'مهمة ميدانية - حي الجلوم', description: 'تحقق من تقييم منخفض الثقة', url: '/field-tasks/8', meta: 'حلب' },
  { id: '9', type: 'field_task', title: 'مهمة ميدانية - مشفى دوما', description: 'تأكد تقييم الضرر', url: '/field-tasks/9', meta: 'ريف دمشق' },
];

const TYPE_CONFIG: Record<
  ItemType,
  { icon: typeof FileText; label: string; color: string }
> = {
  report: { icon: FileText, label: 'تقرير', color: 'text-[#4A6372] bg-[#4A6372]/10' },
  assessment: { icon: ScanSearch, label: 'تقييم', color: 'text-[#B87333] bg-[#B87333]/10' },
  project: { icon: FolderKanban, label: 'مشروع', color: 'text-[#6B7A4A] bg-[#6B7A4A]/10' },
  field_task: { icon: MapPin, label: 'مهمة ميدانية', color: 'text-[#8B5A8B] bg-[#8B5A8B]/10' },
};

const RECENT_KEY = 'emaar:recent-searches';
const MAX_RECENT = 5;

/* ============================================================
   Props
   ============================================================ */
interface GlobalSearchProps {
  onNavigate?: () => void;
}

/* ============================================================
   Sub: Highlight matched text
   ============================================================ */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#E8B67A]/40 px-0.5 text-[#6B3A1F]">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function GlobalSearch({ onNavigate }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(true); // مفتوح افتراضياً داخل palette
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState<SearchItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    } catch {
      return [];
    }
  });

  const deferredQuery = useDeferredValue(query);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  /* ---------- Filter + group ---------- */
  const results = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    const q = deferredQuery.toLowerCase();
    return mockSearchData.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        TYPE_CONFIG[item.type].label.includes(q) ||
        item.meta?.toLowerCase().includes(q)
    );
  }, [deferredQuery]);

  const grouped = useMemo(() => {
    const map = new Map<ItemType, SearchItem[]>();
    results.forEach((r) => {
      if (!map.has(r.type)) map.set(r.type, []);
      map.get(r.type)!.push(r);
    });
    return map;
  }, [results]);

  const flatResults = useMemo(() => results.slice(0, 12), [results]);

  /* ---------- Auto-focus ---------- */
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, []);

  /* ---------- Reset activeIndex ---------- */
  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery]);

  /* ---------- Keyboard nav ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        onNavigate?.();
        return;
      }
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, flatResults.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && flatResults[activeIndex]) {
        e.preventDefault();
        handleSelect(flatResults[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, activeIndex, flatResults, onNavigate]);

  /* ---------- Scroll active into view ---------- */
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`
    );
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeIndex]);

  /* ---------- Click outside (للاستخدام كـ dropdown) ---------- */
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  /* ---------- Save recent ---------- */
  const saveRecent = (item: SearchItem) => {
    const next = [item, ...recent.filter((r) => r.id !== item.id)].slice(
      0,
      MAX_RECENT
    );
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const handleSelect = (item: SearchItem) => {
    saveRecent(item);
    navigate(item.url);
    setQuery('');
    setIsOpen(false);
    onNavigate?.();
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      /* ignore */
    }
  };

  const showEmpty = isOpen && deferredQuery.trim() && results.length === 0;
  const showRecent = isOpen && !query.trim() && recent.length > 0;
  const showInitial = isOpen && !query.trim() && recent.length === 0;

  return (
    <div ref={wrapperRef} className="relative w-full">
      {/* ============ Input ============ */}
      <div className="relative border-b border-[#E5D5BF]">
        <Search className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#96754F]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="ابحث عن تقرير، تقييم، مشروع، أو مهمة ميدانية..."
          className="w-full border-0 bg-transparent py-4 pr-12 pl-24 text-sm text-[#2D1B0E] placeholder:text-[#96754F] focus:outline-none"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="search-listbox"
          aria-autocomplete="list"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute left-16 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-[#96754F] transition hover:bg-[#E5D5BF]/50"
            aria-label="مسح البحث"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <kbd className="absolute left-4 top-1/2 -translate-y-1/2 rounded border border-[#E5D5BF] bg-[#F5E6D3] px-1.5 py-0.5 text-[10px] font-mono text-[#96754F]">
          ESC
        </kbd>
      </div>

      {/* ============ Results ============ */}
      <div
        id="search-listbox"
        ref={listRef}
        role="listbox"
        className="max-h-[60vh] overflow-y-auto"
      >
        {/* ----- Recent searches ----- */}
        {showRecent && (
          <div className="p-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#96754F]">
                <Clock className="h-3 w-3" />
                بحث حديث
              </div>
              <button
                onClick={clearRecent}
                className="text-[10px] font-medium text-[#96754F] transition hover:text-red-500"
              >
                مسح
              </button>
            </div>
            {recent.map((item, idx) => {
              const cfg = TYPE_CONFIG[item.type];
              const Icon = cfg.icon;
              return (
                <button
                  key={`recent-${item.id}`}
                  data-index={idx}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-right transition ${
                    activeIndex === idx
                      ? 'bg-[#E5D5BF]/60'
                      : 'hover:bg-[#E5D5BF]/30'
                  }`}
                  role="option"
                  aria-selected={activeIndex === idx}
                >
                  <div
                    className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${cfg.color}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#2D1B0E]">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-[#96754F]">
                      {item.description}
                    </p>
                  </div>
                  <ArrowUpLeft className="mt-1 h-3.5 w-3.5 shrink-0 text-[#96754F]" />
                </button>
              );
            })}
          </div>
        )}

        {/* ----- Initial state (no query, no recent) ----- */}
        {showInitial && (
          <div className="p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#E8B67A]/20 text-[#B87333]">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-[#2D1B0E]">
              ابحث في منصة إعمار
            </p>
            <p className="mt-1 text-xs text-[#96754F]">
              اكتب اسم تقرير، تقييم، مشروع، أو مهمة ميدانية
            </p>
          </div>
        )}

        {/* ----- Grouped results ----- */}
        {isOpen && query.trim() && results.length > 0 && (
          <div className="p-2">
            {[...grouped.entries()].map(([type, items]) => {
              const cfg = TYPE_CONFIG[type];
              const Icon = cfg.icon;
              return (
                <div key={type} className="mb-1">
                  <div className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#96754F]">
                    <Icon className="h-3 w-3" />
                    {cfg.label}
                    <span className="ml-auto font-mono text-[9px] opacity-60">
                      {items.length}
                    </span>
                  </div>
                  {items.map((item) => {
                    const globalIdx = flatResults.findIndex(
                      (r) => r.id === item.id
                    );
                    const isActive = activeIndex === globalIdx;
                    return (
                      <button
                        key={item.id}
                        data-index={globalIdx}
                        onClick={() => handleSelect(item)}
                        onMouseEnter={() => setActiveIndex(globalIdx)}
                        className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-right transition ${
                          isActive
                            ? 'bg-gradient-to-l from-[#E8B67A]/40 to-[#E8B67A]/10 ring-1 ring-[#E8B67A]/50'
                            : 'hover:bg-[#E5D5BF]/30'
                        }`}
                        role="option"
                        aria-selected={isActive}
                      >
                        <div
                          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${cfg.color}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#2D1B0E]">
                            <Highlight text={item.title} query={deferredQuery} />
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[#6B4A2E]">
                            <Highlight
                              text={item.description}
                              query={deferredQuery}
                            />
                          </p>
                        </div>
                        {item.meta && (
                          <span className="mt-0.5 shrink-0 rounded bg-[#F5E6D3] px-1.5 py-0.5 text-[10px] font-medium text-[#96754F]">
                            {item.meta}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* ----- Empty ----- */}
        {showEmpty && (
          <div className="p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#E5D5BF]/50 text-[#96754F]">
              <Search className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-[#2D1B0E]">
              لا نتائج لـ "{deferredQuery}"
            </p>
            <p className="mt-1 text-xs text-[#96754F]">
              جرّب كلمات مختلفة أو تحقق من الإملاء
            </p>
          </div>
        )}
      </div>

      {/* ============ Footer shortcuts ============ */}
      <div className="flex items-center justify-between border-t border-[#E5D5BF] bg-[#F5E6D3]/50 px-4 py-2 text-[10px] text-[#96754F]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-[#E5D5BF] bg-white px-1 py-0.5 font-mono">
              ↑
            </kbd>
            <kbd className="rounded border border-[#E5D5BF] bg-white px-1 py-0.5 font-mono">
              ↓
            </kbd>
            للتنقل
          </span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" />
            للفتح
          </span>
        </div>
        <span className="flex items-center gap-1 font-bold">
          <TrendingUp className="h-3 w-3" />
          {results.length} نتيجة
        </span>
      </div>
    </div>
  );
}