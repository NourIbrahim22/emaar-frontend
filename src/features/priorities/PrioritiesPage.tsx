import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';
import ExpertPreview from './ExpertPreview';

export default function PrioritiesPage({ userRole }: { userRole: UserRole }) {
  return (
    <MainLayout userRole={userRole}>
      <ExpertPreview />
    </MainLayout>
  );
}
