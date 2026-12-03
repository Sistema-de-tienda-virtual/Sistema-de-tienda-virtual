import { Icono, Logo } from '../componentes';

export function MarcaTienda() {
  return (
    <div className="tienda-marca">
      <span className="tienda-marca__simbolo" aria-hidden="true">
        <Icono nombre="flor" tamano={23} />
      </span>
      <Logo />
    </div>
  );
}
