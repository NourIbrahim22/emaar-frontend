import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, FileText, ScanSearch, FolderKanban, MapPin, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- البيانات الوهمية (سيتم حذفها لاحقاً عند ربط الـ Backend) ---
interface SearchItem {
  id: string;
  type: 'report' | 'assessment' | 'project' | 'field_task';
  title: string;
  description: string;
  url: string;
}

const mockSearchData: SearchItem[] = [
  { id: '1', type: 'report', title: 'تقرير مبنى بحلب - حي الجلوم', description: 'تقرير تقييم الأضرار - 2026-01-15', url: '/reports/1' },
  { id: '2', type: 'report', title: 'تقرير تكاليف مشروع طريق القدم', description: 'جدول BOQ - 2026-01-10', url: '/reports/2' },
  { id: '3', type: 'report', title: 'تقرير أولويات حلب', description: 'ترتيب المناطق حسب الأولوية', url: '/reports/3' },
  { id: '4', type: 'assessment', title: 'تقييم التحقق الميداني لمشفى بدمشق', description: 'المشفى الوطني - القدم', url: '/damage-analysis/4' },
  { id: '5', type: 'assessment', title: 'تقييم مبنى سكني - حي الوعر', description: 'حمص - 2026-01-12', url: '/damage-analysis/5' },
  { id: '6', type: 'project', title: 'مشروع طريق القدم', description: 'قيد التنفيذ - ميزانية 2.1 مليون $', url: '/projects/6' },
  { id: '7', type: 'project', title: 'مشروع إعادة بناء مدرسة الجلوم', description: 'تخطيط - ميزانية 1.2 مليون $', url: '/projects/7' },
  { id: '8', type: 'field_task', title: 'مهمة ميدانية - حي الجلوم', description: 'تحقق من تقييم منخفض الثقة', url: '/field-tasks/8' },
  { id: '9', type: 'field_task', title: 'مهمة ميدانية - مشفى دوما', description: 'تأكيد تقييم الضرر', url: '/field-tasks/9' },
];
// --- نهاية البيانات الوهمية ---

const typeIcons = {
  report: FileText,
  assessment: ScanSearch,
  project: FolderKanban,
  field_task: MapPin,
};

const typeLabels = {
  report: 'تقرير',
  assessment: 'تقييم',
  project: 'مشروع',
  field_task: 'مهمة ميدانية',
};

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const lowerQuery = query.toLowerCase();
    return mockSearchData.filter(item =>
      item.title.toLowerCase().includes(lowerQuery) ||
      item.description.toLowerCase().includes(lowerQuery) ||
      typeLabels[item.type].includes(lowerQuery)
    ).slice(0, 6);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: SearchItem) => {
    navigate(item.url);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#A89080]" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="ابحث عن تقرير، تقييم، مشروع، أو مهمة ميدانية..."
          className="w-full border border-[#E5D9CC] pr-10 pl-10 py-2.5 bg-[#FAF6F0] rounded-lg text-sm text-[#3E2A20] placeholder:text-[#A89080] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setIsOpen(false); }}
            className="absolute left-3 top-1/2 -translate-y-1/2"
          >
            <X className="h-4 w-4 text-slate-400" />
          </button>
        )}
      </div>

      {isOpen && query.trim() && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-md border border-[#E5D9CC] overflow-hidden z-50">
          {results.length > 0 ? (
            <ul className="max-h-96 overflow-y-auto">
              {results.map((item) => {
                const Icon = typeIcons[item.type];
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleSelect(item)}
                      className="w-full text-right px-4 py-3 hover:bg-[#FAF6F0] flex items-start gap-3 transition border-b border-[#E5D9CC] last:border-0"
                    >
                      <Icon className="h-5 w-5 text-[#D97706] flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#3E2A20] truncate">{item.title}</span>
                          <span className="text-[10px] bg-[#FAF6F0] text-[#6B5B4A] px-1.5 py-0.5 rounded">
                            {typeLabels[item.type]}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B5B4A] mt-0.5 truncate">{item.description}</p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-4 text-center text-sm text-slate-500">
              لا توجد نتائج مطابقة لـ "{query}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}