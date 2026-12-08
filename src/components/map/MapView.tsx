import { useEffect, useRef } from 'react';
import * as mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import admin3Url from '../../assets/syr_admin3.geojson?url';

function getDamageColor(pcode: string): string {
  // يمكنك لاحقاً ربط الألوان ببيانات حقيقية
  const hash = pcode.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colors = ['#EF4444', '#F59E0B', '#EAB308', '#10B981'];
  return colors[hash % colors.length];
}

interface MapViewProps {
  filterPcode?: string; // يمكن أن يكون adm1_pcode أو adm2_pcode أو adm3_pcode
  filterLevel?: 'adm1' | 'adm2' | 'adm3';
}

export default function MapView({ filterPcode, filterLevel }: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (map.current) return;
    if (!mapContainer.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [38.9968, 34.8021],
      zoom: 7,
      accessToken: 'pk.eyJ1Ijoibm91cmlicmFoaW1tNjEiLCJhIjoiY214OHRiNmdtMDhjdDJ4c2ZkZ2d0ZGM3eSJ9.hKSMQ_K-iYj3AM3nqfQnrg',
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-left');

    map.current.on('load', () => {
      if (!map.current) return;

      map.current.addSource('subdistricts', {
        type: 'geojson',
        data: admin3Url,
      });

      map.current.addLayer({
        id: 'subdistricts-fill',
        type: 'fill',
        source: 'subdistricts',
        paint: {
          'fill-color': [
            'match',
            ['get', 'adm1_pcode'],
            'SY02', '#EF4444', 'SY01', '#F59E0B', 'SY03', '#F59E0B',
            'SY04', '#EAB308', 'SY05', '#10B981', 'SY06', '#EF4444',
            'SY07', '#EAB308', 'SY08', '#10B981', 'SY09', '#EF4444',
            'SY10', '#F59E0B', 'SY11', '#10B981', 'SY12', '#EAB308',
            'SY13', '#10B981', 'SY14', '#F59E0B',
            '#64748B'
          ],
          'fill-opacity': 0.65,
        },
      });

      map.current.addLayer({
        id: 'subdistricts-outline',
        type: 'line',
        source: 'subdistricts',
        paint: {
          'line-color': '#3E2A20',
          'line-width': 1,
        },
      });

      map.current.on('click', 'subdistricts-fill', (e) => {
        if (!e.features || e.features.length === 0) return;
        const props = e.features[0].properties;
        new mapboxgl.Popup({ offset: 10 })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div dir="rtl" style="font-family: Tajawal, sans-serif; padding: 8px;">
              <h3 style="font-weight: bold; margin-bottom: 8px; color: #3E2A20;">${props?.adm3_name1 || props?.adm3_name || 'ناحية'}</h3>
              <p style="font-size: 12px; color: #6B5B4A; margin: 4px 0;">المنطقة: ${props?.adm2_name1 || props?.adm2_name || '—'}</p>
              <p style="font-size: 12px; color: #6B5B4A; margin: 4px 0;">المحافظة: ${props?.adm1_name1 || props?.adm1_name || '—'}</p>
            </div>
          `)
          .addTo(map.current!);
      });

      map.current.on('mouseenter', 'subdistricts-fill', () => {
        if (map.current) map.current.getCanvas().style.cursor = 'pointer';
      });
      map.current.on('mouseleave', 'subdistricts-fill', () => {
        if (map.current) map.current.getCanvas().style.cursor = '';
      });
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // فلترة حسب المستوى
  useEffect(() => {
    if (map.current && map.current.getLayer('subdistricts-fill')) {
      if (filterPcode && filterLevel) {
        const field = filterLevel === 'adm1' ? 'adm1_pcode' : filterLevel === 'adm2' ? 'adm2_pcode' : 'adm3_pcode';
        map.current.setFilter('subdistricts-fill', ['==', ['get', field], filterPcode]);
        map.current.setFilter('subdistricts-outline', ['==', ['get', field], filterPcode]);
      } else {
        map.current.setFilter('subdistricts-fill', null);
        map.current.setFilter('subdistricts-outline', null);
      }
    }
  }, [filterPcode, filterLevel]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mapContainer}
        className="w-full h-full rounded-xl overflow-hidden"
        style={{ minHeight: '500px' }}
      />
      <div className="absolute bottom-3 right-3 flex flex-col gap-1 text-[10px] text-[#6B5B4A] bg-white/70 backdrop-blur-sm p-2 rounded-md shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]"></span>
          <span>مدمر</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]"></span>
          <span>متضرر كبير</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#EAB308]"></span>
          <span>متضرر متوسط</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]"></span>
          <span>سليم</span>
        </div>
      </div>
    </div>
  );
}