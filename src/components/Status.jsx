const CHECK = <><circle cx="12" cy="12" r="10.5" fill="currentColor" /><path className="status-mark" d="M7.5 12.500l3 3 6-6.5" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></>;

const SHAPES = {
  risky: <><path d="M12 2.5l10.5 18.500h-21z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path className="status-mark" d="M12 9.500v5" strokeWidth="2.4" strokeLinecap="round" /><circle className="status-point" cx="12" cy="18" r="1.4" /></>,
  due: <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="4.2 3.26" />,
  improving: <><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 2.500a9.5 9.5 0 0 1 0 19z" fill="currentColor" /></>,
  waiting: <><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.500v9M7.500 12h9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></>,
  safe: CHECK,
  done: CHECK,
};

/** Tanda status. Bentuknya berbeda-beda, jadi tidak bergantung pada warna. Katanya selalu ditulis di sebelahnya. */
export function StatusIcon({ status, size = 24 }) {
  return <svg className={`icon status-icon is-${status}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{SHAPES[status]}</svg>;
}
