import { useAuth } from '../../contexts/AuthContext';
import { useMapBounds } from '../../lib/mapUpdates';
import { getAdminBoundaries } from '../../lib/api';
import MainLayout from '../../components/layout/MainLayout';
import MapView from '../../components/map/MapView';
import type { UserRole } from '../../types/user.types';

interface MapPageProps {
  userRole: UserRole;
}

export default function MapPage({ userRole }: MapPageProps) {
  const { user } = useAuth();
  const bounds = useMapBounds(user?.id);

  return (
    <MainLayout userRole={userRole}>
      <div className="map-page space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#3E2A20]">الخريطة التفاعلية</h1>
          <p className="text-slate-500 mt-1">استعرض الأضرار حسب المحافظة والمنطقة والناحية</p>
        </div>

        <MapView showThematicColors={false} bounds={bounds} loadBoundaries={getAdminBoundaries} />
      </div>
    </MainLayout>
  );
}