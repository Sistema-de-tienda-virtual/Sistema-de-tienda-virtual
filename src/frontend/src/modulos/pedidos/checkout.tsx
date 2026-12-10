import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorApi } from '../../api/cliente';
import { Alerta, Campo, CampoSelect, CampoTexto, Cargando, ErrorCarga, Vacio } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import { hoyIso } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { formatPrice } from '../catalogo/tarjeta-producto';
import { useCart } from '../carrito/contexto-carrito';
import { CartSummary } from '../carrito/resumen-carrito';
import { servicioPedidos, textoFranja, type Franja, type MetodoPago } from './servicio';
import './checkout.css';

const METODOS: { valor: MetodoPago; titulo: string; detalle: string }[] = [
  { valor: 'TARJETA', titulo: 'Tarjeta de crédito o débito', detalle: 'Pago simulado: no se piden datos de la tarjeta.' },
  { valor: 'TRANSFERENCIA', titulo: 'Transferencia (PSE)', detalle: 'Pago simulado: se aprueba al confirmar.' },
  { valor: 'CONTRAENTREGA', titulo: 'Pago contra entrega', detalle: 'Pagas cuando recibes el pedido.' },
];

const MAX_DEDICATORIA = 200;

type Formulario = {
  paraOtraPersona: boolean;
  nombreDestinatario: string;
  telefonoDestinatario: string;
  idZona: string;
  direccion: string;
  barrio: string;
  ciudad: string;
  referencia: string;
  fechaEntrega: string;
  idFranja: string;
  dedicatoria: string;
  metodoPago: MetodoPago | '';
};

const VACIO: Formulario = {
  paraOtraPersona: false,
  nombreDestinatario: '',
  telefonoDestinatario: '',
  idZona: '',
  direccion: '',
  barrio: '',
  ciudad: 'Neiva',
  referencia: '',
  fechaEntrega: hoyIso(),
  idFranja: '',
  dedicatoria: '',
  metodoPago: '',
};

function motivoFranja(franja: Franja) {
  if (franja.disponible) return `${franja.disponibles} ${franja.disponibles === 1 ? 'cupo' : 'cupos'}`;
  return franja.motivo === 'HORA_PASADA' ? 'ya empezó' : 'sin cupo';
}

/** Validación en el navegador; el servidor vuelve a validar todo. */
function validar(f: Formulario): Record<string, string> {
  const e: Record<string, string> = {};
  if (f.paraOtraPersona && !f.nombreDestinatario.trim()) e.nombreDestinatario = 'El nombre del destinatario es obligatorio.';
  if (!/^\+?[\d\s-]{7,20}$/.test(f.telefonoDestinatario.trim())) e.telefonoDestinatario = 'Escribe un teléfono válido (solo números, mínimo 7).';
  if (!f.idZona) e.idZona = 'Elige la zona de entrega.';
  if (!f.direccion.trim()) e.direccion = 'La dirección es obligatoria.';
  if (!f.barrio.trim()) e.barrio = 'El barrio es obligatorio.';
  if (!f.ciudad.trim()) e.ciudad = 'La ciudad es obligatoria.';
  if (!f.fechaEntrega) e.fechaEntrega = 'La fecha de entrega es obligatoria.';
  else if (f.fechaEntrega < hoyIso()) e.fechaEntrega = 'La fecha de entrega no puede ser anterior a hoy.';
  if (!f.idFranja) e.idFranja = 'Elige la franja de entrega.';
  if (!f.metodoPago) e.metodoPago = 'Elige el método de pago.';
  return e;
}

/**
 * R05 / C06 Finalizar pedido. HU-023 (destinatario y dirección con cobertura), HU-024
 * (fecha y franja con cupo), HU-025 (dedicatoria) y HU-026 (confirmar). El pago es simulado.
 */
export default function Checkout() {
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const { cart, loading, loadError, refresh } = useCart();
  const zonas = useCarga(() => servicioPedidos.listarZonas(), []);

  const [form, setForm] = useState<Formulario>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [franjas, setFranjas] = useState<Franja[] | null>(null);
  const [errorFranjas, setErrorFranjas] = useState('');

  useEffect(() => {
    if (!form.fechaEntrega || form.fechaEntrega < hoyIso()) {
      setFranjas([]);
      return;
    }
    let vigente = true;
    setFranjas(null);
    setErrorFranjas('');
    servicioPedidos
      .listarFranjas(form.fechaEntrega)
      .then((lista) => vigente && setFranjas(lista))
      .catch((e) => {
        if (!vigente) return;
        setFranjas([]);
        setErrorFranjas(e instanceof Error ? e.message : 'No fue posible cargar las franjas.');
      });
    return () => {
      vigente = false;
    };
  }, [form.fechaEntrega]);

  // Si la franja elegida deja de estar disponible para la nueva fecha, se limpia.
  useEffect(() => {
    if (!franjas || !form.idFranja) return;
    if (!franjas.some((f) => String(f.id) === form.idFranja && f.disponible)) {
      setForm((f) => ({ ...f, idFranja: '' }));
    }
  }, [franjas, form.idFranja]);

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrorGeneral('');
    if (errores[campo]) setErrores(({ [campo]: _quitado, ...resto }) => resto);
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;
    setErrorGeneral('');
    const encontrados = validar(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) {
      setErrorGeneral('Revisa los campos marcados.');
      return;
    }
    setEnviando(true);
    try {
      const pedido = await servicioPedidos.confirmar({
        paraOtraPersona: form.paraOtraPersona,
        nombreDestinatario: form.paraOtraPersona ? form.nombreDestinatario.trim() : undefined,
        telefonoDestinatario: form.telefonoDestinatario.trim(),
        idZona: Number(form.idZona),
        direccion: form.direccion.trim(),
        barrio: form.barrio.trim(),
        ciudad: form.ciudad.trim(),
        referencia: form.referencia.trim() || undefined,
        fechaEntrega: form.fechaEntrega,
        idFranja: Number(form.idFranja),
        dedicatoria: form.dedicatoria.trim() || undefined,
        metodoPago: form.metodoPago as MetodoPago,
      });
      await refresh().catch(() => undefined);
      navegar(`/checkout/confirmado/${pedido.id}`, { replace: true });
    } catch (e) {
      if (e instanceof ErrorApi) {
        const porCampo = e.porCampo();
        setErrores(porCampo);
        setErrorGeneral(e.message);
        // El carrito o los cupos pudieron cambiar mientras se llenaba el formulario.
        if (e.estado === 409 || e.estado === 422) await refresh().catch(() => undefined);
      } else {
        setErrorGeneral('No fue posible confirmar el pedido. Intenta de nuevo.');
      }
    } finally {
      setEnviando(false);
    }
  }

  if (loading && !cart) return <Cargando texto="Cargando tu carrito…" />;
  if (loadError || !cart) return <ErrorCarga mensaje={loadError ?? 'No fue posible cargar el carrito.'} alReintentar={refresh} />;
  if (!cart.items.length) {
    return (
      <div className="checkout">
        <Vacio titulo="Tu carrito está vacío">
          Agrega flores al carrito para finalizar un pedido. <Link to="/catalogo">Ver catálogo</Link>
        </Vacio>
      </div>
    );
  }

  const franjaElegida = franjas?.find((f) => String(f.id) === form.idFranja);

  return (
    <div className="checkout">
      <p className="checkout-volver">
        <Link className="back-link" to="/carrito">← Volver al carrito</Link>
      </p>
      <h1>Finalizar pedido</h1>
      <p className="texto-suave">Revisa los datos de entrega y confirma tu compra.</p>

      <form className="checkout-rejilla" onSubmit={enviar} noValidate>
        <div className="checkout-datos">
          <section className="tarjeta" aria-labelledby="titulo-destinatario">
            <h2 id="titulo-destinatario">¿Para quién es?</h2>
            <div className="checkout-opciones checkout-opciones--fila" role="radiogroup" aria-label="Destinatario">
              {[
                { valor: false, titulo: 'Para mí', detalle: usuario?.nombre ?? 'Tu cuenta' },
                { valor: true, titulo: 'Para otra persona', detalle: 'Es un regalo' },
              ].map((opcion) => (
                <label key={opcion.titulo} className={`checkout-opcion ${form.paraOtraPersona === opcion.valor ? 'checkout-opcion--activa' : ''}`}>
                  <input
                    type="radio"
                    name="paraOtraPersona"
                    checked={form.paraOtraPersona === opcion.valor}
                    onChange={() => cambiar('paraOtraPersona', opcion.valor)}
                  />
                  <span>
                    <strong>{opcion.titulo}</strong>
                    <small>{opcion.detalle}</small>
                  </span>
                </label>
              ))}
            </div>
            <div className="rejilla-form">
              {form.paraOtraPersona && (
                <Campo
                  etiqueta="Nombre del destinatario"
                  value={form.nombreDestinatario}
                  onChange={(e) => cambiar('nombreDestinatario', e.target.value)}
                  error={errores.nombreDestinatario}
                  maxLength={120}
                  placeholder="Ej. María Gómez"
                  autoComplete="off"
                />
              )}
              <Campo
                etiqueta="Teléfono de contacto"
                type="tel"
                value={form.telefonoDestinatario}
                onChange={(e) => cambiar('telefonoDestinatario', e.target.value)}
                error={errores.telefonoDestinatario}
                ayuda={form.paraOtraPersona ? 'De quien recibe el pedido.' : undefined}
                maxLength={20}
                placeholder="Ej. 310 123 4567"
                autoComplete="tel"
                inputMode="tel"
              />
            </div>
          </section>

          <section className="tarjeta" aria-labelledby="titulo-direccion">
            <h2 id="titulo-direccion">Dirección de entrega</h2>
            {zonas.cargando ? (
              <Cargando texto="Cargando zonas…" />
            ) : zonas.error ? (
              <ErrorCarga mensaje={zonas.error} alReintentar={zonas.recargar} />
            ) : !zonas.datos?.length ? (
              <Alerta tipo="aviso" titulo="Sin cobertura">Por ahora no hay zonas de entrega activas.</Alerta>
            ) : (
              <div className="rejilla-form">
                <CampoSelect
                  etiqueta="Zona"
                  value={form.idZona}
                  onChange={(e) => cambiar('idZona', e.target.value)}
                  error={errores.idZona}
                  ayuda="Solo entregamos en estas zonas."
                >
                  <option value="">Selecciona una zona</option>
                  {zonas.datos.map((z) => (
                    <option key={z.id} value={z.id}>{z.nombre}</option>
                  ))}
                </CampoSelect>
                <Campo
                  etiqueta="Ciudad"
                  value={form.ciudad}
                  onChange={(e) => cambiar('ciudad', e.target.value)}
                  error={errores.ciudad}
                  maxLength={100}
                  autoComplete="address-level2"
                />
                <Campo
                  className="ancho-completo"
                  etiqueta="Dirección"
                  value={form.direccion}
                  onChange={(e) => cambiar('direccion', e.target.value)}
                  error={errores.direccion}
                  maxLength={200}
                  placeholder="Ej. Calle 12 # 45-67"
                  autoComplete="street-address"
                />
                <Campo
                  etiqueta="Barrio"
                  value={form.barrio}
                  onChange={(e) => cambiar('barrio', e.target.value)}
                  error={errores.barrio}
                  maxLength={100}
                  placeholder="Ej. Altico"
                />
                <Campo
                  etiqueta="Referencia (opcional)"
                  value={form.referencia}
                  onChange={(e) => cambiar('referencia', e.target.value)}
                  error={errores.referencia}
                  maxLength={255}
                  placeholder="Ej. Casa esquinera, portón blanco"
                />
              </div>
            )}
          </section>

          <section className="tarjeta" aria-labelledby="titulo-cuando">
            <h2 id="titulo-cuando">Fecha y hora de entrega</h2>
            <div className="rejilla-form">
              <Campo
                etiqueta="Fecha de entrega"
                type="date"
                min={hoyIso()}
                value={form.fechaEntrega}
                onChange={(e) => cambiar('fechaEntrega', e.target.value)}
                error={errores.fechaEntrega}
              />
              <CampoSelect
                etiqueta="Franja horaria"
                value={form.idFranja}
                onChange={(e) => cambiar('idFranja', e.target.value)}
                error={errores.idFranja ?? (errorFranjas || undefined)}
                disabled={!franjas || !franjas.length}
                ayuda={
                  franjas === null
                    ? 'Cargando franjas…'
                    : !franjas.length && form.fechaEntrega
                      ? 'No hay franjas para esa fecha.'
                      : franjaElegida
                        ? `Quedan ${motivoFranja(franjaElegida)} en esta franja.`
                        : undefined
                }
              >
                <option value="">Selecciona una franja</option>
                {franjas?.map((f) => (
                  <option key={f.id} value={f.id} disabled={!f.disponible}>
                    {textoFranja(f)}
                    {f.disponible ? '' : ` (${motivoFranja(f)})`}
                  </option>
                ))}
              </CampoSelect>
            </div>
          </section>

          <section className="tarjeta" aria-labelledby="titulo-dedicatoria">
            <h2 id="titulo-dedicatoria">Mensaje para la tarjeta</h2>
            <CampoTexto
              etiqueta="Dedicatoria (opcional)"
              value={form.dedicatoria}
              onChange={(e) => cambiar('dedicatoria', e.target.value.slice(0, MAX_DEDICATORIA))}
              error={errores.dedicatoria}
              ayuda={`${form.dedicatoria.length} de ${MAX_DEDICATORIA} caracteres`}
              maxLength={MAX_DEDICATORIA}
              rows={4}
              placeholder="Escribe un mensaje especial…"
            />
          </section>
        </div>

        <aside className="checkout-lateral">
          <section className="tarjeta checkout-productos" aria-labelledby="titulo-productos">
            <h2 id="titulo-productos">Tu pedido</h2>
            <ul>
              {cart.items.map((linea) => (
                <li key={linea.id}>
                  <img src={linea.imagenUrl} alt="" width={56} height={56} loading="lazy" />
                  <span className="checkout-producto-nombre">
                    {linea.nombre}
                    <small>
                      {linea.cantidad} × {formatPrice(linea.precioUnitarioVigente)}
                    </small>
                  </span>
                  <span className="checkout-producto-precio">{formatPrice(linea.subtotalNeto)}</span>
                </li>
              ))}
            </ul>
          </section>

          <CartSummary cart={cart} titulo="Resumen del pedido">
            <fieldset className="checkout-pago">
              <legend>Método de pago</legend>
              <div className="checkout-opciones">
                {METODOS.map((m) => (
                  <label key={m.valor} className={`checkout-opcion ${form.metodoPago === m.valor ? 'checkout-opcion--activa' : ''}`}>
                    <input
                      type="radio"
                      name="metodoPago"
                      value={m.valor}
                      checked={form.metodoPago === m.valor}
                      onChange={() => cambiar('metodoPago', m.valor)}
                    />
                    <span>
                      <strong>{m.titulo}</strong>
                      <small>{m.detalle}</small>
                    </span>
                  </label>
                ))}
              </div>
              {errores.metodoPago && <span className="campo-error">{errores.metodoPago}</span>}
            </fieldset>

            {!cart.puedeConfirmar && (
              <Alerta tipo="aviso">
                Hay productos sin stock suficiente. <Link to="/carrito">Revisa el carrito</Link> antes de confirmar.
              </Alerta>
            )}
            {errorGeneral && (
              <div role="alert">
                <Alerta tipo="error">{errorGeneral}</Alerta>
              </div>
            )}
            <button className="boton boton-primario checkout-confirmar" type="submit" disabled={enviando || !cart.puedeConfirmar}>
              {enviando ? 'Confirmando…' : 'Confirmar pedido'}
            </button>
          </CartSummary>
        </aside>
      </form>
    </div>
  );
}
