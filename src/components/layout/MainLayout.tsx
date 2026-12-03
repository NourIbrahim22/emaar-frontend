import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import type { UserRole } from '../../types/user.types';

interface MainLayoutProps {
  children: ReactNode;
  userRole: UserRole;
}

export default function MainLayout({ children, userRole }: MainLayoutProps) {
  return (
    <div className="emaar-shell flex min-h-screen" dir="rtl">
      <Sidebar userRole={userRole} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="emaar-content flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}