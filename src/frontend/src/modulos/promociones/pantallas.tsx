import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, ErrorApi, type DetalleError } from '../../api/cliente';
import { Alerta, Campo, Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useCarga } from '../../utilidades/use-carga';
import { servicioCatalogoAdmin } from '../catalogo-admin/servicio';

const apiPromociones = '/admin/promociones';
const rutaListado = '/admin/promociones';

interface Producto {
  id: string;
  nombre: string;
}
interface Borrador {
  nombre: string;
  porcentaje: string;
  inicio: string;
  fin: string;
  productos: string[];
}
interface Promocion extends Omit<Borrador, 'productos'> {
  id: string;
  productos: Producto[];
  vigencia: 'ACTIVA' | 'INACTIVA' | 'FINALIZADA' | 'PROGRAMADA';
}
interface Conflicto extends DetalleError {
  producto: string;
  promocion: string;
  inicio: string;
  fin: string;
}

const estados = {
  ACTIVA: 'Activa',
  INACTIVA: 'Inactiva',
  FINALIZADA: 'Finalizada',
  PROGRAMADA: 'Programada',
};
const fecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const ayudaPorcentaje = 'Ingresa un porcentaje mayor que 0 y menor que 100 con máximo dos decimales';
const porcentaje = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
function vigencia(inicio: string, fin: string) {
  return fecha.formatRange(new Date(inicio), new Date(fin));
}

export function ListadoPromociones() {
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const { datos, cargando, error, recargar } = useCarga(() => api.get<Promocion[]>(apiPromociones), []);
  return (
    <PaginaPanel
      migas="Promociones"
      titulo="Promociones"
      descripcion="Planifica campañas y consulta su vigencia."
      referencia="RF-014"
      acciones={<Link to="nueva" className="boton boton-primario">+ Nueva promoción</Link>}
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {cargando ? <Cargando /> : error ? <ErrorCarga mensaje={error} alReintentar={recargar} /> :
        !datos?.length ? <Vacio titulo="No hay promociones">Crea una promoción para iniciar una campaña.</Vacio> :
        <>
        <div className="tabla-contenedor tarjeta promociones-tabla" tabIndex={0} role="region" aria-label="Listado de promociones">
          <table className="tabla">
            <thead><tr><th scope="col">Campaña</th><th scope="col">Productos</th><th scope="col">Vigencia</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead>
            <tbody>{datos.map((promo) => (
              <tr key={promo.id}>
                <th scope="row">{promo.nombre}<small>{porcentaje.format(Number(promo.porcentaje))} % de descuento</small></th>
                <td>{promo.productos.map((producto) => producto.nombre).join(', ') || 'Sin productos'}</td>
                <td>{vigencia(promo.inicio, promo.fin)}</td>
                <td><span className={'promociones-estado promociones-estado-' + promo.vigencia.toLowerCase()}>{estados[promo.vigencia]}</span></td>
                <td><Link to={promo.id + '/editar'} aria-label={'Editar ' + promo.nombre}>Editar →</Link></td>
              </tr>
            ))}</tbody>
          </table>
          <p className="tabla-pie">Mostrando {datos.length} {datos.length === 1 ? 'registro' : 'registros'}</p>
        </div>
        <div className="promociones-tarjetas">
          <ul aria-label="Listado de promociones">
            {datos.map((promo) => (
              <li className="tarjeta promociones-tarjeta" key={promo.id}>
                <h2>{promo.nombre}</h2>
                <div className="promociones-resaltados">
                  <strong>{porcentaje.format(Number(promo.porcentaje))} % de descuento</strong>
                  <span className={'promociones-estado promociones-estado-' + promo.vigencia.toLowerCase()}>{estados[promo.vigencia]}</span>
                </div>
                <dl>
                  <div>
                    <dt>Productos</dt>
                    <dd>{promo.productos.map((producto) => producto.nombre).join(', ') || 'Sin productos'}</dd>
                  </div>
                  <div>
                    <dt>Vigencia</dt>
                    <dd>{vigencia(promo.inicio, promo.fin)}</dd>
                  </div>
                </dl>
                <Link className="boton boton-secundario" to={promo.id + '/editar'} aria-label={'Editar promoción: ' + promo.nombre}>
                  Editar promoción
                </Link>
              </li>
            ))}
          </ul>
        </div>
        </>}
      <aside className="promociones-nota"><strong>Una promoción activa por producto</strong><p>El sistema impide promociones activas simultáneas sobre un mismo producto.</p></aside>
    </PaginaPanel>
  );
}

export function FormularioPromocion() {
  const { id } = useParams();
  const { datos, cargando, error, recargar } = useCarga(async () => {
    const [productos, promocion] = await Promise.all([
      servicioCatalogoAdmin.listarProductos({}),
      id ? api.get<Promocion>(apiPromociones + '/' + id) : Promise.resolve(null),
    ]);
    const opciones = new Map(productos.map((producto) => [String(producto.id), { id: String(producto.id), nombre: producto.nombre }]));
    for (const producto of promocion?.productos ?? []) opciones.set(producto.id, producto);
    const inicial: Borrador = promocion
      ? { nombre: promocion.nombre, porcentaje: promocion.porcentaje, inicio: promocion.inicio, fin: promocion.fin, productos: promocion.productos.map((producto) => producto.id) }
      : { nombre: '', porcentaje: '', inicio: '', fin: '', productos: [] };
    return { opciones: [...opciones.values()], inicial };
  }, [id]);

  if (!cargando && !error && datos) return <Editor key={id ?? 'nuevo'} id={id} {...datos} />;
  return (
    <PaginaPanel migas="Promociones" titulo={id ? 'Editar promoción' : 'Nueva promoción'}>
      {error ? <ErrorCarga mensaje={error} alReintentar={recargar} /> : <Cargando />}
      <Link to={rutaListado} className="boton boton-secundario">Volver al listado</Link>
    </PaginaPanel>
  );
}

function Editor({ id, opciones, inicial }: { id?: string; opciones: Producto[]; inicial: Borrador }) {
  const navegar = useNavigate();
  const [datos, setDatos] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [conflictos, setConflictos] = useState<Conflicto[] | null>(null);
  const encabezado = useRef<HTMLHeadingElement>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const devolviendo = useRef(false);

  useEffect(() => {
    if (conflictos) encabezado.current?.focus();
    else if (devolviendo.current) formulario.current?.querySelector<HTMLInputElement>('[name="nombre"]')?.focus();
  }, [conflictos]);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando) return;
    setError('');
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(datos.porcentaje) ||
        !evento.currentTarget.querySelector<HTMLInputElement>('[name=porcentaje]')?.validity.valid) {
      setErrores({ porcentaje: ayudaPorcentaje });
      return;
    }
    setErrores({});
    setGuardando(true);
    try {
      if (id) await api.put(apiPromociones + '/' + id, datos);
      else await api.post(apiPromociones, datos);
      navegar(rutaListado, { replace: true, state: { aviso: id ? 'Promoción actualizada.' : 'Promoción creada.' } });
    } catch (error) {
      if (error instanceof ErrorApi) {
        if (error.estado === 409 && error.codigo === 'PROMOCIONES_SUPERPUESTAS') {
          setConflictos(error.detalles as Conflicto[]);
        } else {
          setErrores(error.porCampo());
          setError(error.message);
        }
      } else {
        setError('No fue posible guardar la promoción. Intenta de nuevo.');
      }
    } finally {
      setGuardando(false);
    }
  }

  if (conflictos) return (
    <PaginaPanel migas="Promociones" titulo="Hay una promoción activa" descripcion="Revisa los productos o el periodo seleccionado." referencia="RF-014 · RN-19">
      <section className="tarjeta promociones-formulario promociones-conflicto" aria-labelledby="promociones-conflicto">
        <h2 id="promociones-conflicto" ref={encabezado} tabIndex={-1}>{conflictos.length === 1 ? conflictos[0].producto + ' ya tiene una promoción' : 'Productos con promociones superpuestas'}</h2>

        <ul className="promociones-conflictos">
          {conflictos.map((conflicto, indice) => <li key={indice}>
            {conflictos.length > 1 && <><strong>{conflicto.producto}</strong><br /></>}
            Campaña vigente: {conflicto.promocion} · {vigencia(conflicto.inicio, conflicto.fin)}
          </li>)}
        </ul>
        <p>Un producto no puede tener dos promociones activas durante el mismo periodo.</p>
        <p>No se guardaron cambios.</p>
        <div className="promociones-acciones">
          <Link className="boton boton-secundario" to={rutaListado}>Volver al listado</Link>
          <button className="boton boton-primario" type="button" onClick={() => { devolviendo.current = true; setConflictos(null); }}>Corregir promoción</button>
        </div>
      </section>
    </PaginaPanel>
  );

  return (
    <PaginaPanel migas="Promociones" titulo={id ? 'Editar promoción' : 'Nueva promoción'} descripcion="Asocia productos y define el periodo de vigencia." referencia="RF-014">
      <form className="promociones-editor" ref={formulario} onSubmit={guardar}>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <fieldset className="tarjeta promociones-formulario promociones-campos" disabled={guardando}>
          <Campo name="nombre" etiqueta="Nombre de la promoción" required maxLength={255} value={datos.nombre}
            onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} error={errores.nombre} />
          <fieldset className="promociones-productos" aria-describedby={errores.productos ? 'promociones-error-productos' : undefined}>
            <legend>Productos participantes</legend>
            {opciones.length === 0 && <p>No hay productos disponibles.</p>}
            {opciones.map((producto) => (
              <label key={producto.id}>
                <input type="checkbox" checked={datos.productos.includes(producto.id)} onChange={(e) => {
                  const productos = e.target.checked ? [...datos.productos, producto.id] : datos.productos.filter((id) => id !== producto.id);
                  setDatos({ ...datos, productos });
                }} />
                {producto.nombre}
              </label>
            ))}
            {errores.productos && <p id="promociones-error-productos" role="alert">{errores.productos}</p>}
          </fieldset>
          <div className="promociones-fechas">
            <Campo etiqueta="Fecha de inicio" type="date" required value={datos.inicio} onChange={(e) => setDatos({ ...datos, inicio: e.target.value })} error={errores.inicio} />
            <Campo etiqueta="Fecha de fin" type="date" required min={datos.inicio || undefined} value={datos.fin} onChange={(e) => setDatos({ ...datos, fin: e.target.value })} error={errores.fin} />
          </div>
          <Campo name="porcentaje" className="promociones-porcentaje" etiqueta="Porcentaje de descuento" type="number" step="0.01" min="0.01" max="99.99" required ayuda={ayudaPorcentaje} value={datos.porcentaje}
            onChange={(e) => setDatos({ ...datos, porcentaje: e.target.value })} error={errores.porcentaje} />
        </fieldset>
        <div className="promociones-acciones">
          <Link to={rutaListado} className="boton boton-secundario">Cancelar</Link>
          <button type="submit" className="boton boton-primario" disabled={guardando || !opciones.length}>{guardando ? 'Guardando…' : 'Guardar promoción'}</button>
        </div>
      </form>
    </PaginaPanel>
  );
}
