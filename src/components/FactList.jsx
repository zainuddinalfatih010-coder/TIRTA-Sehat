/** Daftar nama dan nilai, dipakai di kartu terang. rows: [nama, nilai]. */
export function FactList({ rows }) {
  return <dl className="facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
