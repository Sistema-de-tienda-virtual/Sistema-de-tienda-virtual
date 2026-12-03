import { useState, type FormEvent } from 'react';
import { Alerta, Campo, Cargando, Confirmacion, ErrorCarga, EtiquetaEstado, Vacio } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useCarga } from '../../utilidades/use-carga';
import { servicioCatalogoAdmin, type Etiqueta, type TipoEtiqueta } from './servicio';

/** AD26 Categorías y ocasiones, AD27 Formulario y AD28 Nombre duplicado. HU-012 (RN-17). */
export default function CategoriasOcasiones() {
  return (
    <PaginaPanel migas="Categorías y ocasiones" titulo="Categorías y ocasiones" descripcion="Organiza el catálogo para que los clientes encuentren lo que buscan." referencia="RF-012 · RN-17">
      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', alignItems: 'start' }}>
        <ListaEtiquetas tipo="categorias" singular="categoría" titulo="Categorías" />
        <ListaEtiquetas tipo="ocasiones" singular="ocasión" titulo="Ocasiones" />
      </div>
    </PaginaPanel>
  );
}

function ListaEtiquetas({ tipo, singular, titulo }: { tipo: TipoEtiqueta; singular: string; titulo: string }) {
  const { datos, cargando, error, recargar } = useCarga(() => servicioCatalogoAdmin.listarEtiquetas(tipo), [tipo]);
  const [editando, setEditando] = useState<Etiqueta | 'nueva' | null>(null);
  const [aviso, setAviso] = useState<string>();
  const [cambio, setCambio] = useState<Etiqueta | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState<string>();

  async function confirmarEstado() {
    if (!cambio) return;
    setOcupado(true);
    setFalla(undefined);
    try {
      const nuevo = cambio.estado === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';
      await servicioCatalogoAdmin.cambiarEstadoEtiqueta(tipo, cambio.id, nuevo);
      setAviso(`«${cambio.nombre}» quedó ${nuevo === 'ACTIVA' ? 'activa' : 'inactiva'}.`);
      recargar();
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
    } finally {
      setOcupado(false);
      setCambio(null);
    }
  }

  return (
    <section className="tarjeta">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>{titulo}</h2>
        {editando === null && (
          <button type="button" className="boton boton-primario boton-pequeno" onClick={() => { setEditando('nueva'); setAviso(undefined); }}>
            + Nueva {singular}
          </button>
        )}
      </div>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {falla && <Alerta tipo="error">{falla}</Alerta>}
      {editando !== null && (
        <FormularioEtiqueta
          tipo={tipo}
          singular={singular}
          etiqueta={editando === 'nueva' ? null : editando}
          alTerminar={(mensaje) => {
            setEditando(null);
            if (mensaje) {
              setAviso(mensaje);
              recargar();
            }
          }}
        />
      )}
      {cargando ? (
        <Cargando />
      ) : error ? (
        <ErrorCarga mensaje={error} alReintentar={recargar} />
      ) : !datos?.length ? (
        <Vacio titulo={`Aún no hay ${titulo.toLowerCase()}`} />
      ) : (
        <table className="tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Productos</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((e) => (
              <tr key={e.id}>
                <td>{e.nombre}</td>
                <td>{e.productos}</td>
                <td><EtiquetaEstado estado={e.estado} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button type="button" className="boton boton-enlace" onClick={() => { setEditando(e); setAviso(undefined); }}>Editar</button>
                  {' · '}
                  <button type="button" className="boton boton-enlace" onClick={() => setCambio(e)}>
                    {e.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Confirmacion
        abierto={cambio !== null}
        titulo={cambio?.estado === 'ACTIVA' ? `¿Desactivar la ${singular}?` : `¿Activar la ${singular}?`}
        textoConfirmar={cambio?.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
        peligro={cambio?.estado === 'ACTIVA'}
        ocupado={ocupado}
        alConfirmar={confirmarEstado}
        alCancelar={() => setCambio(null)}
      >
        <p className="texto-suave">
          {cambio?.estado === 'ACTIVA'
            ? `«${cambio?.nombre}» no se podrá elegir en productos nuevos. Los productos que ya la tienen la conservan.`
            : `«${cambio?.nombre}» se podrá volver a usar en los productos.`}
        </p>
      </Confirmacion>
    </section>
  );
}

function FormularioEtiqueta({ tipo, singular, etiqueta, alTerminar }: {
  tipo: TipoEtiqueta;
  singular: string;
  etiqueta: Etiqueta | null;
  alTerminar: (mensaje?: string) => void;
}) {
  const [nombre, setNombre] = useState(etiqueta?.nombre ?? '');
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return setError('El nombre es obligatorio.');
    setGuardando(true);
    try {
      if (etiqueta) await servicioCatalogoAdmin.renombrarEtiqueta(tipo, etiqueta.id, nombre);
      else await servicioCatalogoAdmin.crearEtiqueta(tipo, nombre);
      alTerminar(etiqueta ? `La ${singular} se actualizó.` : `La ${singular} «${nombre.trim()}» se creó.`);
    } catch (err) {
      setError(err instanceof ErrorApi ? err.porCampo().nombre ?? err.message : 'No fue posible guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="alerta alerta-info" style={{ display: 'block' }}>
      <Campo
        etiqueta={etiqueta ? `Editar ${singular}` : `Nueva ${singular}`}
        value={nombre}
        maxLength={60}
        onChange={(e) => setNombre(e.target.value)}
        error={error}
        autoFocus
      />
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => alTerminar()}>Cancelar</button>
        <button type="submit" className="boton boton-primario boton-pequeno" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}
