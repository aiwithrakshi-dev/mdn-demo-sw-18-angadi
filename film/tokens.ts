/*! Angadi film · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */

export const FILM_TOKENS = {
  colors: {
    paper: '#FFF9F4',
    surface: '#FFFFFF',
    surface2: '#F6EEE8',
    line: '#EADFD6',
    ink: '#1E1418',
    ink2: '#6A5C62',
    primary: '#B0174E',
    onPrimary: '#FFFFFF',
    paid: '#2E7D4F',
    waiting: '#8A5D00',
    info: '#2457A8'
  },
  motion: {
    xs: 0.1,
    sm: 0.18,
    md: 0.28,
    lg: 0.45,
    hero: 1.0,
    easeIn: 'power2.in',
    easeOut: 'power3.out',
    stagger: 0.03
  },
  badge: { width: 192, height: 52, right: 24, bottom: 24 },
  canvas: { width: 1920, height: 1080, fps: 30 }
} as const;
