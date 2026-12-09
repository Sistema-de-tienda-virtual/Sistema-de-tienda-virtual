let pendiente: { destino: string; entrada: number; vence: number } | undefined;

export function recordarRetornoVisitante(destino: string) {
  const entrada = window.history.state?.idx;
  if (
    !Number.isInteger(entrada) ||
    !/^\/producto\/[1-9]\d*(?:\?|$)/.test(destino)
  )
    return;

  // El enlace de V03 agrega una entrada y el ingreso reemplaza esa entrada.
  pendiente = {
    destino,
    entrada: entrada + 1,
    vence: Date.now() + 15 * 60_000,
  };
}

export function consumirRetornoVisitante(pathname: string, esCliente: boolean) {
  const retorno = pendiente;
  if (!retorno) return;
  if (
    retorno.entrada !== window.history.state?.idx ||
    retorno.vence < Date.now()
  ) {
    pendiente = undefined;
    return;
  }

  // Conserva el retorno si el detalle se monta antes que la redireccion a Inicio.
  if (!esCliente || pathname !== '/') return;
  pendiente = undefined;
  return retorno.destino;
}
