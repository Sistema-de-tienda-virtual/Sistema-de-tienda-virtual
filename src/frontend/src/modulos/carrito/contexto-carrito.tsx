import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, ErrorApi } from '../../api/cliente';
import { useSesion } from '../../estado/sesion';
import type { Cart } from './tipos';
import './carrito.css';

function mensaje(error: unknown, respaldo: string) {
  return error instanceof ErrorApi && error.estado >= 400 && error.estado < 500
    ? error.message
    : respaldo;
}

function validaIncorporacion(
  datos: unknown,
  productoId: string,
  cantidad: number,
): datos is Cart {
  if (typeof datos !== 'object' || datos === null) return false;
  const carrito = datos as Partial<Cart>;
  const importe = (valor: unknown) =>
    typeof valor === 'string' && /^\d+\.\d{2}$/.test(valor);
  if (
    !Array.isArray(carrito.items) ||
    typeof carrito.puedeConfirmar !== 'boolean' ||
    !importe(carrito.subtotal) ||
    !importe(carrito.descuentoTotal) ||
    !importe(carrito.total)
  )
    return false;

  let cantidadTotal = 0;
  let confirmaProducto = false;
  for (const linea of carrito.items) {
    if (
      !linea ||
      typeof linea.id !== 'string' ||
      typeof linea.productoId !== 'string' ||
      typeof linea.nombre !== 'string' ||
      typeof linea.imagenUrl !== 'string' ||
      !Number.isSafeInteger(linea.cantidad) ||
      linea.cantidad < 1 ||
      !importe(linea.precioUnitario) ||
      !importe(linea.precioUnitarioVigente) ||
      !importe(linea.subtotalBruto) ||
      !importe(linea.descuento) ||
      !importe(linea.subtotalNeto)
    )
      return false;
    cantidadTotal += linea.cantidad;
    if (linea.productoId === productoId && linea.cantidad >= cantidad)
      confirmaProducto = true;
  }
  return (
    confirmaProducto &&
    Number.isSafeInteger(cantidadTotal) &&
    cantidadTotal === carrito.cantidadTotal
  );
}

type EstadoCarrito = {
  cart: Cart | null;
  loading: boolean;
  busy: boolean;
  loadError: string | null;
  refresh: () => Promise<void>;
  add: (productoId: string, cantidad: number) => Promise<Cart | null>;
  change: (id: string, cantidad: number) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

const Contexto = createContext<EstadoCarrito | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mutation = useRef(false);
  const revision = useRef(0);
  const activo = useRef(false);
  const lectura = useRef<Promise<Cart> | null>(null);

  const refresh = useCallback(async () => {
    if (!activo.current || mutation.current) return;
    const turno = ++revision.current;
    setLoadError(null);
    setLoading(true);
    const solicitud = (lectura.current ??= api.get<Cart>('/carrito'));
    try {
      const datos = await solicitud;
      if (revision.current === turno) setCart(datos);
    } catch (error) {
      if (revision.current === turno)
        setLoadError(mensaje(error, 'No se pudo consultar el carrito.'));
    } finally {
      if (lectura.current === solicitud) lectura.current = null;
      if (revision.current === turno) setLoading(false);
    }
  }, []);

  useLayoutEffect(() => {
    activo.current = true;
    void refresh();
    return () => {
      activo.current = false;
      revision.current++;
    };
  }, [refresh]);

  async function write(operacion: () => Promise<Cart>) {
    if (!activo.current || mutation.current) return null;
    mutation.current = true;
    lectura.current = null;
    const turno = ++revision.current;
    setLoading(false);
    setBusy(true);
    try {
      const datos = await operacion();
      if (revision.current !== turno) return null;
      setCart(datos);
      setLoadError(null);
      return datos;
    } catch (error) {
      if (revision.current !== turno) return null;
      throw new Error(
        mensaje(
          error,
          'No se pudo confirmar la operación. Consulta el carrito antes de reintentar.',
        ),
        { cause: error },
      );
    } finally {
      mutation.current = false;
      if (revision.current === turno) setBusy(false);
    }
  }

  return (
    <Contexto.Provider
      value={{
        cart,
        loading,
        busy,
        loadError,
        refresh,
        add: (productoId, cantidad) =>
          write(async () => {
            const datos = await api.post<unknown>('/carrito/items', {
              productoId,
              cantidad,
            });
            if (!validaIncorporacion(datos, productoId, cantidad)) {
              throw new Error('Respuesta de incorporación inválida');
            }
            return datos;
          }),
        change: async (id, cantidad) =>
          Boolean(
            await write(() =>
              api.put<Cart>('/carrito/items/' + encodeURIComponent(id), {
                cantidad,
              }),
            ),
          ),
        remove: async (id) =>
          Boolean(
            await write(() =>
              api.delete<Cart>('/carrito/items/' + encodeURIComponent(id)),
            ),
          ),
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function CarritoDeSesion({ children }: { children: ReactNode }) {
  const { sesion, rolActivo } = useSesion();
  const existente = useContext(Contexto);
  if (!sesion || rolActivo !== 'CLIENTE') return null;
  return existente ? (
    children
  ) : (
    <CartProvider key={sesion.token}>{children}</CartProvider>
  );
}

export function useOptionalCart() {
  return useContext(Contexto);
}

export function useCart() {
  const value = useOptionalCart();
  if (!value) throw new Error('La vista requiere el contexto de carrito.');
  return value;
}
