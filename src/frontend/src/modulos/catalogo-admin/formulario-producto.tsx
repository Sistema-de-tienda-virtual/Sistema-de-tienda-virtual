import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Campo, CampoSelect, CampoTexto, Cargando, ErrorCarga } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { hoyIso } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { servicioCatalogoAdmin, type Producto } from './servicio';

/** AD21 Nuevo producto, AD22 Editar producto y AD23 Errores del formulario. HU-009 y HU-010. */
export default function FormularioProducto() {
  const { id } = useParams();
  const esEdicion = id !== undefined;
  const carga = useCarga(() => (esEdicion ? servicioCatalogoAdmin.obtenerProducto(Number(id)) : Promise.resolve(null)), [id]);

  return (
    <PaginaPanel
      migas="Productos"
      titulo={esEdicion ? 'Editar producto' : 'Nuevo producto'}
      descripcion="Los campos con * son obligatorios."
      referencia={esEdicion ? 'RF-010 · RN-09 · RN-15' : 'RF-009 · RN-08 · RN-09 · RN-10 · RN-14'}
    >
      {carga.cargando ? (
        <Cargando />
      ) : carga.error ? (
        <ErrorCarga mensaje={carga.error} alReintentar={carga.recargar} />
      ) : (
        <Formulario producto={carga.datos} />
      )}
    </PaginaPanel>
  );
}

function Formulario({ producto }: { producto: Producto | null }) {
  const navegar = useNavigate();
  const esEdicion = producto !== null;
  const { datos: categorias } = useCarga(() => servicioCatalogoAdmin.listarEtiquetas('categorias'), []);
  const { datos: ocasiones } = useCarga(() => servicioCatalogoAdmin.listarEtiquetas('ocasiones'), []);

  const [valores, setValores] = useState({
    nombre: producto?.nombre ?? '',
    precio: producto ? String(producto.precio) : '',
    descripcion: producto?.descripcion ?? '',
    idCategoria: producto ? String(producto.idCategoria) : '',
    fechaIngreso: producto?.fechaIngreso ?? hoyIso(),
    vidaUtilDias: producto?.vidaUtilDias ? String(producto.vidaUtilDias) : '',
    stockInicial: '0',
  });
  const [seleccionOcasiones, setSeleccionOcasiones] = useState<number[]>(producto?.ocasiones ?? []);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  // Al corregir un campo se quita su mensaje de error.
  const cambiar = (campo: keyof typeof valores) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }));
    setErrores(({ [campo]: _quitado, ...resto }) => resto);
  };

  function validar() {
    const e: Record<string, string> = {};
    if (!valores.nombre.trim()) e.nombre = 'El nombre es obligatorio.';
    if (!valores.descripcion.trim()) e.descripcion = 'La descripción es obligatoria.';
    const precio = Number(valores.precio);
    if (!valores.precio || Number.isNaN(precio)) e.precio = 'El precio es obligatorio.';
    else if (precio <= 0) e.precio = 'El precio debe ser mayor que cero.';
    if (!valores.idCategoria) e.idCategoria = 'Selecciona una categoría.';
    if (!valores.fechaIngreso) e.fechaIngreso = 'La fecha de ingreso es obligatoria.';
    const vida = Number(valores.vidaUtilDias);
    if (!Number.isInteger(vida) || vida <= 0) e.vidaUtilDias = 'La vida útil debe ser un número entero mayor que cero.';
    if (!esEdicion) {
      const stock = Number(valores.stockInicial);
      if (valores.stockInicial === '' || !Number.isInteger(stock)) e.stockInicial = 'El stock inicial debe ser un número entero.';
      else if (stock < 0) e.stockInicial = 'El stock inicial no puede ser negativo.';
    }
    return e;
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    const locales = validar();
    setErrores(locales);
    setError(undefined);
    if (Object.keys(locales).length) {
      setError('Revisa los campos marcados.');
      return;
    }
    const datos = {
      nombre: valores.nombre,
      descripcion: valores.descripcion,
      precio: Number(valores.precio),
      idCategoria: Number(valores.idCategoria),
      ocasiones: seleccionOcasiones,
      fechaIngreso: valores.fechaIngreso,
      vidaUtilDias: Number(valores.vidaUtilDias),
    };
    setGuardando(true);
    try {
      const guardado = esEdicion
        ? await servicioCatalogoAdmin.editarProducto(producto.id, datos)
        : await servicioCatalogoAdmin.crearProducto({ ...datos, stockInicial: Number(valores.stockInicial) });
      navegar(`/admin/productos/${guardado.id}`, {
        state: { aviso: esEdicion ? 'Los cambios del producto se guardaron.' : `El producto ${guardado.codigo} se creó correctamente.` },
      });
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrores(err.porCampo());
        setError(err.message);
      }
    } finally {
      setGuardando(false);
    }
  }

  // Al editar, la categoría actual se muestra aunque esté inactiva.
  const categoriasVisibles = categorias?.filter((c) => c.estado === 'ACTIVA' || c.id === producto?.idCategoria) ?? [];
  const ocasionesVisibles = ocasiones?.filter((o) => o.estado === 'ACTIVA' || seleccionOcasiones.includes(o.id)) ?? [];

  return (
    <form onSubmit={guardar} noValidate>
      <section className="tarjeta">
        {error && <Alerta tipo="error" titulo="No se pudo guardar el producto">{error}</Alerta>}
        <div className="rejilla-form">
          <Campo etiqueta="Nombre *" value={valores.nombre} maxLength={150} onChange={cambiar('nombre')} error={errores.nombre} autoFocus />
          <Campo etiqueta="Precio COP *" type="number" min={1} step="0.01" inputMode="decimal" value={valores.precio} onChange={cambiar('precio')} error={errores.precio} />
          <CampoTexto className="ancho-completo" etiqueta="Descripción *" value={valores.descripcion} maxLength={1000} onChange={cambiar('descripcion')} error={errores.descripcion} />
          <CampoSelect etiqueta="Categoría *" value={valores.idCategoria} onChange={cambiar('idCategoria')} error={errores.idCategoria}>
            <option value="">Selecciona una categoría</option>
            {categoriasVisibles.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.estado === 'INACTIVA' ? ' (inactiva)' : ''}</option>
            ))}
          </CampoSelect>
          <fieldset className={`campo ${errores.ocasiones ? 'campo-con-error' : ''}`} style={{ border: 'none', padding: 0 }}>
            <legend className="etiqueta" style={{ marginBottom: '0.5rem' }}>Ocasiones</legend>
            <div className="casillas">
              {ocasionesVisibles.map((o) => (
                <label key={o.id} className="casilla">
                  <input
                    type="checkbox"
                    checked={seleccionOcasiones.includes(o.id)}
                    onChange={() => setSeleccionOcasiones((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id]))}
                  />
                  {o.nombre}
                </label>
              ))}
            </div>
            {errores.ocasiones && <span className="campo-error">{errores.ocasiones}</span>}
          </fieldset>
          <Campo etiqueta="Fecha de ingreso *" type="date" value={valores.fechaIngreso} onChange={cambiar('fechaIngreso')} error={errores.fechaIngreso} />
          <Campo etiqueta="Vida útil estimada (días) *" type="number" min={1} step={1} value={valores.vidaUtilDias} onChange={cambiar('vidaUtilDias')} error={errores.vidaUtilDias} />
          {esEdicion ? (
            <Campo etiqueta="Stock actual" value={String(producto.stock)} disabled ayuda="El stock se cambia desde Inventario (RN-15)." />
          ) : (
            <Campo etiqueta="Stock inicial *" type="number" min={0} step={1} value={valores.stockInicial} onChange={cambiar('stockInicial')} error={errores.stockInicial} ayuda="Se registra como una entrada de inventario." />
          )}
        </div>
      </section>
      <div className="acciones-form">
        <Link to={esEdicion ? `/admin/productos/${producto.id}` : '/admin/productos'} className="boton boton-secundario">Cancelar</Link>
        <button type="submit" className="boton boton-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear producto'}
        </button>
      </div>
    </form>
  );
}
