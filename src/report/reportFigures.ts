import type { ProjectV2 } from '../domain/projectV2';
import type { Plan, PlanBalance } from '../domain/planningEngine';
import type { Baseline } from '../domain/baseline';
export const escapeXml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]!);
const fmt = (v: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(v);
const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;
const label = (x: number, y: number, value: string, size = 12, color = '#0F2D42', weight = '400') => `<text x="${x}" y="${y}" font-family="Roboto" font-size="${size}" font-weight="${weight}" fill="${color}">${escapeXml(value)}</text>`;
const colors = { roof:'#D97757', paved:'#94A3B8', soil:'#D4B475', vegetation:'#6BA368', porous:'#14B8A6' };
/** Decision provenance, not a hydraulic connection or a causal performance claim. */
export function reasoningFigure(steps: {title:string; value:string}[]): string {
  return svg(560,steps.length*54,steps.map((step,i)=>{
    const y=i*54;
    return (i>0 ? `<path d="M20 ${y-14} V${y+4} M15 ${y-1} L20 ${y+4} L25 ${y-1}" fill="none" stroke="#14B8A6" stroke-width="1.6"/>` : '') +
      `<circle cx="20" cy="${y+22}" r="14" fill="#0F2D42"/>`+label(16,y+26,String(i+1),11,'#FFFFFF','700')+
      label(48,y+19,step.title,12,'#0F2D42','700')+label(48,y+37,step.value,11,'#4B677B');
  }).join(''));
}
export function parcelFigure(p: ProjectV2, plan?: Plan): string {
  const points = [...(p.parcel?.polygon ?? []), ...p.zones.flatMap(z => z.polygon)];
  if (!points.length) return svg(500, 140, label(12, 60, 'Batas area lahan belum tersedia.'));
  const minX = Math.min(...points.map(v => v.x)), maxX = Math.max(...points.map(v => v.x));
  const minY = Math.min(...points.map(v => v.y)), maxY = Math.max(...points.map(v => v.y));
  const scale = Math.min(444 / Math.max(maxX - minX, 1), 178 / Math.max(maxY - minY, 1));
  const x = (v: number) => 28 + (v - minX) * scale, y = (v: number) => 16 + (v - minY) * scale;
  const polygon = (pts: {x:number;y:number}[], fill: string) => `<polygon points="${pts.map(pt=>`${x(pt.x)},${y(pt.y)}`).join(' ')}" fill="${fill}" stroke="#3B5D73" stroke-width="1.1"/>`;
  const components = plan?.components.filter(c => c.enabled) ?? [];
  const centers = new Map(p.zones.map(z => [z.id, { x: z.polygon.reduce((sum, v) => sum + x(v.x), 0) / z.polygon.length, y: z.polygon.reduce((sum, v) => sum + y(v.y), 0) / z.polygon.length }]));
  const sources = new Set(components.flatMap(c => c.targets));
  const overlays = p.zones.filter(z => sources.has(z.id)).map(z => `<polygon points="${z.polygon.map(v => `${x(v.x)},${y(v.y)}`).join(' ')}" fill="none" stroke="#0A7A8C" stroke-width="3"/>`).join('');
  const markerSites = new Map<string, number>();
  const markers = components.map((c, i) => {
    const installation = c.treatment?.installationZoneId;
    const center = installation ? centers.get(installation) : null;
    const position = c.placement ? { x: x(c.placement.point.x), y: y(c.placement.point.y) } : center;
    if (!position) return '';
    // Offset labels at a shared schematic location; spacing is never a water route.
    const key = `${position.x},${position.y}`, offset = markerSites.get(key) ?? 0; markerSites.set(key, offset + 1);
    const cx = Math.max(24, Math.min(476, position.x + (offset % 4) * 29)), cy = Math.max(14, Math.min(196, position.y + 20 + Math.floor(offset / 4) * 24));
    return `<rect x="${cx-14}" y="${cy-10}" width="28" height="20" rx="6" fill="#FFFFFF" stroke="#0A7A8C" stroke-width="2"/>${label(cx-9, cy+4, `I${i+1}`, 10, '#0F2D42', '700')}`;
  }).join('');
  return svg(500, 212, (p.parcel ? polygon(p.parcel.polygon, '#EFF8FB') : '') + p.zones.map((z, i) => {
    const cx = z.polygon.reduce((sum, v) => sum + x(v.x), 0) / z.polygon.length;
    const cy = z.polygon.reduce((sum, v) => sum + y(v.y), 0) / z.polygon.length;
    return polygon(z.polygon, z.surface ? colors[z.surface] : '#E2E8F0') + (p.zones.length <= 20 ? `<circle cx="${cx}" cy="${cy}" r="10.5" fill="#0F2D42"/>${label(cx-4, cy+4, String(i+1), 11, '#FFFFFF', '700')}` : '');
  }).join('') + overlays + markers);
}
export function balanceFigure(b: PlanBalance): string {
  const rows = [
    { label:'Ditampung', value:b.stored, color:'#0A7A8C' },
    ...(b.reused > 0 ? [{label:'Digunakan kembali',value:b.reused,color:'#2B6CB0'}] : []),
    { label:'Diinfiltrasikan', value:b.infiltrated, color:'#14B8A6' },
    { label:'Sisa limpasan', value:b.residual, color:'#F59E0B' },
  ];
  const rowGap = 62;
  const height = rows.length * rowGap + 18;
  let start = height / 2 - 44;
  const paths = rows.map((r, i) => {
    const thickness = b.baseline > 0 ? r.value / b.baseline * 88 : 0;
    const dest = 26 + i * rowGap;
    const sy = start; start += thickness;
    const ribbon = thickness > 0 ? `<path d="M116 ${sy} C225 ${sy},250 ${dest-thickness/2},346 ${dest-thickness/2} L346 ${dest+thickness/2} C250 ${dest+thickness/2},225 ${sy+thickness},116 ${sy+thickness} Z" fill="${r.color}" fill-opacity="0.88"/>` : '';
    return ribbon + `<line x1="346" y1="${dest}" x2="368" y2="${dest}" stroke="${r.color}" stroke-width="2"/>` + label(378,dest-4,r.label,11,'#4B677B','700') + label(378,dest+16,`${fmt(r.value)} m³${b.baseline > 0 ? ` · ${fmt(r.value/b.baseline*100)}%` : ''}`,14,'#0F2D42','700');
  }).join('');
  return svg(560,height,paths+`<rect x="0" y="${height/2-44}" width="116" height="88" rx="8" fill="#0F2D42"/>`+label(14,height/2-15,'Limpasan awal',11,'#CFEAF2','700')+label(14,height/2+9,`${fmt(b.baseline)} m³`,18,'#FFFFFF','700')+label(14,height/2+30,b.baseline > 0 ? '100% total awal' : 'Baseline nol',10,'#9CC5D6'));
}
export function contributionFigure(p: ProjectV2, b: Baseline): string {
  const rows = [...b.zones].sort((a,c)=>c.runoffM3-a.runoffM3 || a.id.localeCompare(c.id)).slice(0,6);
  const max = Math.max(...rows.map(r=>r.runoffM3),1e-12);
  return svg(520,rows.length*30+10,rows.map((r,i)=>{
    const zone = p.zones.find(z=>z.id===r.id)!;
    const index = p.zones.findIndex(z=>z.id===r.id)+1;
    const y = 6 + i * 30;
    return label(0,y+13,`Zona ${index}`,11,'#0F2D42','700')+`<rect x="64" y="${y}" width="350" height="16" rx="6" fill="#E6F2F6"/><rect x="64" y="${y}" width="${Math.max(4, r.runoffM3/max*350)}" height="16" rx="6" fill="${zone.surface ? colors[zone.surface] : '#94A3B8'}"/>`+label(426,y+13,`${fmt(r.runoffM3)} m³`,11,'#0F2D42','700');
  }).join(''));
}
/** Used resources divided by declared limits; a zero limit has no percentage. */
export function resourceFigure(b:PlanBalance):string {
  const rows=[
    {name:'Biaya',used:b.cost,limit:b.budget,values:`Rp${fmt(b.cost)} / Rp${fmt(b.budget)}`,accent:'#0A7A8C'},
    {name:'Lahan',used:b.area,limit:b.usableArea,values:`${fmt(b.area)} / ${fmt(b.usableArea)} m²`,accent:'#14B8A6'},
  ];
  return svg(560,104,rows.map((r,i)=>{
    const x=i*286, share=r.limit>0 ? r.used/r.limit : null;
    const over = share !== null && share > 1;
    const barColor = over ? '#D97706' : r.accent;
    return `<rect x="${x}" y="2" width="268" height="96" rx="8" fill="#F8FCFE" stroke="#DCECF2" stroke-width="1"/>`
      +label(x+14,22,r.name,11,'#4B677B','700')
      +label(x+14,44,r.values,14,'#0F2D42','700')
      +`<rect x="${x+14}" y="56" width="240" height="10" rx="5" fill="#E6F2F6"/>`
      +(share!==null?`<rect x="${x+14}" y="56" width="${Math.max(4,Math.min(1,share)*240)}" height="10" rx="5" fill="${barColor}"/>`:'')
      +label(x+14,84,share!==null?`${fmt(share*100)}% dari batas`:'Batas nol · persentase tidak dihitung',10,'#4B677B');
  }).join(''));
}
