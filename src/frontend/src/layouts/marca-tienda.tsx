import { Logo } from '../componentes';

/** Marca de la tienda: la misma flor y tipografía del panel y de las pantallas de acceso. */
export function MarcaTienda() {
  return (
    <div className="tienda-marca">
      <img className="tienda-marca__simbolo" src="/favicon.svg" alt="" width={30} height={30} />
      <Logo />
    </div>
  );
}
