import { geoSources } from '../../lib/mapData';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';
import type { FeatureCollection, Point, LineString } from 'geojson';
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { AlertTriangle, LocateFixed, MapPin, Users, X } from 'lucide-react';
import { damageRegions } from './mapData';
import type { DamageLevel, DamageRegion, MapLayers } from './mapData';
import 'maplibre-gl/dist/maplibre-gl.css';

export interface StaticMapProps {
  className?: string;
  governorate?: string;
  district?: string;
  damageLevel?: DamageLevel | '';
  focusRegion?: string | null;
  layers?: MapLayers;
  onRegionSelect?: (region: DamageRegion) => void;
}

interface RegionProperties {
  id: string;
  name: string;
  damageLevel: DamageLevel;
}

const CARTO_LIGHT_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

setWorkerUrl(mapLibreWorkerUrl);

const damageLabels: Record<DamageLevel, string> = {
  destroyed: 'مدمر كلياً',
  major: 'ضرر كبير',
  minor: 'ضرر متوسط',
  safe: 'سليم',
};

const damageColors: Record<DamageLevel, string> = {
  destroyed: '#B85C4A',
  major: '#C97B5A',
  minor: '#D4A05A',
  safe: '#7A8B5A',
};

const filteredRegions = (
  governorate: string,
  district: string,
  damageLevel: DamageLevel | '',
) => damageRegions.filter((region) =>
  (!governorate || region.governorateId === governorate)
  && (!district || region.district === district)
  && (!damageLevel || region.damageLevel === damageLevel),
);

function toRegionCollection(regions: DamageRegion[]): FeatureCollection<Point, RegionProperties> {
  return {
    type: 'FeatureCollection',
    features: regions.map((region) => ({
      type: 'Feature',
      id: region.id,
      properties: {
        id: region.id,
        name: region.name,
        damageLevel: region.damageLevel,
      },
      geometry: {
        type: 'Point',
        coordinates: region.coordinates,
      },
    })),
  };
}

const roads: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'محور الشمال' }, geometry: { type: 'LineString', coordinates: [[36.1, 36.5], [36.55, 36.15], [37.143, 36.2], [37.7, 35.6]] } },
    { type: 'Feature', properties: { name: 'محور الوسط' }, geometry: { type: 'LineString', coordinates: [[35.9, 35.8], [36.3, 35.4], [36.68, 34.72], [36.85, 34.1], [36.31, 33.47], [36.1, 32.62]] } },
    { type: 'Feature', properties: { name: 'محور الساحل' }, geometry: { type: 'LineString', coordinates: [[35.78, 35.53], [35.9, 35.0], [36.1, 34.7], [36.68, 34.72]] } },
  ],
};

const risks: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'منطقة تتطلب تحققاً ميدانياً' }, geometry: { type: 'Point', coordinates: [37.2, 36.26] } },
    { type: 'Feature', properties: { name: 'منطقة تتطلب تحققاً ميدانياً' }, geometry: { type: 'Point', coordinates: [36.28, 33.46] } },
    { type: 'Feature', properties: { name: 'منطقة تتطلب تحققاً ميدانياً' }, geometry: { type: 'Point', coordinates: [36.7, 34.68] } },
  ],
};

const defaultLayers: MapLayers = { damage: true, roads: false, risks: false };

const mapStyles = `
  .emaar-map {
    background: #FAF6F0;
    font-family: 'Tajawal', sans-serif;
  }

  .emaar-map .maplibregl-canvas {
    outline: none;
  }

  .emaar-map .maplibregl-ctrl-group {
    overflow: hidden;
    border: 1px solid #E5D9CC;
    border-radius: 12px;
    background: #FFFFFF;
    box-shadow: 0 1px 3px rgb(62 42 32 / 10%);
  }

  .emaar-map .maplibregl-ctrl-group button + button {
    border-top-color: #E5D9CC;
  }

  .emaar-map .maplibregl-ctrl-attrib {
    color: #6B5B4A;
    background: rgb(255 255 255 / 88%);
  }

  .emaar-map .maplibregl-ctrl-attrib a {
    color: #D97706;
  }

  .map-legend-swatch {
    transition: transform 180ms ease, box-shadow 180ms ease;
  }

  .map-legend-row:hover .map-legend-swatch {
    box-shadow: 0 0 0 5px rgb(255 255 255 / 7%), 0 0 16px currentColor;
    transform: scale(1.2);
  }

  @media (prefers-reduced-motion: reduce) {
    .map-legend-swatch {
      transition: none;
    }
  }
`;

export default function InteractiveMap({
  className = '',
  governorate = '',
  district = '',
  damageLevel = '',
  focusRegion = null,
  layers = defaultLayers,
  onRegionSelect,
}: StaticMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const selectedRef = useRef<string | null>(null);
  const onRegionSelectRef = useRef(onRegionSelect);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<DamageRegion | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  const visibleRegions = useMemo(
    () => filteredRegions(governorate, district, damageLevel),
    [governorate, district, damageLevel],
  );
  const regionsById = useMemo(
    () => new Map(damageRegions.map((region) => [region.id, region])),
    [],
  );

  useEffect(() => {
    onRegionSelectRef.current = onRegionSelect;
  }, [onRegionSelect]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new MapLibreMap({
      container: mapContainerRef.current,
      style: CARTO_LIGHT_STYLE,
      center: [38.1, 35.0],
      zoom: 5.2,
      minZoom: 4.2,
      maxZoom: 15,
      cooperativeGestures: true,
    });

    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-left');

    const addDataLayers = () => {
      if (!map.getSource('damage-regions')) {
        map.addSource('damage-regions', {
          type: 'geojson',
          data: toRegionCollection(damageRegions),
        });
        map.addLayer({
          id: 'damage-region-glow',
          type: 'circle',
          source: 'damage-regions',
          paint: {
            'circle-color': ['match', ['get', 'damageLevel'], 'destroyed', '#B85C4A', 'major', '#C97B5A', 'minor', '#D4A05A', '#7A8B5A'],
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 17, 9, 34],
            'circle-blur': 0.9,
            'circle-opacity': 0.3,
          },
        });
        map.addLayer({
          id: 'damage-region-points',
          type: 'circle',
          source: 'damage-regions',
          paint: {
            'circle-color': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              '#B5654A',
              ['match', ['get', 'damageLevel'], 'destroyed', '#B85C4A', 'major', '#C97B5A', 'minor', '#D4A05A', '#7A8B5A'],
            ],
            'circle-radius': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              ['interpolate', ['linear'], ['zoom'], 4, 11, 9, 22],
              ['interpolate', ['linear'], ['zoom'], 4, 8, 9, 17],
            ],
            'circle-stroke-color': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              '#8D6032',
              'rgba(255, 255, 255, 0.82)',
            ],
            'circle-stroke-width': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              4,
              2,
            ],
          },
        });
      }

      if (!map.getSource('regional-roads')) {
        map.addSource('regional-roads', { type: 'geojson', data: roads });
        map.addLayer({
          id: 'regional-roads-line',
          type: 'line',
          source: 'regional-roads',
          layout: { visibility: defaultLayers.roads ? 'visible' : 'none', 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#E8A98F', 'line-width': 2.2, 'line-opacity': 0.76, 'line-dasharray': [2, 1.5] },
        });
      }

      if (!map.getSource('regional-risks')) {
        map.addSource('regional-risks', { type: 'geojson', data: risks });
        map.addLayer({
          id: 'regional-risks-points',
          type: 'circle',
          source: 'regional-risks',
          layout: { visibility: defaultLayers.risks ? 'visible' : 'none' },
          paint: {
            'circle-color': '#B5654A',
            'circle-radius': 9,
            'circle-opacity': 0.92,
            'circle-stroke-color': '#F5EFE7',
            'circle-stroke-width': 2,
          },
        });
      }

      const m = map;
      for (const [id, load] of geoSources) {
        if (m.getSource(id)) continue;
        m.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        if (id === 'api-assets') {
          m.addLayer({ id, source: id, type: 'fill', paint: {
            'fill-color': ['match', ['get', 'damage_level'], 'destroyed', '#B85C4A',
              'major', '#C97B5A', 'minor', '#D4A05A', '#7A8B5A'],
            'fill-opacity': 0.65,
          } });
        } else {
          m.addLayer({ id, source: id, type: 'circle', paint: {
            'circle-color': '#B5654A', 'circle-radius': 9, 'circle-opacity': 0.92,
            'circle-stroke-color': '#F5EFE7', 'circle-stroke-width': 2,
          } });
        }
        const source = m.getSource(id) as GeoJSONSource;
        load().then(data => {
          if (mapRef.current === m && m.getSource(id) === source) source.setData(data);
        }).catch(console.error);
      }

      map.setLayoutProperty('damage-region-glow', 'visibility', defaultLayers.damage ? 'visible' : 'none');
      map.setLayoutProperty('damage-region-points', 'visibility', defaultLayers.damage ? 'visible' : 'none');

      map.on('mousemove', 'damage-region-points', (event) => {
        const feature = event.features?.[0];
        const id = feature?.properties?.id as string | undefined;
        if (!id) return;

        if (selectedRef.current && selectedRef.current !== id) {
          map.setFeatureState({ source: 'damage-regions', id: selectedRef.current }, { hover: false });
        }
        selectedRef.current = id;
        map.setFeatureState({ source: 'damage-regions', id }, { hover: true });

        const region = regionsById.get(id);
        if (region) {
          setHoveredRegion(region);
          const mapWidth = mapContainerRef.current?.clientWidth ?? 600;
          const mapHeight = mapContainerRef.current?.clientHeight ?? 600;
          setTooltipPosition({
            x: Math.min(Math.max(event.point.x + 16, 8), Math.max(8, mapWidth - 240)),
            y: Math.min(Math.max(event.point.y - 112, 8), Math.max(8, mapHeight - 156)),
          });
        }
        map.getCanvas().style.cursor = 'pointer';
      });

      map.on('mouseleave', 'damage-region-points', () => {
        if (selectedRef.current) {
          map.setFeatureState({ source: 'damage-regions', id: selectedRef.current }, { hover: false });
          selectedRef.current = null;
        }
        setHoveredRegion(null);
        map.getCanvas().style.cursor = '';
      });

      map.on('click', 'damage-region-points', (event) => {
        const id = event.features?.[0]?.properties?.id as string | undefined;
        const region = id ? regionsById.get(id) : undefined;
        if (!region) return;

        map.flyTo({ center: region.coordinates, zoom: 9.2, duration: 1400, essential: true });
        onRegionSelectRef.current?.(region);
      });

      setMapReady(true);
      setMapError(false);
    };

    map.on('load', addDataLayers);
    map.on('error', () => {
      if (!map.isStyleLoaded()) setMapError(true);
    });

    return () => {
      setMapReady(false);
      setHoveredRegion(null);
      map.remove();
      mapRef.current = null;
    };
  }, [regionsById]);

  useEffect(() => {
    const source = mapRef.current?.getSource('damage-regions') as GeoJSONSource | undefined;
    if (!mapReady || !source) return;
    if (selectedRef.current) {
      mapRef.current?.setFeatureState({ source: 'damage-regions', id: selectedRef.current }, { hover: false });
      selectedRef.current = null;
    }
    source.setData(toRegionCollection(visibleRegions));
    setHoveredRegion(null);
  }, [visibleRegions, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const visibility = (enabled: boolean) => enabled ? 'visible' : 'none';
    if (map.getLayer('damage-region-glow')) {
      map.setLayoutProperty('api-assets', 'visibility', visibility(layers.damage));
      map.setLayoutProperty('damage-region-glow', 'visibility', visibility(layers.damage));
      map.setLayoutProperty('damage-region-points', 'visibility', visibility(layers.damage));
      map.setLayoutProperty('regional-roads-line', 'visibility', visibility(layers.roads));
      map.setLayoutProperty('regional-risks-points', 'visibility', visibility(layers.risks));
    }
  }, [layers, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    const region = focusRegion ? regionsById.get(focusRegion) : undefined;
    if (!mapReady || !map || !region) return;
    map.flyTo({ center: region.coordinates, zoom: 9.2, duration: 1600, essential: true });
  }, [focusRegion, mapReady, regionsById]);

  const flyToSyria = () => {
    mapRef.current?.flyTo({ center: [38.1, 35.0], zoom: 5.2, duration: 1400, essential: true });
  };

  return (
    <div className={`emaar-map relative h-[600px] w-full overflow-hidden rounded-xl border border-[#E5D9CC] ${className}`}>
      <style>{mapStyles}</style>
      <div ref={mapContainerRef} className="absolute inset-0" aria-label="خريطة تفاعلية للمناطق" />

      {!mapReady && !mapError && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#FAF6F0] text-sm text-[#6B5B4A]">
          <div className="flex items-center gap-3">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E5D9CC] border-t-[#D97706]"></span>
            جارٍ تحميل الخريطة...
          </div>
        </div>
      )}

      {mapError && !mapReady && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#FAF6F0] px-6 text-center text-sm text-[#6B5B4A]">
          تعذّر الاتصال بخدمة الخرائط. تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.
        </div>
      )}

      {hoveredRegion && mapReady && (
        <div
          className="pointer-events-none absolute z-20 w-56 rounded-xl border border-[#E5D9CC] bg-white p-3.5 text-[#3E2A20] shadow-md"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
          }}
          dir="rtl"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold">{hoveredRegion.name}</p>
              <p className="mt-0.5 text-[10px] text-[#6B5B4A]">{hoveredRegion.district} · {hoveredRegion.governorate}</p>
            </div>
            <span
              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: damageColors[hoveredRegion.damageLevel] }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-[#E5D9CC] pt-2.5">
            <div>
              <p className="text-[10px] text-[#6B5B4A]">مستوى الضرر</p>
              <p className="mt-0.5 text-xs font-bold" style={{ color: damageColors[hoveredRegion.damageLevel] }}>
                {damageLabels[hoveredRegion.damageLevel]} · {hoveredRegion.damagePercent}٪
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#6B5B4A]">عدد السكان</p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#3E2A20]">
                <Users className="h-3 w-3 text-[#6B5B4A]" />
                {hoveredRegion.population.toLocaleString('ar-SY')}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[9px] text-[#A89080]">بيانات تقديرية للعرض</p>
        </div>
      )}

      <button
        type="button"
        onClick={flyToSyria}
        aria-label="العودة إلى عرض سوريا"
        title="العودة إلى عرض سوريا"
        className="absolute bottom-4 left-[58px] z-10 grid h-9 w-9 place-items-center rounded-lg border border-[#E5D9CC] bg-white text-[#6B5B4A] shadow-sm transition hover:border-[#D97706] hover:text-[#D97706]"
      >
        <LocateFixed className="h-4 w-4" />
      </button>

      <div className="map-legend absolute right-4 top-4 z-10 w-48 rounded-xl border border-[#E5D9CC] bg-white/95 p-3.5 text-[#3E2A20] shadow-sm">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold">مؤشر الأضرار</h3>
          <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
        </div>
        <div className="space-y-2">
          {([
            ['destroyed', 'مدمر كلياً'],
            ['major', 'ضرر كبير'],
            ['minor', 'ضرر متوسط'],
            ['safe', 'سليم'],
          ] as const).map(([level, label]) => (
            <div key={level} className="map-legend-row flex items-center gap-2.5 text-[11px] text-[#6B5B4A]">
              <span
                className="map-legend-swatch h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: damageColors[level], color: damageColors[level] }}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 border-t border-[#E5D9CC] pt-2 text-[9px] leading-4 text-[#A89080]">
          بيانات تقديرية للعرض التوضيحي
        </div>
      </div>

      {layers.risks && mapReady && (
        <div className="absolute right-4 top-28 z-10 inline-flex items-center gap-2 rounded-lg border border-[#E5D9CC] bg-white/95 px-3 py-2 text-[10px] text-[#6B5B4A] shadow-sm">
          <AlertTriangle className="h-3.5 w-3.5 text-orange-300" />
          مناطق تتطلب تحققاً ميدانياً
        </div>
      )}

      {governorate && visibleRegions.length === 0 && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-white/90 text-sm text-[#3E2A20]">
          <div className="flex items-center gap-2 rounded-xl border border-[#E5D9CC] bg-white px-4 py-3 text-[#3E2A20] shadow-sm">
            <X className="h-4 w-4 text-slate-400" />
            لا توجد مناطق تطابق عوامل التصفية
          </div>
        </div>
      )}
    </div>
  );
}
