/**
 * Íconos de línea en SVG, del mismo estilo que los del Figma. La interfaz no
 * usa emojis: cualquier ícono nuevo se agrega aquí.
 */
import type { SVGProps } from 'react';

const TRAZOS = {
  bolsa: 'M6 7h12l-1 13H7L6 7Zm3 0a3 3 0 0 1 6 0M9 11a3 3 0 0 0 6 0',
  caja: 'M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Zm0 0v0M4 7.5l8 4.5 8-4.5M12 12v9',
  camion: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  escudo: 'M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Zm-3 9 2 2 4-4',
  candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2',
  salir: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',
  correo: 'M3 6h18v12H3zM3 7l9 6 9-6',
  alerta: 'M12 3 22 20H2L12 3Zm0 6v5m0 3v.01',
  buscar: 'm20 20-4.5-4.5M18 10.8a7.2 7.2 0 1 1-14.4 0 7.2 7.2 0 0 1 14.4 0Z',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 3 3 5-6',
  flor: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 9.5V5m0 0a2.5 2.5 0 1 1 0 0M14.4 11.2l4.2-1.4M13.5 14l2.6 3.6M10.5 14l-2.6 3.6M9.6 11.2 5.4 9.8',
  cerrar: 'M18 6 6 18M6 6l12 12',
  ojo: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'ojo-tachado': 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.9 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  espera: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1',
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 24, ...props }: { nombre: NombreIcono; tamano?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
