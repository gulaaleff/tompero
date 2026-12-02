const P: Record<string, any> = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  book: <><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11" /></>,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  cart: <><path d="M3 4h2l2.4 11h10.6l2-8H6.2" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></>,
  back: <path d="M15 5l-7 7 7 7" />, chev: <path d="M9 5l7 7-7 7" />, plus: <path d="M12 5v14M5 12h14" />,
  share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M8.2 10.9l7.6-4.3M8.2 13.1l7.6 4.3" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />, edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  scale: <path d="M12 4v16M5 8h14M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z" />,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  chat: <path d="M4 19l1.5-4A8 8 0 1 1 9 18.6z" />,
  pot: <><path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" /><path d="M2 10h20M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  x: <path d="M6 6l12 12M18 6L6 18" />, cloud: <path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" /></>
};
export function Icone({ n, s = 22, cor = 'currentColor', w = 1.8 }: { n: string; s?: number; cor?: string; w?: number }) {
  return <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={cor} stroke-width={w} stroke-linecap="round" stroke-linejoin="round">{P[n]}</svg>;
}
export function Logo({ s = 36 }: { s?: number }) {
  return <svg aria-hidden="true" width={s} height={s} viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="#4F5D27" /><ellipse cx="36" cy="44" rx="15" ry="11" fill="#F3EEE2" /><rect x="46" y="40" width="50" height="9" rx="4.5" fill="#F3EEE2" /><rect x="56" y="44" width="10" height="52" rx="5" fill="#F3EEE2" /><circle cx="84" cy="62" r="3" fill="#E08A6B" /><circle cx="92" cy="72" r="3" fill="#E08A6B" /><circle cx="82" cy="78" r="3" fill="#E08A6B" /></svg>;
}
export function Marca({ tam = 30 }: { tam?: number }) {
  return <span class="marca-nome" style={{ fontSize: tam }}>T<b>ô</b>mpero</span>;
}
