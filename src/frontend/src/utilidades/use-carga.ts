import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { ErrorApi } from '../api/cliente';

/**
 * Carga datos de la API y expone { datos, cargando, error, recargar }.
 *
 *   const { datos, cargando, error, recargar } = useCarga(() => api.get<X[]>('/ruta'), []);
 */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: DependencyList) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);
    cargar()
      .then((resultado) => vigente && setDatos(resultado))
      .catch((e: unknown) => vigente && setError(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.'))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { datos, cargando, error, recargar, setDatos };
}
