// Иконки Doppa: пиала (серия), гранат (жизни), абрикос (опыт) и служебные значки.
import { SvgXml } from 'react-native-svg';

type Props = { size?: number; color?: string };

const stroke = (d: string, w = 2.4) => (c: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const xml = {
  piala: '<svg viewBox="0 0 24 24"><path d="M9 8q-1.6-2 0-4M13 8q-1.6-2 0-4" fill="none" stroke="#8A9AAB" stroke-width="1.6" stroke-linecap="round"/><path d="M2.5 10h19a9.5 8 0 0 1-19 0z" fill="#1872B8"/><path d="M4 12.5h16" stroke="#FFFFFF" stroke-width="1.4" stroke-dasharray="1.5 2"/><rect x="9" y="18.6" width="6" height="2.4" rx="1.2" fill="#105A94"/></svg>',
  pomegranate: '<svg viewBox="0 0 24 24"><path d="M8.5 6.8L9.6 3l2.4 2.2L14.4 3l1.1 3.8z" fill="#8F2333"/><circle cx="12" cy="14" r="8.2" fill="#C8384A"/><circle cx="9" cy="11" r="2.2" fill="#FFFFFF" opacity=".35"/></svg>',
  apricot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="8" fill="#F4A23C"/><path d="M12 6.5q-3.2 7.5 0 15.3" fill="none" stroke="#D9822B" stroke-width="1.5"/><path d="M12 6q3-3.5 7-2.5q-2.5 3.5-7 2.5z" fill="#57B36F"/><circle cx="8.6" cy="11.5" r="1.8" fill="#FFFFFF" opacity=".4"/></svg>',
  logo: '<svg viewBox="0 0 1024 1024"><rect x="16" y="16" width="992" height="992" rx="240" fill="#1B6FC2" stroke="#FFFFFF" stroke-width="32"/><g transform="translate(-128 -150) scale(1.25)"><path d="M226 700 C232 600 250 480 286 392 L512 438 L512 778 C420 770 300 740 226 700 Z" fill="#222C45"/><path d="M798 700 C792 600 774 480 738 392 L512 438 L512 778 C604 770 724 740 798 700 Z" fill="#111827"/><path d="M286 392 C300 360 360 330 512 318 C664 330 724 360 738 392 L512 438 Z" fill="#3A4766"/><path d="M286 392 L512 438 L738 392 M512 438 L512 778 M232 660 C320 708 420 734 512 740 C604 734 704 708 792 660" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 58 C-38 58 -54 28 -46 0 C-38 -26 -14 -34 6 -42 C24 -50 34 -62 30 -78 C50 -66 56 -38 48 -8 C40 24 28 58 0 58 Z" transform="translate(385 565) scale(1.6) rotate(14)" fill="#FFFFFF"/><path d="M0 58 C-38 58 -54 28 -46 0 C-38 -26 -14 -34 6 -42 C24 -50 34 -62 30 -78 C50 -66 56 -38 48 -8 C40 24 28 58 0 58 Z" transform="translate(648 560) scale(1.5 1.6) rotate(-6)" fill="#DCE4F2"/><path d="M0 36 C-22 36 -32 18 -27 2 C-22 -12 -8 -18 6 -22 C18 -12 24 4 20 16 C16 28 10 36 0 36 Z" transform="translate(385 565) scale(1.6) rotate(14)" fill="#222C45"/><path d="M0 36 C-22 36 -32 18 -27 2 C-22 -12 -8 -18 6 -22 C18 -12 24 4 20 16 C16 28 10 36 0 36 Z" transform="translate(648 560) scale(1.5 1.6) rotate(-6)" fill="#111827"/></g></svg>',
  star: (c: string) => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="${c}"/></svg>`,
  close: stroke('<path d="M6 6l12 12M18 6L6 18"/>', 2.6),
  back: stroke('<path d="M15 5l-7 7 7 7"/>', 2.6),
  check: stroke('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3),
  lock: stroke('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  speaker: (c: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="${c}"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19.5 5.5a9 9 0 0 1 0 13"/></svg>`,
  book: stroke('<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>', 2.2),
  path: stroke('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>', 2.2),
  chat: stroke('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', 2.2),
};

const fixed = (key: 'piala' | 'pomegranate' | 'apricot' | 'logo') =>
  function FixedIcon({ size = 22 }: Props) {
    return <SvgXml xml={xml[key]} width={size} height={size} />;
  };
const tinted = (key: 'star' | 'close' | 'back' | 'check' | 'lock' | 'speaker' | 'book' | 'path' | 'chat') =>
  function TintedIcon({ size = 24, color = '#172636' }: Props) {
    return <SvgXml xml={xml[key](color)} width={size} height={size} />;
  };

export const PialaIcon = fixed('piala');
export const PomegranateIcon = fixed('pomegranate');
export const ApricotIcon = fixed('apricot');
export const LogoIcon = fixed('logo');
export const StarIcon = tinted('star');
export const CloseIcon = tinted('close');
export const BackIcon = tinted('back');
export const CheckIcon = tinted('check');
export const LockIcon = tinted('lock');
export const SpeakerIcon = tinted('speaker');
export const BookIcon = tinted('book');
export const PathIcon = tinted('path');
export const ChatIcon = tinted('chat');
