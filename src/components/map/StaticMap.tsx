import { lazy, Suspense } from 'react';
import type { StaticMapProps } from './InteractiveMap';

const InteractiveMap = lazy(() => import('./InteractiveMap'));

export default function StaticMap(props: StaticMapProps) {
  const { className = '' } = props;

  return (
    <Suspense
      fallback={
        <div
          className={`relative grid h-[600px] w-full place-items-center overflow-hidden rounded-xl border border-[#E5D9CC] bg-[#FAF6F0] text-sm text-[#6B5B4A] ${className}`}
          role="status"
        >
          <div className="flex items-center gap-3">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E5D9CC] border-t-[#D97706]"></span>
            جارٍ تحميل الخريطة...
          </div>
        </div>
      }
    >
      <InteractiveMap {...props} />
    </Suspense>
  );
}
