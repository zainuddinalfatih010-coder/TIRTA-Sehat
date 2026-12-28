const PATHS = {
  arrow: <path d="M4 12h16M14 6l6 6-6 6" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  down: <path d="M5 9l7 7 7-7" />,
  plus: <path d="M12 4v16M4 12h16" />,
  minus: <path d="M4 12h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  edit: <path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500" />,
  planet: <><circle cx="12" cy="12" r="6" /><path d="M6.5 14.500c-3 1.900-4.600 3.5-4 4.200 1 1.300 6.900-1.5 12.400-5.700S23.300 5.400 22.5 4.300c-.6-.8-2.700-.1-5.400 1.300" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="4" /><path d="M8 2.500v4M16 2.500v4M8.5 13l2.5 2.5 4.5-5" /></>,
  boot: <path d="M7.5 3h7.500v10l5 2.500V21h-12.500z" />,
  download: <path d="M12 3v12M7 10.500l5 4.5 5-4.500M4 15v5.500h16V15" />,
};

/** Ikon garis. Selalu hiasan: namanya ditulis di sebelahnya atau di aria-label tombolnya. */
export function Icon({ name, size = 24 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function Drop({ size = 26 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.500c4.300 6 7.800 9.600 7.800 13.600a7.800 7.800 0 0 1-15.600 0c0-4 3.5-7.600 7.800-13.600z" />
    </svg>
  );
}
