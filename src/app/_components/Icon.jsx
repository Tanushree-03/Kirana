const paths = {
  book: "M5 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1 0-4h14M6 4a2 2 0 0 0-2 2v12M9 4v12m3-8h5m-5 4h5",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  settings: "M4 7h16M4 17h16M8 4v6m8 4v6",
  plus: "M12 5v14M5 12h14",
  arrow: "m9 18 6-6-6-6",
  back: "m15 18-6-6 6-6",
  search: "m21 21-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  wallet: "M20 8V5H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9H5a2 2 0 0 1-2-2V7m18 6h-5v3h5",
  down: "M12 3v17m-6-6 6 6 6-6",
  up: "M12 21V4M6 10l6-6 6 6",
  send: "m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2",
  logout: "M10 17l5-5-5-5m5 5H3m11-8h6v16h-6",
};

export function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
