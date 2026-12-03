import { useEffect, useState } from 'react';
import { api, ErrorApi } from '../../api/cliente';

export type Result<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error' | 'not-found' };

export function useCatalogQuery<T>(path: string) {
  const [state, setState] = useState<{
    path: string;
    result: Result<T>;
    lastData?: T;
  }>({
    path,
    result: { status: 'loading' },
  });
  if (state.path !== path)
    setState({ ...state, path, result: { status: 'loading' } });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let vigente = true;
    api.get<T>(path).then(
      (data) => {
        if (vigente)
          setState({
            path,
            result: { status: 'success', data },
            lastData: data,
          });
      },
      (error: unknown) => {
        if (vigente)
          setState((actual) => ({
            ...actual,
            path,
            result: {
              status:
                error instanceof ErrorApi && error.estado === 404
                  ? 'not-found'
                  : 'error',
            },
          }));
      },
    );
    return () => {
      vigente = false;
    };
  }, [path, attempt]);

  return {
    result:
      state.path === path ? state.result : ({ status: 'loading' } as const),
    lastData: state.lastData,
    retry() {
      setState({ ...state, result: { status: 'loading' } });
      setAttempt((value) => value + 1);
    },
  };
}
