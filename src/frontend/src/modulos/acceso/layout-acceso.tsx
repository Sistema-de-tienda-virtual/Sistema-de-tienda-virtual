import type { ReactNode } from 'react';
import { Icono, Logo, type NombreIcono } from '../../componentes';

/** Pantalla dividida de A01 y A03: marca y lema a la izquierda, formulario a la derecha. */
export function LayoutAcceso({ children }: { children: ReactNode }) {
  return (
    <div className="acceso">
      <section className="acceso-lema" aria-hidden>
        <Logo />
        <h2>
          Flores que conectan <em>historias</em>
        </h2>
        <p>Llevamos emociones a cada rincón, con la frescura y belleza de nuestras flores.</p>
        <p className="acceso-cita">“Cada flor es un mensaje que llega al corazón.”</p>
      </section>
      <main className="tarjeta acceso-tarjeta">{children}</main>
    </div>
  );
}

/** Pantallas de mensaje centradas (A05, A07, A09, A10, A11). */
export function MensajeAcceso({ icono, titulo, children }: { icono: NombreIcono; titulo: string; children: ReactNode }) {
  return (
    <div className="acceso acceso-centrado">
      <main className="tarjeta acceso-tarjeta">
        <div className="icono-circulo"><Icono nombre={icono} tamano={32} /></div>
        <h1>{titulo}</h1>
        {children}
      </main>
    </div>
  );
}
