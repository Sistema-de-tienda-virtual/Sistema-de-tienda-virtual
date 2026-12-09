import { useState, type FormEvent } from 'react';
import { Alerta, Campo, Cargando, Confirmacion, ErrorCarga, EtiquetaEstado, Vacio } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useCarga } from '../../utilidades/use-carga';
import {
  servicioPedidos,
  textoFranja,
  type EstadoConfiguracion,
  type FranjaAdmin,
  type ZonaAdmin,
} from './servicio';

const estiloFormulario = { display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '1rem' } as const;
const estiloAcciones = { display: 'flex', gap: '0.5rem', alignSelf: 'flex-end', marginBottom: '0.25rem' } as const;

/** Cambio de estado pendiente de confirmar (avisa si hay pedidos por entregar). */
interface CambioEstado {
  titulo: string;
  texto: string;
  ejecutar: () => Promise<unknown>;
}

function textoPendientes(n: number) {
  return n === 1 ? '1 pedido por entregar' : `${n} pedidos por entregar`;
}

// ---------------------------------------------------------------------------
// Zonas de cobertura (RN-23)
// ---------------------------------------------------------------------------

function FormularioZona({ zona, alTerminar }: { zona?: ZonaAdmin; alTerminar: (aviso?: string) => void }) {
  const [nombre, setNombre] = useState(zona?.nombre ?? '');
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(undefined);
    try {
      if (zona) await servicioPedidos.editarZona(zona.id, { nombre, estado: zona.estado });
      else await servicioPedidos.crearZona(nombre);
      alTerminar(zona ? 'La zona se actualizó.' : `La zona «${nombre.trim()}» se creó.`);
    } catch (err) {
      setError(err instanceof ErrorApi ? err.porCampo().nombre ?? err.message : 'No fue posible guardar la zona.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate style={estiloFormulario}>
      <Campo
        etiqueta={zona ? 'Nombre de la zona' : 'Nueva zona'}
        value={nombre}
        maxLength={80}
        onChange={(e) => setNombre(e.target.value)}
        error={error}
        autoFocus
      />
      <div style={estiloAcciones}>
        <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => alTerminar()}>Cancelar</button>
        <button type="submit" className="boton boton-primario boton-pequeno" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}

function Zonas({ pedirConfirmacion }: { pedirConfirmacion: (c: CambioEstado) => void }) {
  const { datos, cargando, error, recargar } = useCarga(() => servicioPedidos.listarZonasAdmin(), []);
  const [editando, setEditando] = useState<ZonaAdmin | 'nueva' | null>(null);
  const [aviso, setAviso] = useState<string>();

  function terminar(texto?: string) {
    setEditando(null);
    if (texto) {
      setAviso(texto);
      recargar();
    }
  }

  function cambiarEstado(zona: ZonaAdmin) {
    const estado: EstadoConfiguracion = zona.estado === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';
    pedirConfirmacion({
      titulo: estado === 'INACTIVA' ? `¿Desactivar «${zona.nombre}»?` : `¿Activar «${zona.nombre}»?`,
      texto:
        estado === 'INACTIVA'
          ? `Los clientes ya no podrán elegirla en el checkout.${zona.pedidosPendientes ? ` Tiene ${textoPendientes(zona.pedidosPendientes)}: se entregan igual.` : ''}`
          : 'Los clientes podrán volver a elegirla en el checkout.',
      ejecutar: async () => {
        await servicioPedidos.editarZona(zona.id, { nombre: zona.nombre, estado });
        setAviso(`La zona «${zona.nombre}» quedó ${estado === 'ACTIVA' ? 'activa' : 'inactiva'}.`);
        recargar();
      },
    });
  }

  return (
    <section className="tarjeta">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem' }}>
        <h2>Zonas de cobertura</h2>
        {editando === null && (
          <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => { setAviso(undefined); setEditando('nueva'); }}>
            Nueva zona
          </button>
        )}
      </div>
      <p className="texto-suave texto-pequeno">Solo se entrega en las zonas activas (RN-23).</p>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {editando !== null && <FormularioZona zona={editando === 'nueva' ? undefined : editando} alTerminar={terminar} />}
      {cargando ? (
        <Cargando />
      ) : error ? (
        <ErrorCarga mensaje={error} alReintentar={recargar} />
      ) : !datos?.length ? (
        <Vacio titulo="No hay zonas">Crea la primera zona para que los clientes puedan pedir.</Vacio>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Zona</th>
                <th>Estado</th>
                <th>Por entregar</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {datos.map((z) => (
                <tr key={z.id}>
                  <td>{z.nombre}</td>
                  <td><EtiquetaEstado estado={z.estado} /></td>
                  <td>{z.pedidosPendientes}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => { setAviso(undefined); setEditando(z); }}>Editar</button>{' '}
                    <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => cambiarEstado(z)}>
                      {z.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Franjas horarias y cupos (RN-24)
// ---------------------------------------------------------------------------

function FormularioFranja({ franja, alTerminar }: { franja?: FranjaAdmin; alTerminar: (aviso?: string) => void }) {
  const [valores, setValores] = useState({
    horaInicio: franja?.horaInicio.slice(0, 5) ?? '',
    horaFin: franja?.horaFin.slice(0, 5) ?? '',
    cupoMaximo: franja ? String(franja.cupoMaximo) : '',
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [falla, setFalla] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo: keyof typeof valores) => (e: { target: { value: string } }) => setValores({ ...valores, [campo]: e.target.value });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    setFalla(undefined);
    const datos = { ...valores, cupoMaximo: Number(valores.cupoMaximo) };
    try {
      if (franja) await servicioPedidos.editarFranja(franja.id, { ...datos, estado: franja.estado });
      else await servicioPedidos.crearFranja(datos);
      alTerminar(franja ? 'La franja se actualizó.' : `La franja ${valores.horaInicio} – ${valores.horaFin} se creó.`);
    } catch (err) {
      if (err instanceof ErrorApi && Object.keys(err.porCampo()).length) setErrores(err.porCampo());
      else setFalla(err instanceof ErrorApi ? err.message : 'No fue posible guardar la franja.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate>
      {falla && <Alerta tipo="error">{falla}</Alerta>}
      <div style={estiloFormulario}>
        <Campo etiqueta="Desde" type="time" value={valores.horaInicio} onChange={cambiar('horaInicio')} error={errores.horaInicio} autoFocus />
        <Campo etiqueta="Hasta" type="time" value={valores.horaFin} onChange={cambiar('horaFin')} error={errores.horaFin} />
        <Campo etiqueta="Cupo de pedidos" type="number" min={1} max={500} value={valores.cupoMaximo} onChange={cambiar('cupoMaximo')} error={errores.cupoMaximo} />
        <div style={estiloAcciones}>
          <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => alTerminar()}>Cancelar</button>
          <button type="submit" className="boton boton-primario boton-pequeno" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </div>
      {franja && franja.pedidosPendientes > 0 && (
        <p className="texto-suave texto-pequeno">
          Tiene {textoPendientes(franja.pedidosPendientes)}. Cambiar el cupo solo afecta a los pedidos nuevos.
        </p>
      )}
    </form>
  );
}

function Franjas({ pedirConfirmacion }: { pedirConfirmacion: (c: CambioEstado) => void }) {
  const { datos, cargando, error, recargar } = useCarga(() => servicioPedidos.listarFranjasAdmin(), []);
  const [editando, setEditando] = useState<FranjaAdmin | 'nueva' | null>(null);
  const [aviso, setAviso] = useState<string>();

  function terminar(texto?: string) {
    setEditando(null);
    if (texto) {
      setAviso(texto);
      recargar();
    }
  }

  function cambiarEstado(f: FranjaAdmin) {
    const estado: EstadoConfiguracion = f.estado === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';
    const nombre = textoFranja(f);
    pedirConfirmacion({
      titulo: estado === 'INACTIVA' ? `¿Desactivar la franja ${nombre}?` : `¿Activar la franja ${nombre}?`,
      texto:
        estado === 'INACTIVA'
          ? `Los clientes ya no podrán elegirla.${f.pedidosPendientes ? ` Tiene ${textoPendientes(f.pedidosPendientes)}: se entregan igual.` : ''}`
          : 'Los clientes podrán volver a elegirla si no se cruza con otra franja activa.',
      ejecutar: async () => {
        await servicioPedidos.editarFranja(f.id, {
          horaInicio: f.horaInicio.slice(0, 5),
          horaFin: f.horaFin.slice(0, 5),
          cupoMaximo: f.cupoMaximo,
          estado,
        });
        setAviso(`La franja ${nombre} quedó ${estado === 'ACTIVA' ? 'activa' : 'inactiva'}.`);
        recargar();
      },
    });
  }

  return (
    <section className="tarjeta">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem' }}>
        <h2>Franjas y cupos</h2>
        {editando === null && (
          <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => { setAviso(undefined); setEditando('nueva'); }}>
            Nueva franja
          </button>
        )}
      </div>
      <p className="texto-suave texto-pequeno">El cupo es el máximo de pedidos por franja cada día (RN-24). Las franjas activas no se pueden cruzar.</p>
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      {editando !== null && <FormularioFranja franja={editando === 'nueva' ? undefined : editando} alTerminar={terminar} />}
      {cargando ? (
        <Cargando />
      ) : error ? (
        <ErrorCarga mensaje={error} alReintentar={recargar} />
      ) : !datos?.length ? (
        <Vacio titulo="No hay franjas">Crea la primera franja para que los clientes puedan elegir la hora de entrega.</Vacio>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Franja</th>
                <th>Cupo diario</th>
                <th>Estado</th>
                <th>Por entregar</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {datos.map((f) => (
                <tr key={f.id}>
                  <td>{textoFranja(f)}</td>
                  <td>{f.cupoMaximo}</td>
                  <td><EtiquetaEstado estado={f.estado} /></td>
                  <td>{f.pedidosPendientes}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => { setAviso(undefined); setEditando(f); }}>Editar</button>{' '}
                    <button type="button" className="boton boton-secundario boton-pequeno" onClick={() => cambiarEstado(f)}>
                      {f.estado === 'ACTIVA' ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** AD70 Entregas, cobertura y cupos. Soporte de HU-023 y HU-024 (RN-23, RN-24). */
export default function ConfiguracionEntregas() {
  const [cambio, setCambio] = useState<CambioEstado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState<string>();

  async function confirmar() {
    if (!cambio) return;
    setOcupado(true);
    setFalla(undefined);
    try {
      await cambio.ejecutar();
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
    } finally {
      setOcupado(false);
      setCambio(null);
    }
  }

  return (
    <PaginaPanel
      migas="Configuración / Entregas"
      titulo="Entregas, cobertura y cupos"
      descripcion="Zonas donde se entrega y franjas horarias que el cliente puede elegir al comprar."
      referencia="RF-023 · RF-024 · RN-23 · RN-24"
    >
      {falla && <Alerta tipo="error">{falla}</Alerta>}
      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', alignItems: 'start' }}>
        <Zonas pedirConfirmacion={setCambio} />
        <Franjas pedirConfirmacion={setCambio} />
      </div>
      <p className="texto-suave texto-pequeno" style={{ marginTop: '1.5rem' }}>
        Las fechas de alta demanda con cupos distintos (RN-25) y los días de operación aún no tienen tabla en la base de datos.
      </p>
      <Confirmacion
        abierto={cambio !== null}
        titulo={cambio?.titulo ?? ''}
        textoConfirmar="Confirmar"
        ocupado={ocupado}
        alConfirmar={confirmar}
        alCancelar={() => setCambio(null)}
      >
        <p className="texto-suave">{cambio?.texto}</p>
      </Confirmacion>
    </PaginaPanel>
  );
}
