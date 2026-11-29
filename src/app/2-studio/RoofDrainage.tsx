import { useState } from 'react';
import type { ProjectV2 } from '../../domain/projectV2';
import type { Connection } from '../../domain/scientificContract';
import { emptySurfaceContext } from '../../domain/scientificContract';
import { declareRoofDrainage, roofDrainageStatus, type Roof } from '../../domain/roofRouting';
import './roof-drainage.css';

const forms: [Roof['form'], string][] = [['unknown', 'Belum tahu'], ['flat', 'Datar'], ['single-slope', 'Miring satu arah'], ['gable', 'Pelana / dua arah'], ['mixed', 'Campuran']];
const outlets: [Roof['outlet'], string][] = [['unknown', 'Belum tahu'], ['gutter-downpipe', 'Talang & pipa turun'], ['edge', 'Langsung dari tepi atap'], ['drain', 'Saluran di atap'], ['mixed', 'Campuran']];

const encode = (d: Connection['destination']) => d.kind === 'zone' || d.kind === 'intervention' ? `${d.kind}:${d.id}` : d.kind;
function decode(value: string, previous: Connection['destination'] | undefined): Connection['destination'] {
  if (value.startsWith('zone:')) return { kind: 'zone', id: value.slice(5) };
  if (value.startsWith('intervention:')) return { kind: 'intervention', id: value.slice(13) };
  if (value === 'drainage' || value === 'outside') return { kind: value, note: previous?.kind === value ? previous.note : '' };
  return { kind: 'unknown' };
}

/** Roof water route as three plain answers in the zone panel. Volumes never depend on it. */
export function RoofDrainage({ project, zoneId, onProject }: { project: ProjectV2; zoneId: string; onProject: (p: ProjectV2) => void }) {
  const [error, setError] = useState('');
  const roof = project.science?.surfaces[zoneId]?.roof ?? emptySurfaceContext().roof;
  const route = project.science?.connections.find(c => c.sourceZoneId === zoneId && !c.candidateId);
  const destination = route?.destination ?? { kind: 'unknown' as const };
  const status = roofDrainageStatus(project, zoneId);
  const zones = project.zones.filter(z => z.id !== zoneId);
  const recipients = project.components.filter(c => c.enabled && c.family !== 'permeable');
  const current = encode(destination);
  const missingRecipient = destination.kind === 'intervention' && !recipients.some(c => c.id === destination.id);
  const save = (next: { form?: Roof['form']; outlet?: Roof['outlet']; destination?: Connection['destination'] }) => {
    try {
      onProject(declareRoofDrainage(project, zoneId, { form: next.form ?? roof.form, outlet: next.outlet ?? roof.outlet, destination: next.destination ?? (missingRecipient ? { kind: 'unknown' } : destination) }));
      setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Jawaban belum dapat disimpan.'); }
  };
  // Older projects may hold "sloped" from the former form list; keep it selectable so the value is not lost.
  const formChoices = roof.form === 'sloped' ? [...forms.slice(0, 2), ['sloped', 'Miring'] as [Roof['form'], string], ...forms.slice(2)] : forms;
  return <section /* PNL Aliran air atap */ className="roof-drainage" aria-labelledby={`roof-drainage-${zoneId}`}>
    <h3 id={`roof-drainage-${zoneId}`}>Aliran air atap</h3>
    <label>Bentuk atap
      <select /* PILIH Bentuk atap */ className="roof-context-tool" value={roof.form} onChange={e => save({ form: e.target.value as Roof['form'] })}>
        {formChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <label>Air keluar lewat
      <select /* PILIH Air keluar lewat */ value={roof.outlet} onChange={e => save({ outlet: e.target.value as Roof['outlet'] })}>
        {outlets.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <label>Air mengalir ke
      <select /* PILIH Air mengalir ke */ value={missingRecipient ? 'unknown' : current} onChange={e => save({ destination: decode(e.target.value, destination) })}>
        <option value="unknown">Belum tahu</option>
        {recipients.length > 0 && <optgroup label="Intervensi">{recipients.map(c => <option key={c.id} value={`intervention:${c.id}`}>{c.name}</option>)}</optgroup>}
        {zones.length > 0 && <optgroup label="Zona di persil">{zones.map(z => <option key={z.id} value={`zone:${z.id}`}>{z.name}</option>)}</optgroup>}
        <option value="drainage">Saluran drainase</option>
        <option value="outside">Keluar persil</option>
      </select>
    </label>
    {error ? <p className="field-error" role="alert">{error}</p>
      : status === 'stale' ? <p className="notice-warning" role="status">Bentuk zona berubah. Pilih ulang ke mana air atap mengalir.</p>
        : missingRecipient ? <p className="notice-warning" role="status">Tujuan sebelumnya tidak aktif lagi. Pilih tujuan baru.</p>
          : null}
  </section>;
}
