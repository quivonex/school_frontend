import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Alert, Button, FormField, Input, Modal, Select, Combobox } from '@/components/ui';
import { mastersApi, type PincodeLocation, type State, type District, type Taluka } from '@/api/masters';
import { errorMessage } from '@/api/errors';

export function ManualLocationDialog({ onClose, onSaved, initialPin, initialLocality, initialState, initialDistrict, initialTaluka }: {
  onClose: () => void; onSaved: (location: PincodeLocation) => void;
  initialPin: string; initialLocality: string; initialState: string; initialDistrict: string; initialTaluka: string;
}) {
  const [states, setStates] = useState<State[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [talukas, setTalukas] = useState<Taluka[]>([]);
  const [newDistrict, setNewDistrict] = useState(false);
  const [newTaluka, setNewTaluka] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({ pincode: initialPin, locality: initialLocality, state_id: '', district_name: initialDistrict, taluka_name: initialTaluka });
  useEffect(() => {
    let alive = true;
    Promise.all([mastersApi.activeStates(), mastersApi.activeDistricts(), mastersApi.activeTalukas()]).then(([rows, ds, ts]) => {
      if (!alive) return;
      setStates(rows);
      setDistricts(ds);
      setTalukas(ts);
      const state = rows.find((item) => item.state_name === initialState);
      if (state) setFields((f) => ({ ...f, state_id: String(state.id) }));
    }).catch((err) => { if (alive) setError(errorMessage(err)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [initialState]);
  const update = (key: keyof typeof fields, value: string) => setFields((f) => ({ ...f, [key]: value }));
  const districtOptions = districts.filter((item) => String(item.state) === fields.state_id);
  const district = districtOptions.find((item) => item.district_name === fields.district_name);
  const talukaOptions = talukas.filter((item) => item.district === district?.id && String(item.state) === fields.state_id);
  const save = async () => {
    if (!/^[1-9][0-9]{5}$/.test(fields.pincode) || !fields.state_id || !fields.locality.trim() || !fields.district_name.trim() || !fields.taluka_name.trim()) {
      setError('Enter a valid six-digit PIN and all location details.'); return;
    }
    setBusy(true); setError('');
    try {
      const loc = await mastersApi.createLocation(fields);
      if (!loc) throw new Error('The server did not return the saved location.');
      onSaved(loc);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  return <Modal open title="Add missing location" description="Existing state, district and taluka records are reused where possible. Verify names before saving." onClose={onClose} busy={busy} footer={<><Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button loading={busy} disabled={loading || !states.length} onClick={save}>Save location</Button></>}>
    <div className="grid gap-3 sm:grid-cols-2">
      {error && <div className="sm:col-span-2"><Alert tone="danger">{error}</Alert></div>}
      <FormField label="PIN code" required><Input value={fields.pincode} inputMode="numeric" maxLength={6} onChange={(e) => update('pincode', e.target.value.replace(/[^0-9]/g, ''))} /></FormField>
      <FormField label="Locality / village" required><Input value={fields.locality} maxLength={255} onChange={(e) => update('locality', e.target.value)} /></FormField>
      <FormField label="State" required><Select value={fields.state_id} placeholder={loading ? 'Loading states…' : 'Select state'} options={states.map((s) => ({ value: String(s.id), label: s.state_name }))} onChange={(e) => { setNewDistrict(false); setNewTaluka(false); setFields((f) => ({ ...f, state_id: e.target.value, district_name: '', taluka_name: '' })); }} /></FormField>
      <FormField label="District" required>{newDistrict || (!!fields.district_name && !district) ? <div className="space-y-2"><Input value={fields.district_name} maxLength={100} onChange={(e) => setFields((f) => ({ ...f, district_name: e.target.value, taluka_name: '' }))} /><Button size="sm" variant="outline" onClick={() => { setNewDistrict(false); setNewTaluka(false); setFields((f) => ({ ...f, district_name: '', taluka_name: '' })); }}>Choose existing</Button></div> : <Combobox value={fields.district_name} disabled={!fields.state_id || loading} options={[...districtOptions.map((item) => ({ value: item.district_name, label: item.district_name })), { value: '__new__', label: '+ Add new district' }]} onChange={(value) => { setNewDistrict(value === '__new__'); setNewTaluka(false); setFields((f) => ({ ...f, district_name: value === '__new__' ? '' : value, taluka_name: '' })); }} placeholder="Search district" />}</FormField>
      <FormField label="Taluka" required>{newDistrict || newTaluka || (!!fields.taluka_name && !talukaOptions.some((item) => item.taluka_name === fields.taluka_name)) ? <div className="space-y-2"><Input value={fields.taluka_name} maxLength={100} onChange={(e) => update('taluka_name', e.target.value)} />{!newDistrict && <Button size="sm" variant="outline" onClick={() => { setNewTaluka(false); update('taluka_name', ''); }}>Choose existing</Button>}</div> : <Combobox value={fields.taluka_name} disabled={!fields.district_name || loading} options={[...talukaOptions.map((item) => ({ value: item.taluka_name, label: item.taluka_name })), { value: '__new__', label: '+ Add new taluka' }]} onChange={(value) => { setNewTaluka(value === '__new__'); update('taluka_name', value === '__new__' ? '' : value); }} placeholder="Search taluka" />}</FormField>
      <FormField label="Country"><Input value="India" disabled /></FormField>
    </div>
  </Modal>;
}

type Point = { lat: number; lng: number };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const wrap = (x: number, size: number) => ((x % size) + size) % size;
function project(point: Point, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin(clamp(point.lat, -85.05112878, 85.05112878) * Math.PI / 180);
  return { x: (point.lng + 180) / 360 * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}
function unproject(x: number, y: number, zoom: number): Point {
  const size = 256 * 2 ** zoom;
  return { lng: wrap(x, size) / size * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, size) / size))) * 180 / Math.PI };
}
function parsePoint(lat: string, lng: string): Point | null {
  if (!lat.trim() || !lng.trim()) return null;
  const a = Number(lat), b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null;
}

export function SchoolMapDialog({ latitude, longitude, onClose, onSelect }: {
  latitude: string; longitude: string; onClose: () => void; onSelect: (latitude: string, longitude: string) => void;
}) {
  const initial = parsePoint(latitude, longitude);
  const [center, setCenter] = useState<Point>(initial ?? { lat: 22.5, lng: 79 });
  const [zoom, setZoom] = useState(initial ? 15 : 5);
  const [lat, setLat] = useState(latitude);
  const [lng, setLng] = useState(longitude);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [error, setError] = useState('');
  const [tileError, setTileError] = useState(false);
  const [tileRetry, setTileRetry] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; center: Point; moved: boolean } | null>(null);
  const point = parsePoint(lat, lng);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const world = project(center, zoom);
  const left = world.x - size.width / 2, top = world.y - size.height / 2;
  const limit = 2 ** zoom;
  const tiles: Array<{ x: number; y: number; url: string; key: string }> = [];
  if (size.width && size.height) {
    for (let y = Math.max(0, Math.floor(top / 256)); y <= Math.min(limit - 1, Math.floor((top + size.height - 1) / 256)); y++) {
      for (let x = Math.floor(left / 256); x <= Math.floor((left + size.width - 1) / 256); x++) {
        tiles.push({ x: x * 256 - left, y: y * 256 - top, key: zoom + '/' + x + '/' + y,
          url: 'https://tile.openstreetmap.org/' + zoom + '/' + wrap(x, limit) + '/' + y + '.png' });
      }
    }
  }
  const marker = point ? project(point, zoom) : null;
  const markerX = marker ? wrap(marker.x - world.x + limit * 128, limit * 256) - limit * 128 + size.width / 2 : 0;
  const markerY = marker ? marker.y - top : 0;
  const select = (p: Point) => { setLat(p.lat.toFixed(6)); setLng(p.lng.toFixed(6)); setError(''); };
  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, center, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
    if (d.moved) {
      const startWorld = project(d.center, zoom);
      setCenter(unproject(startWorld.x - dx, startWorld.y - dy, zoom));
    }
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current; drag.current = null;
    if (!d || d.moved) return;
    const rect = e.currentTarget.getBoundingClientRect();
    select(unproject(left + e.clientX - rect.left, top + e.clientY - rect.top, zoom));
  };
  const pan = (dx: number, dy: number) => setCenter(unproject(world.x + dx, world.y + dy, zoom));
  const useDevice = () => {
    if (!navigator.geolocation) { setError('Device location is unavailable. Select a map point instead.'); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      const p = { lat: position.coords.latitude, lng: position.coords.longitude };
      select(p); setCenter(p); setZoom(18);
    }, () => setError('Unable to access device location. Select a map point instead.'), { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  };
  return <Modal open title="Select exact school location" description="Pan and zoom to the school, then click or tap its exact position. Verify the pin before confirming." size="xl" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!point} onClick={() => point && onSelect(point.lat.toFixed(6), point.lng.toFixed(6))}>Use selected location</Button></>}>
    <div className="space-y-3">
      {error && <Alert tone="danger">{error}</Alert>}
      {tileError && <Alert tone="warning">Some map tiles could not load. Check your internet connection or enter coordinates manually. <Button size="sm" variant="outline" onClick={() => { setTileError(false); setTileRetry((n) => n + 1); }}>Retry map</Button></Alert>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(19, z + 1))}>Zoom +</Button>
        <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(3, z - 1))}>Zoom −</Button>
        <Button variant="outline" size="sm" onClick={useDevice}>Use device location</Button>
        <Button variant="outline" size="sm" disabled={!point} onClick={() => { if (point) { setCenter(point); setZoom(18); } }}>Center on coordinates</Button>
      </div>
      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        <div ref={viewport} role="application" aria-label="School location map. Drag to pan or click to select a point." tabIndex={0} className="relative h-[340px] touch-none cursor-crosshair overflow-hidden select-none sm:h-[420px]"
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { drag.current = null; }}
          onKeyDown={(e) => {
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.key)) {
              e.preventDefault();
              if (e.key === 'Enter') select(center);
              else pan(e.key === 'ArrowLeft' ? -100 : e.key === 'ArrowRight' ? 100 : 0, e.key === 'ArrowUp' ? -100 : e.key === 'ArrowDown' ? 100 : 0);
            }
          }}>
          {tiles.map((t) => <img key={t.key + ':' + tileRetry} src={t.url} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin" onError={() => setTileError(true)} className="pointer-events-none absolute max-w-none" style={{ left: t.x, top: t.y, width: 256, height: 256 }} />)}
          {marker && <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full text-red-600 drop-shadow" style={{ left: markerX, top: markerY }}><svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C12 31 1 22 1 14a14 14 0 1 1 28 0c0 8-11 17-14 25Z" fill="currentColor" stroke="white" strokeWidth="2"/><circle cx="15" cy="14" r="5" fill="white"/></svg></div>}
        </div>
        <a className="absolute bottom-0 right-0 z-20 bg-white/90 px-1 text-[10px] text-slate-700 underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Latitude"><Input value={lat} inputMode="decimal" onChange={(e) => setLat(e.target.value)} /></FormField>
        <FormField label="Longitude"><Input value={lng} inputMode="decimal" onChange={(e) => setLng(e.target.value)} /></FormField>
      </div>
      <p className="text-xs text-slate-500">Keyboard: use arrow keys to pan and Enter to select the center. Coordinates are saved only when you save the school form.</p>
    </div>
  </Modal>;
}
