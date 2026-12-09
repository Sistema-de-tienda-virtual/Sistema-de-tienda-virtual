import { Link } from 'react-router-dom';
import { MarcaTienda } from './marca-tienda';

export function PieTienda() {
  return (
    <footer className="tienda-pie">
      <div className="tienda-contenedor tienda-pie__columnas">
        <div className="tienda-pie__marca">
          <MarcaTienda />
          <p>
            Arreglos florales hechos a mano, con flores frescas y entrega el
            mismo día.
          </p>
        </div>
        <nav aria-label="Enlaces de tienda" className="tienda-pie__grupo">
          <h2>Tienda</h2>
          <ul>
            <li>
              <Link to="/">Inicio</Link>
            </li>
            <li>
              <Link to="/catalogo">Catálogo</Link>
            </li>
            <li>
              <Link to="/carrito">Carrito</Link>
            </li>
          </ul>
        </nav>
        <section className="tienda-pie__grupo" aria-labelledby="tienda-ayuda">
          <h2 id="tienda-ayuda">Ayuda</h2>
          <ul>
            <li>Envíos y entregas</li>
            <li>Preguntas frecuentes</li>
            <li>Cambios y devoluciones</li>
          </ul>
        </section>
        <section className="tienda-pie__grupo" aria-labelledby="tienda-contacto">
          <h2 id="tienda-contacto">Contacto</h2>
          <ul>
            <li>
              WhatsApp 300 000 0000
            </li>
            <li>
              <a href="mailto:hola@aromaderosas.co">hola@aromaderosas.co</a>
            </li>
            <li>Lun a sáb · 8 a. m. - 7 p. m.</li>
          </ul>
        </section>
      </div>
      <div className="tienda-contenedor tienda-pie__legal">
        <span>
          © {new Date().getFullYear()} Aroma de Rosas. Todos los derechos
          reservados.
        </span>
        <span>Términos · Privacidad</span>
      </div>
    </footer>
  );
}
