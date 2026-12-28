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
  const connected = userRole === 'engineer';
  const bounds = useMapBounds(connected ? user?.id : undefined);

  return (
    <MainLayout userRole={userRole}>
      <div className="map-page space-y-6">
        <div className="page-banner">
          <div className="hero-copy">
            <h1>الخريطة التفاعلية</h1>
            <p>{connected ? 'استعرض الأضرار حسب المحافظة والمنطقة والناحية' : 'استعرض حدود المناطق دون بيانات مباشرة.'}</p>
          </div>
        </div>

        <MapView
          showThematicColors={false}
          boundariesOnly={!connected}
          bounds={connected ? bounds : undefined}
          loadBoundaries={connected ? getAdminBoundaries : undefined}
        />
      </div>
    </MainLayout>
  );
}
