import { useEffect, useId, useState, type FormEvent } from 'react';
import { Campo, CampoSelect } from '../../componentes';
import type { Label } from './tipos';

const formatoImporte = /^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/;

export function normalizarImporte(valor: string): string | null {
  const texto = valor.trim();
  if (!texto) return '';
  const coincidencia = formatoImporte.exec(texto);
  if (!coincidencia) return null;
  const [entero, decimal = ''] = texto.split('.');
  return `${entero}.${decimal.padEnd(2, '0')}`;
}

function enCentavos(valor: string): bigint {
  const [entero, decimal] = valor.split('.');
  return BigInt(entero) * 100n + BigInt(decimal);
}

export function leerRangoPrecio(params: URLSearchParams) {
  const minimos = params.getAll('precioMin');
  const maximos = params.getAll('precioMax');
  const minimoOriginal = minimos[0] ?? '';
  const maximoOriginal = maximos[0] ?? '';
  let error: string | undefined;

  if (minimos.length > 1 || maximos.length > 1) {
    error = 'Cada límite de precio puede aparecer una sola vez.';
  }

  const precioMin = minimos.length === 1 ? normalizarImporte(minimoOriginal) : '';
  const precioMax = maximos.length === 1 ? normalizarImporte(maximoOriginal) : '';
  if (
    !error &&
    ((minimos.length === 1 && !precioMin) ||
      (maximos.length === 1 && !precioMax))
  ) {
    error = 'Introduce importes COP válidos con hasta 2 decimales.';
  }
  if (
    !error &&
    precioMin &&
    precioMax &&
    enCentavos(precioMin) > enCentavos(precioMax)
  ) {
    error = 'El precio mínimo no puede superar al precio máximo.';
  }

  return {
    minimo: error ? minimoOriginal : (precioMin ?? ''),
    maximo: error ? maximoOriginal : (precioMax ?? ''),
    error,
  };
}

function pesosParaDeslizador(valor: string): number {
  const normalizado = normalizarImporte(valor);
  if (!normalizado) return 0;
  const pesos = Number(normalizado.split('.')[0]);
  return Number.isSafeInteger(pesos) ? pesos : 0;
}

export function PriceRangeFilter({
  minimum,
  maximum,
  disabled,
  customer,
  urlError,
  onApply,
}: {
  minimum: string;
  maximum: string;
  disabled: boolean;
  customer: boolean;
  urlError?: string;
  onApply: (minimum: string, maximum: string) => void;
}) {
  const [minimo, setMinimo] = useState(minimum);
  const [maximo, setMaximo] = useState(maximum);
  const [errorLocal, setErrorLocal] = useState('');
  const errorId = useId();

  useEffect(() => {
    setMinimo(minimum);
    setMaximo(maximum);
    setErrorLocal('');
  }, [minimum, maximum, urlError]);

  const limiteDeslizador = Math.max(
    200000,
    pesosParaDeslizador(minimo),
    pesosParaDeslizador(maximo),
  );
  const valorMinimoDeslizador = Math.min(
    pesosParaDeslizador(minimo),
    limiteDeslizador,
  );
  const valorMaximoDeslizador = maximo
    ? Math.min(pesosParaDeslizador(maximo), limiteDeslizador)
    : limiteDeslizador;
  const error = errorLocal || urlError || '';

  function aplicar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const precioMin = normalizarImporte(minimo);
    const precioMax = normalizarImporte(maximo);
    if (precioMin === null || precioMax === null) {
      setErrorLocal('Introduce importes COP válidos con hasta 2 decimales.');
      return;
    }
    if (
      precioMin &&
      precioMax &&
      enCentavos(precioMin) > enCentavos(precioMax)
    ) {
      setErrorLocal('El precio mínimo no puede superar al precio máximo.');
      return;
    }
    setErrorLocal('');
    onApply(precioMin, precioMax);
  }

  return (
    <form
      className={`catalogo-precio-rango ${customer ? 'catalogo-precio-rango--cliente' : 'catalogo-precio-rango--visitante'}`}
      onSubmit={aplicar}
      noValidate
    >
      <h3>Precio</h3>
      {customer && (
        <div
          className="catalogo-precio-rango__deslizadores"
          aria-label="Rango de precio aproximado en pesos"
        >
          <label>
            <span className="solo-lectores">Precio mínimo aproximado</span>
            <input
              type="range"
              min="0"
              max={limiteDeslizador}
              step="1000"
              value={valorMinimoDeslizador}
              disabled={disabled}
              onChange={(event) =>
                setMinimo(String(event.currentTarget.value))
              }
            />
          </label>
          <label>
            <span className="solo-lectores">Precio máximo aproximado</span>
            <input
              type="range"
              min="0"
              max={limiteDeslizador}
              step="1000"
              value={valorMaximoDeslizador}
              disabled={disabled}
              onChange={(event) =>
                setMaximo(String(event.currentTarget.value))
              }
            />
          </label>
        </div>
      )}
      <div className="catalogo-precio-rango__campos">
        <Campo
          etiqueta="Precio mínimo COP"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={minimo}
          disabled={disabled}
          placeholder="Ej. 25000.00"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setMinimo(event.currentTarget.value)}
        />
        <Campo
          etiqueta="Precio máximo COP"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={maximo}
          disabled={disabled}
          placeholder="Ej. 65000.00"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setMaximo(event.currentTarget.value)}
        />
      </div>
      {error && (
        <p id={errorId} className="catalogo-precio-rango__error" role="alert">
          {error}
        </p>
      )}
      <div className="catalogo-precio-rango__acciones">
        <button type="submit" className="boton boton-primario" disabled={disabled}>
          Aplicar filtros
        </button>
        <button
          type="button"
          className="boton boton-secundario"
          disabled={disabled || (!minimum && !maximum)}
          onClick={() => {
            setMinimo('');
            setMaximo('');
            setErrorLocal('');
            onApply('', '');
          }}
        >
          Limpiar precio
        </button>
      </div>
    </form>
  );
}

export function FilterRadioGroup({
  name,
  label,
  all,
  value,
  items,
  onChange,
  disabled,
}: {
  name: string;
  label: string;
  all: string;
  value: string;
  items: Label[];
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const options =
    value && !items.some((item) => item.id === value)
      ? [{ id: value, nombre: 'Selección actual' }, ...items]
      : items;

  return (
    <fieldset className="catalog-filter-group" disabled={disabled}>
      <legend>{label}</legend>
      <label className="catalog-filter-option">
        <input
          type="radio"
          name={name}
          value=""
          checked={!value}
          onChange={() => onChange('')}
        />
        <span aria-hidden="true" className="catalog-filter-indicator" />
        <span>{all}</span>
      </label>
      {options.map((item) => (
        <label className="catalog-filter-option" key={item.id}>
          <input
            type="radio"
            name={name}
            value={item.id}
            checked={value === item.id}
            onChange={() => onChange(item.id)}
          />
          <span aria-hidden="true" className="catalog-filter-indicator" />
          <span>{item.nombre}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function FilterSelect({
  label,
  all,
  value,
  items,
  onChange,
  disabled,
}: {
  label: string;
  all: string;
  value: string;
  items: Label[];
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <CampoSelect
      etiqueta={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{all}</option>
      {value && !items.some((item) => item.id === value) && (
        <option value={value}>Selección actual</option>
      )}
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.nombre}
        </option>
      ))}
    </CampoSelect>
  );
}
