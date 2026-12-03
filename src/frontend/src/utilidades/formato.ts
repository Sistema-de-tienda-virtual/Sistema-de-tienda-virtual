const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const fechaLarga = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

/** 120000 → "$ 120.000" */
export function formatoPesos(valor: number): string {
  return pesos.format(valor);
}

/** "2026-10-21" o "2026-10-21 08:30:00" → "21 oct 2026" */
export function formatoFecha(valor: string | Date): string {
  const fecha = typeof valor === 'string' ? new Date(valor.length === 10 ? `${valor}T00:00:00` : valor.replace(' ', 'T')) : valor;
  return Number.isNaN(fecha.getTime()) ? String(valor) : fechaLarga.format(fecha).replace('.', '');
}

/** Fecha de hoy en formato YYYY-MM-DD, para inputs type="date". */
export function hoyIso(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}
