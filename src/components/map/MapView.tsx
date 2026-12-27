import { getRoads, type Boundary, type Dashboard } from '../../lib/api';
import type { MapBounds } from '../../lib/mapUpdates';
import { geoSources } from '../../lib/mapData';
import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  Maximize2,
  Minimize2,
  Loader2,
  AlertCircle,
  ChevronDown,
  Map as MapIcon,
  Palette,
  Home,
} from 'lucide-react';
import admin3Url from '../../assets/syr_admin3.geojson?url';

/* ============================================================
   Config — من .env مع تحقق
   ============================================================ */
const RAW_TOKEN = (import.meta as any).env?.VITE_MAPBOX_TOKEN as
  | string
  | undefined;

const MAPBOX_TOKEN =
  typeof RAW_TOKEN === 'string' && RAW_TOKEN.trim().length > 20
    ? RAW_TOKEN.trim()
    : '';

/* ============================================================
   Damage palette — بني خيالي
   ============================================================ */
const DAMAGE_LEVELS = [
  { key: 'destroyed', label: 'مدمر', color: '#B91C1C' },
  { key: 'major', label: 'متضرر كبير', color: '#D2691E' },
  { key: 'minor', label: 'متضرر متوسط', color: '#E8B67A' },
  { key: 'intact', label: 'سليم', color: '#6B7A4A' },
] as const;

const GOVERNORATE_COLORS: Record<string, string> = {
  SY01: '#D2691E',
  SY02: '#B91C1C',
  SY03: '#D2691E',
  SY04: '#E8B67A',
  SY05: '#6B7A4A',
  SY06: '#B91C1C',
  SY07: '#E8B67A',
  SY08: '#6B7A4A',
  SY09: '#B91C1C',
  SY10: '#D2691E',
  SY11: '#6B7A4A',
  SY12: '#E8B67A',
  SY13: '#6B7A4A',
  SY14: '#D2691E',
};

const MAP_STYLES = [
  { id: 'light', label: 'فاتح', url: 'mapbox://styles/mapbox/light-v11' },
  { id: 'streets', label: 'شوارع', url: 'mapbox://styles/mapbox/streets-v12' },
  { id: 'outdoors', label: 'خارجي', url: 'mapbox://styles/mapbox/outdoors-v12' },
] as const;

const DEFAULT_CENTER: [number, number] = [38.9968, 34.8021];

/* ============================================================
   Props
   ============================================================ */
interface MapViewProps {
  showThematicColors?: boolean;
  bounds?: MapBounds;
  loadBoundaries?: () => Promise<Boundary[]>;
  distribution?: Dashboard['damage_distribution'];
  boundariesOnly?: boolean;
  filterPcode?: string;
  filterLevel?: 'adm1' | 'adm2' | 'adm3';
  interactive?: boolean;
}

/* ============================================================
   Main
   ============================================================ */
export default function MapView({
  showThematicColors = true,
  bounds,
  loadBoundaries,
  filterPcode,
  filterLevel,
  interactive = true,
  distribution,
  boundariesOnly = false,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const hoverPopupRef = useRef<mapboxgl.Popup | null>(null);

  // The API supplies administrative metadata. Geometry stays in the local GeoJSON.
  const boundaryNames = useRef(new Map<string, string>());
  useEffect(() => {
    if (!loadBoundaries) return;
    let active = true;
    loadBoundaries().then(rows => {
      if (active) boundaryNames.current = new Map(rows.map(row => [row.p_code, row.governorate_district]));
    }).catch(console.error);
    return () => { active = false; };
  }, [loadBoundaries]);

  const [styleVersion, setStyleVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(true);
  const [styleId, setStyleId] = useState<'light' | 'streets' | 'outdoors'>(
    'light'
  );
  const currentStyle = useRef(styleId);
  const [styleOpen, setStyleOpen] = useState(false);

  /* ============================================================
     Helper: أضف الطبقات
     ============================================================ */
  const addLayers = useCallback(() => {
    const m = map.current;
    if (!m) return;

    if (!m.getSource('subdistricts')) {
      m.addSource('subdistricts', {
        type: 'geojson',
        data: admin3Url,
        generateId: true,
      });
    }

    if (!m.getLayer('subdistricts-fill')) {
      m.addLayer({
        id: 'subdistricts-fill',
        type: 'fill',
        source: 'subdistricts',
        paint: {
          'fill-color': showThematicColors ? [
            'match',
            ['get', 'adm1_pcode'],
            'SY01', GOVERNORATE_COLORS.SY01,
            'SY02', GOVERNORATE_COLORS.SY02,
            'SY03', GOVERNORATE_COLORS.SY03,
            'SY04', GOVERNORATE_COLORS.SY04,
            'SY05', GOVERNORATE_COLORS.SY05,
            'SY06', GOVERNORATE_COLORS.SY06,
            'SY07', GOVERNORATE_COLORS.SY07,
            'SY08', GOVERNORATE_COLORS.SY08,
            'SY09', GOVERNORATE_COLORS.SY09,
            'SY10', GOVERNORATE_COLORS.SY10,
            'SY11', GOVERNORATE_COLORS.SY11,
            'SY12', GOVERNORATE_COLORS.SY12,
            'SY13', GOVERNORATE_COLORS.SY13,
            'SY14', GOVERNORATE_COLORS.SY14,
            '#96754F',
          ] : 'transparent',
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            0.85,
            0.65,
          ],
        },
      });
    }

    if (!m.getLayer('subdistricts-outline')) {
      m.addLayer({
        id: 'subdistricts-outline',
        type: 'line',
        source: 'subdistricts',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            '#2D1B0E',
            '#3E2A20',
          ],
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            2,
            0.8,
          ],
          'line-opacity': 0.8,
        },
      });
    }

    if (!boundariesOnly && !m.getSource('api-roads')) {
      m.addSource('api-roads', { type: 'geojson', data: { type: 'FeatureCollection', features: [] },
        attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>' });
      m.addLayer({ id: 'api-roads', source: 'api-roads', type: 'line',
        paint: { 'line-color': '#E8A98F', 'line-width': 2.2, 'line-opacity': 0.76, 'line-dasharray': [2, 1.5] } });
    }
    for (const [id] of boundariesOnly ? [] : geoSources) {
      if (m.getSource(id)) continue;
      m.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      if (id === 'api-assets') {
        m.addLayer({ id, source: id, type: 'fill', paint: showThematicColors ? {
          'fill-color': ['match', ['get', 'damage_level'], 'destroyed', DAMAGE_LEVELS[0].color,
            'major', DAMAGE_LEVELS[1].color, 'minor', DAMAGE_LEVELS[2].color, DAMAGE_LEVELS[3].color],
          'fill-opacity': 0.65,
        } : { 'fill-color': 'transparent', 'fill-outline-color': '#3E2A20' } });
      } else {
        m.addLayer({ id, source: id, type: 'circle', paint: {
          'circle-color': '#B5654A', 'circle-radius': 9, 'circle-opacity': 0.92,
          'circle-stroke-color': '#F5EFE7', 'circle-stroke-width': 2,
        } });
      }

    }

    const fallbackName = (code: string) => {
      const name = boundaryNames.current.get(code);
      return name?.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    };

    let hoveredId: string | number | null = null;

    m.on('mousemove', 'subdistricts-fill', (e) => {
      if (!interactive || !map.current) return;
      if (!e.features || e.features.length === 0) return;

      map.current.getCanvas().style.cursor = 'pointer';

      const f = e.features[0];
      const fid = f.id ?? f.properties?.adm3_pcode;
      if (hoveredId !== null && hoveredId !== fid) {
        map.current.setFeatureState(
          { source: 'subdistricts', id: hoveredId },
          { hover: false }
        );
      }
      hoveredId = fid;
      map.current.setFeatureState(
        { source: 'subdistricts', id: fid },
        { hover: true }
      );

      if (!hoverPopupRef.current) {
        hoverPopupRef.current = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 10,
          className: 'emaar-map-hover-popup',
        });
      }
      const props = f.properties;
      hoverPopupRef.current
        .setLngLat(e.lngLat)
        .setHTML(
          `<div dir="rtl" style="font-family:Tajawal,sans-serif;padding:2px 4px;">
            <strong style="color:#2D1B0E;font-size:12px;">${
              props?.adm3_name1 || props?.adm3_name || fallbackName(props?.adm3_pcode) || 'ناحية'
            }</strong>
          </div>`
        )
        .addTo(map.current);
    });

    m.on('mouseleave', 'subdistricts-fill', () => {
      if (!map.current) return;
      map.current.getCanvas().style.cursor = '';
      if (hoveredId !== null) {
        map.current.setFeatureState(
          { source: 'subdistricts', id: hoveredId },
          { hover: false }
        );
        hoveredId = null;
      }
      hoverPopupRef.current?.remove();
    });

    m.on('click', 'subdistricts-fill', (e) => {
      if (!interactive || !map.current) return;
      if (!e.features || e.features.length === 0) return;
      const props = e.features[0].properties;
      if (!props) return;

      popupRef.current?.remove();
      popupRef.current = new mapboxgl.Popup({
        offset: 12,
        closeButton: true,
        className: 'emaar-map-popup',
        maxWidth: '260px',
      })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div dir="rtl" style="font-family:Tajawal,sans-serif;padding:6px;">
            <h3 style="font-weight:700;margin:0 0 8px;color:#2D1B0E;font-size:14px;">
              ${props?.adm3_name1 || props?.adm3_name || fallbackName(props?.adm3_pcode) || 'ناحية'}
            </h3>
            <div style="display:flex;align-items:center;gap:6px;font-size:11px;color:#6B4A2E;margin:4px 0;">
              <span style="width:6px;height:6px;border-radius:50%;background:#B87333;"></span>
              المنطقة: ${props?.adm2_name1 || props?.adm2_name || fallbackName(props?.adm2_pcode) || '—'}
            </div>
            <div style="display:flex;align-items:center;gap:6px;font-size:11px;color:#6B4A2E;margin:4px 0;">
              <span style="width:6px;height:6px;border-radius:50%;background:#6B7A4A;"></span>
              المحافظة: ${props?.adm1_name1 || props?.adm1_name || fallbackName(props?.adm1_pcode) || '—'}
            </div>
          </div>`
        )
        .addTo(map.current);
    });
  }, [interactive, boundariesOnly, showThematicColors]);

  /* ============================================================
     Init map
     ============================================================ */
  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    if (!MAPBOX_TOKEN) {
      setError('مفتاح Mapbox غير معرّف. أضف VITE_MAPBOX_TOKEN في .env وأعد تشغيل Vite.');
      setLoading(false);
      return;
    }

    if (
      !Array.isArray(DEFAULT_CENTER) ||
      DEFAULT_CENTER.some((v) => typeof v !== 'number' || isNaN(v))
    ) {
      setError('إحداثيات المركز غير صالحة.');
      setLoading(false);
      return;
    }

    // ✅ الطريقة الصحيحة في Vite 8: default import + assignment
    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: MAP_STYLES.find(s => s.id === currentStyle.current)?.url ?? MAP_STYLES[0].url,
        center: DEFAULT_CENTER,
        zoom: 7,
        minZoom: 5,
        maxZoom: 14,
        attributionControl: false,
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({ showCompass: false }),
        'top-left'
      );
      map.current.addControl(
        new mapboxgl.AttributionControl({ compact: true }),
        'bottom-left'
      );

      map.current.on('style.load', () => {
        if (!map.current) return;
        addLayers();
        setStyleVersion(v => v + 1);
        setLoading(false);
      });

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e);
        setLoading(false);
        const err = e as any;
        if (err?.error?.message?.includes('access token')) {
          setError('مفتاح Mapbox غير صالح. تحقق من VITE_MAPBOX_TOKEN في .env');
        }
      });

      map.current.on('styledata', () => {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('[MapView] style loaded');
        }
      });
    } catch (err) {
      console.error('Mapbox init error:', err);
      setError('تعذّر تهيئة الخريطة. تحقق من الاتصال بالإنترنت.');
      setLoading(false);
    }

    return () => {
      popupRef.current?.remove();
      hoverPopupRef.current?.remove();
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive, boundariesOnly, showThematicColors]);

  // Refresh live sources without replacing the map or losing the selected base style.
  useEffect(() => {
    const m = map.current;
    if (!m || !styleVersion || boundariesOnly) return;
    let active = true;
    const sources = [...geoSources, ['api-roads', getRoads] as const];
    for (const [id, load] of sources) {
      const source = m.getSource(id) as mapboxgl.GeoJSONSource | undefined;
      if (!source) continue;
      load().then(data => {
        if (active && map.current === m && m.getSource(id) === source) source.setData(data);
      }).catch(console.error);
    }
    return () => { active = false; };
  }, [styleVersion, boundariesOnly, bounds]);

  useEffect(() => {
    if (!bounds || !map.current || !styleVersion) return;
    const [south, west, north, east] = bounds;
    map.current.fitBounds([[west, south], [east, north]], { padding: 40, maxZoom: 14 });
  }, [bounds, styleVersion]);

  /* ============================================================
     Optional filter for the project creation modal
     ============================================================ */
  useEffect(() => {
    const m = map.current;
    if (!m || !m.getLayer('subdistricts-fill')) return;

    const apply = () => {
      if (!map.current) return;
      if (filterPcode && filterLevel) {
        const field =
          filterLevel === 'adm1'
            ? 'adm1_pcode'
            : filterLevel === 'adm2'
            ? 'adm2_pcode'
            : 'adm3_pcode';
        map.current.setFilter('subdistricts-fill', [
          '==',
          ['get', field],
          filterPcode,
        ]);
        map.current.setFilter('subdistricts-outline', [
          '==',
          ['get', field],
          filterPcode,
        ]);
      } else {
        map.current.setFilter('subdistricts-fill', null);
        map.current.setFilter('subdistricts-outline', null);
      }
    };

    if (m.isStyleLoaded()) apply();
    else m.once('idle', apply);
  }, [filterPcode, filterLevel]);

  /* ============================================================
     Style switch
     ============================================================ */
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const styleUrl = MAP_STYLES.find((s) => s.id === styleId)?.url;
    if (!styleUrl || styleId === currentStyle.current) return;

    setLoading(true);
    try {
      m.setStyle(styleUrl);
      currentStyle.current = styleId;
    } catch (err) {
      console.error('Style switch error:', err);
      setLoading(false);
      return;
    }

  }, [styleId]);

  /* ============================================================
     Fullscreen
     ============================================================ */
  const toggleFullscreen = useCallback(() => {
    const el = mapContainer.current?.parentElement;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.()
        .then(() => setFullscreen(true))
        .catch(() => {});
    } else {
      document.exitFullscreen?.()
        .then(() => setFullscreen(false))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setFullscreen(!!document.fullscreenElement);
      setTimeout(() => map.current?.resize(), 100);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  /* ============================================================
     Error state
     ============================================================ */
  if (error) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-6">
        <div className="text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#B91C1C]" />
          <p className="mt-3 text-sm font-bold text-[#2D1B0E]">{error}</p>
          <p className="mt-1 text-xs text-[#96754F]">
            تحقق من إعداد Mapbox في ملف .env
          </p>
        </div>
      </div>
    );
  }

  /* ============================================================
     Render
     ============================================================ */
  return (
    <div className="map-frame relative h-full w-full">
      <div
        ref={mapContainer}
        className="h-full w-full overflow-hidden rounded-xl"
        style={{ minHeight: '400px', height: '100%' }}
        aria-label="خريطة الأضرار في سوريا"
      />

      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="status"
            className="map-loading pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-xl bg-[#FAF3E8]/70 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-7 w-7 animate-spin text-[#B87333]" />
              <p className="text-xs font-medium text-[#6B4A2E]">
                جاري تحميل الخريطة...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="map-tools absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        <div className="relative">
          <button
            onClick={() => setStyleOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-[#E5D5BF] bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-[#2D1B0E] shadow-sm backdrop-blur transition hover:border-[#B87333] hover:bg-white"
            aria-label="تغيير نمط الخريطة"
            aria-expanded={styleOpen}
          >
            <Palette className="h-3.5 w-3.5 text-[#B87333]" />
            <span className="hidden sm:inline">
              {MAP_STYLES.find((s) => s.id === styleId)?.label}
            </span>
            <ChevronDown
              className={`h-3 w-3 text-[#96754F] transition-transform ${
                styleOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {styleOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-1 w-32 overflow-hidden rounded-lg border border-[#E5D5BF] bg-white shadow-lg"
              >
                {MAP_STYLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setStyleId(s.id);
                      setStyleOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-[11px] transition ${
                      styleId === s.id
                        ? 'bg-[#E8B67A]/30 font-bold text-[#6B3A1F]'
                        : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                  >
                    <MapIcon className="h-3 w-3" />
                    {s.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={toggleFullscreen}
          className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5D5BF] bg-white/95 text-[#2D1B0E] shadow-sm backdrop-blur transition hover:border-[#B87333] hover:bg-white"
          aria-label={fullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
          title={fullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
        >
          {fullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {showThematicColors && (
        <motion.div
          layout
          className="map-legend absolute bottom-3 right-3 z-10 w-[150px] overflow-hidden rounded-xl border border-[#E5D5BF] bg-white/95 shadow-md backdrop-blur"
        >
          <button
            aria-expanded={legendOpen}
            onClick={() => setLegendOpen((v) => !v)}
            className="flex w-full items-center justify-between border-b border-[#E5D5BF] px-3 py-2 text-[10px] font-bold text-[#2D1B0E] transition hover:bg-[#FAF3E8]"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="h-3 w-3 text-[#B87333]" />
              مفتاح الخريطة
            </span>
            <ChevronDown
              className={`h-3 w-3 text-[#96754F] transition-transform ${
                legendOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {legendOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-1.5 p-2.5">
                  {DAMAGE_LEVELS.map((lvl) => (
                    <div key={lvl.key} className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/10"
                        style={{ backgroundColor: lvl.color }}
                      />
                      <span className="text-[10px] font-medium text-[#6B4A2E]">
                        {lvl.label}{distribution && ' · ' + distribution[lvl.key]}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-1.5 rounded-md bg-white/85 px-2 py-1 text-[9px] font-medium text-[#96754F] shadow-sm backdrop-blur sm:flex">
        <Home className="h-2.5 w-2.5" />
        انقر على أي منطقة لعرض التفاصيل
      </div>

      <style>{`
        .emaar-map-popup .mapboxgl-popup-content,
        .emaar-map-hover-popup .mapboxgl-popup-content {
          padding: 0;
          border-radius: 12px;
          border: 1px solid #E5D5BF;
          box-shadow: 0 10px 30px rgba(45, 27, 14, 0.15);
        }
        .emaar-map-popup .mapboxgl-popup-close-button {
          font-size: 18px;
          color: #96754F;
          padding: 4px 8px;
        }
        .emaar-map-popup .mapboxgl-popup-close-button:hover {
          background: #FAF3E8;
          color: #6B3A1F;
        }
        .emaar-map-popup .mapboxgl-popup-tip,
        .emaar-map-hover-popup .mapboxgl-popup-tip {
          border-top-color: #FFFFFF;
          border-bottom-color: #FFFFFF;
        }
      `}</style>
    </div>
  );
}