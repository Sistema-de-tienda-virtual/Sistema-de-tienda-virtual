import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const LIMITE_BUSQUEDA = 150;

/**
 * Texto de búsqueda que se escribe en un campo y se lleva al parámetro
 * `busqueda` de la URL después de una pausa.
 *
 * El campo conserva lo que el usuario escribe: cuando la URL cambia porque
 * este mismo campo la actualizó, no se reemplaza el texto (así no se pierden
 * las letras escritas mientras tanto ni el espacio entre palabras). Solo se
 * reemplaza cuando la búsqueda cambia desde afuera, por ejemplo con el botón
 * atrás o con "Limpiar".
 */
export function useBusquedaUrl({
  activa,
  retraso = 300,
}: {
  activa: boolean;
  retraso?: number;
}) {
  const [params, setParams] = useSearchParams();
  const enUrl = params.get('busqueda') ?? '';
  const [borrador, setBorrador] = useState({
    origen: enUrl,
    valor: enUrl,
    enviado: enUrl,
  });

  let valor = borrador.valor;
  if (borrador.origen !== enUrl) {
    const propio = enUrl === borrador.enviado;
    valor = propio ? borrador.valor : enUrl;
    setBorrador({ origen: enUrl, valor, enviado: enUrl });
  }

  const normalizado = valor.trim();
  const demasiadoLarga = [...normalizado].length > LIMITE_BUSQUEDA;

  useEffect(() => {
    if (!activa || normalizado === enUrl || demasiadoLarga) return;
    const temporizador = window.setTimeout(() => {
      setBorrador((actual) => ({ ...actual, enviado: normalizado }));
      setParams(
        (actuales) => {
          const siguientes = new URLSearchParams(actuales);
          siguientes.delete('pagina');
          if (normalizado) siguientes.set('busqueda', normalizado);
          else siguientes.delete('busqueda');
          return siguientes;
        },
        { replace: true },
      );
    }, retraso);
    return () => window.clearTimeout(temporizador);
  }, [activa, demasiadoLarga, enUrl, normalizado, retraso, setParams]);

  return {
    valor,
    normalizado,
    demasiadoLarga,
    escribir(texto: string) {
      setBorrador((actual) => ({ ...actual, valor: texto }));
    },
    vaciar() {
      setBorrador({ origen: '', valor: '', enviado: '' });
    },
  };
}
