import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Cargando, ErrorCarga, Icono } from '../../componentes';
import { useCatalogQuery } from '../catalogo/use-consulta-catalogo';
import { ProductAvailability, ProductImage, formatPrice } from '../catalogo/tarjeta-producto';
import type { CatalogResponse, Product } from '../catalogo/tipos';
import './inicio-visitante.css';

const FOTOS_HERO = [
  {
    src: '/imagenes/productos/ramo-rosas-vintage.jpg',
    alt: 'Ramo de rosas en tonos vintage',
  },
  {
    src: '/imagenes/productos/ramo-tulipanes-colores.jpg',
    alt: 'Ramo de tulipanes de colores',
  },
  {
    src: '/imagenes/productos/ramo-novia-calas.jpg',
    alt: 'Ramo de calas blancas',
  },
];

const VENTAJAS_HERO = [
  { icono: 'flor' as const, texto: 'Hechos a mano' },
  { icono: 'camion' as const, texto: 'Entrega el mismo día' },
  { icono: 'bolsa' as const, texto: 'Envío gratis desde $150.000' },
];

export function HeroInicio({ nombre }: { nombre?: string }) {
  return (
    <section className="inicio-hero" aria-labelledby="inicio-titulo">
      <div className="inicio-hero__contenido">
        <span className="inicio-eyebrow">
          {nombre ? `¡Hola de nuevo, ${nombre}!` : 'Flores para cada momento'}
        </span>
        <h1 id="inicio-titulo">
          {nombre ? (
            `¿A quién sorprendemos hoy, ${nombre}?`
          ) : (
            <>
              Flores frescas que <em>hablan por ti</em>
            </>
          )}
        </h1>
        <p>
          {nombre
            ? 'Arreglos florales hechos a mano con flores recién cortadas. Personaliza tu ramo y lo entregamos el mismo día.'
            : 'Encuentra arreglos florales hechos a mano en nuestro catálogo y descubre opciones para cada ocasión.'}
        </p>
        <div className="inicio-hero__acciones">
          <Link className="boton boton-primario" to="/catalogo">
            <Icono nombre="bolsa" tamano={16} />
            Ver catálogo
          </Link>
          <Link className="boton boton-secundario" to={nombre ? '/mis-pedidos' : '/registro'}>
            {nombre ? 'Mis pedidos' : 'Crear cuenta'}
          </Link>
        </div>
        <ul className="inicio-hero__ventajas" aria-label="Por qué elegirnos">
          {VENTAJAS_HERO.map(({ icono, texto }) => (
            <li key={texto}>
              <Icono nombre={icono} tamano={16} />
              {texto}
            </li>
          ))}
        </ul>
      </div>
      <figure className="inicio-hero__imagen">
        <div className="inicio-hero__collage">
          {FOTOS_HERO.map(({ src, alt }) => (
            <img key={src} src={src} alt={alt} width={720} height={720} />
          ))}
        </div>
        <figcaption>
          <span className="inicio-hero__sello">
            <Icono nombre="flor" tamano={17} />
          </span>
          <span>
            <strong>Un detalle para hoy</strong>
            <small>Rosas, tulipanes, calas y más</small>
          </span>
        </figcaption>
      </figure>
    </section>
  );
}

function SectionHeading({
  id,
  title,
  description,
  link,
}: {
  id: string;
  title: string;
  description: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="inicio-seccion__encabezado">
      <div>
        <h2 id={id}>{title}</h2>
        <p>{description}</p>
      </div>
      {link && (
        <Link className="inicio-seccion__enlace" to={link.href}>
          {link.label}
          <span aria-hidden="true">›</span>
        </Link>
      )}
    </div>
  );
}

function Categories({ data }: { data: CatalogResponse }) {
  const categories = data.filtros.categorias.slice(0, 4);
  const productByCategory = new Map<string, Product>();
  for (const product of data.items) {
    if (!productByCategory.has(product.categoria.id)) {
      productByCategory.set(product.categoria.id, product);
    }
  }

  if (!categories.length) {
    return (
      <p className="inicio-mensaje" role="status">
        Aún no hay categorías disponibles.
      </p>
    );
  }

  return (
    <ul className="inicio-categorias" aria-label="Categorías de productos">
      {categories.map((category) => {
        const product = productByCategory.get(category.id);
        return (
          <li key={category.id}>
            <Link
              className="inicio-categoria"
              to={`/catalogo?categoria=${encodeURIComponent(category.id)}`}
            >
              <span className="inicio-categoria__imagen">
                {product ? (
                  <ProductImage product={product} compacto />
                ) : (
                  <span className="inicio-categoria__sin-foto">
                    <Icono nombre="flor" tamano={28} />
                    <span>Foto pendiente</span>
                  </span>
                )}
              </span>
              <span className="inicio-categoria__pie">
                <strong>{category.nombre}</strong>
                <span aria-hidden="true">›</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Products({ data }: { data: CatalogResponse }) {
  const products = data.items.slice(0, 4);

  if (!products.length) {
    return (
      <p className="inicio-mensaje" role="status">
        Por el momento no hay productos disponibles.
      </p>
    );
  }

  return (
    <ul className="inicio-productos" aria-label="Productos del catálogo">
      {products.map((product) => (
        <li className="inicio-producto" key={product.id}>
          <Link
            className="inicio-producto__enlace"
            to={`/producto/${encodeURIComponent(product.id)}`}
          >
            <ProductImage product={product} />
            <span className="inicio-producto__contenido">
              <span className="inicio-producto__categoria">
                {product.categoria.nombre}
              </span>
              <strong className="inicio-producto__nombre">
                {product.nombre}
              </strong>
              <span className="inicio-producto__precio">
                {formatPrice(product.precio)}
              </span>
              <ProductAvailability value={product.disponibilidad} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CatalogSections({
  data,
  loading,
}: {
  data?: CatalogResponse;
  loading: boolean;
}) {
  return (
    <>
      <section className="inicio-seccion" aria-labelledby="inicio-categorias">
        <SectionHeading
          id="inicio-categorias"
          title="Compra por categoría"
          description="Encuentra flores y arreglos para cada momento."
        />
        {data ? <Categories data={data} /> : loading ? (
          <div className="inicio-carga">
            <Cargando texto="Cargando categorías…" />
          </div>
        ) : (
          <p className="inicio-mensaje" role="status">
            No se pudieron cargar las categorías.
          </p>
        )}
      </section>
      <section className="inicio-seccion" aria-labelledby="inicio-productos">
        <SectionHeading
          id="inicio-productos"
          title="Productos del catálogo"
          description="Precios y disponibilidad consultados del catálogo actual."
          link={{ href: '/catalogo', label: 'Ver catálogo' }}
        />
        {data ? <Products data={data} /> : loading ? (
          <div className="inicio-carga">
            <Cargando texto="Cargando productos…" />
          </div>
        ) : (
          <p className="inicio-mensaje" role="status">
            No se pudieron cargar los productos.
          </p>
        )}
      </section>
    </>
  );
}

function CustomBouquetBanner() {
  return (
    <section className="inicio-personalizacion" aria-labelledby="inicio-ramo">
      <div>
        <span className="inicio-personalizacion__etiqueta">
          Para fechas especiales
        </span>
        <h2 id="inicio-ramo">Arma tu ramo a tu medida</h2>
        <p>
          Elige flores, colores y tarjeta. Nosotros lo preparamos con amor.
        </p>
      </div>
      <svg
        className="inicio-personalizacion__flores"
        viewBox="0 0 184 168"
        aria-hidden="true"
      >
        <defs>
          <path
            id="inicio-flor-cinco-petalos"
            d="M50 0C63 0 73 9 75 21C101 18 110 48 90 62C101 86 76 105 50 88C24 105-1 86 10 62C-10 48-1 18 25 21C27 9 37 0 50 0Z"
          />
        </defs>
        <use href="#inicio-flor-cinco-petalos" />
        <use href="#inicio-flor-cinco-petalos" transform="translate(112 102) scale(.6)" />
      </svg>
      <button
        className="boton boton-secundario"
        type="button"
        disabled
        title="Personalización pendiente de integración"
      >
        Personalizar ramo
      </button>
    </section>
  );
}

function StoreBenefits() {
  const benefits = [
    {
      icon: 'camion' as const,
      title: 'Entrega el mismo día',
      description: 'Consulta condiciones y horario de entrega.',
    },
    {
      icon: 'flor' as const,
      title: 'Catálogo actualizado',
      description: 'Revisa disponibilidad antes de elegir.',
    },
    {
      icon: 'reloj' as const,
      title: 'Pedido claro',
      description: 'Consulta el detalle antes de continuar.',
    },
    {
      icon: 'correo' as const,
      title: 'Atención por correo',
      description: 'Escríbenos para resolver tus dudas.',
    },
  ];

  return (
    <section className="inicio-beneficios" aria-label="Información de la tienda">
      {benefits.map(({ icon, title, description }) => (
        <div className="inicio-beneficio" key={title}>
          <span className="inicio-beneficio__icono">
            <Icono nombre={icon} tamano={19} />
          </span>
          <span>
            <strong>{title}</strong>
            <small>{description}</small>
          </span>
        </div>
      ))}
    </section>
  );
}

export function PortadaTienda({
  hero,
  seguimiento,
}: {
  hero: ReactNode;
  seguimiento?: ReactNode;
}) {
  const { result, lastData, retry } = useCatalogQuery<CatalogResponse>(
    '/productos?pagina=1',
  );
  const data = result.status === 'success' ? result.data : undefined;

  return (
    <div className={seguimiento ? 'inicio-visitante inicio-cliente' : 'inicio-visitante'}>
      {hero}
      <div className="inicio-contenido">
        {seguimiento}
        {result.status === 'error' || result.status === 'not-found' ? (
          <div className="inicio-error">
            <ErrorCarga
              mensaje="No pudimos consultar el catálogo. Inténtalo de nuevo."
              alReintentar={retry}
            />
          </div>
        ) : null}
        <CatalogSections
          data={data ?? lastData}
          loading={result.status === 'loading'}
        />
        <CustomBouquetBanner />
        <StoreBenefits />
      </div>
    </div>
  );
}

export function InicioVisitante() {
  return <PortadaTienda hero={<HeroInicio />} />;
}
