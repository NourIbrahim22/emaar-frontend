import { Bell, CalendarDays, ChevronDown } from 'lucide-react';
import GlobalSearch from '../search/GlobalSearch';

const today = new Intl.DateTimeFormat('ar-SY', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date());

export default function Topbar() {
  return (
    <header className="topbar flex items-center justify-between border-b">
      <div className="topbar-search flex-1">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-4">
        <div className="topbar-meta hidden sm:flex items-center gap-2 text-xs text-[#6B5B4A]">
          <CalendarDays className="h-4 w-4 text-[#D97706]" />
          <span>{today}</span>
        </div>
        <button aria-label="الإشعارات" className="relative rounded-xl p-2.5 text-[#6B5B4A] transition hover:bg-[#FAF6F0]">
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-white"></span>
        </button>
        <div className="h-8 w-px bg-[#E5D9CC]"></div>
        <div className="flex items-center gap-2 rounded-xl p-1.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D97706] text-sm font-bold text-white">
            أ
          </div>
          <span className="hidden text-xs font-bold text-[#3E2A20] sm:inline">أحمد الخطيب</span>
          <ChevronDown className="h-4 w-4 text-[#6B5B4A]" />
        </div>
      </div>
    </header>
  );
}