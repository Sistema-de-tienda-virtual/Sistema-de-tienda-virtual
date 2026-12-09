/**
 * Componentes comunes de la interfaz. Se usan en todos los módulos para que
 * los formularios, mensajes y confirmaciones se vean igual en todo el sistema.
 */
import { useEffect, useId, useRef, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import { Icono } from './iconos';

export { Icono, type NombreIcono } from './iconos';

// ---------------------------------------------------------------------------
// Campos de formulario
// ---------------------------------------------------------------------------

interface PropsCampoBase {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  className?: string;
}

export function Campo({ etiqueta, error, ayuda, className = '', ...props }: PropsCampoBase & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const esContrasena = props.type === 'password';
  const entrada = (
    <input
      id={id}
      aria-invalid={!!error}
      aria-describedby={error || ayuda ? `${id}-nota` : undefined}
      {...props}
      type={esContrasena && visible ? 'text' : props.type}
    />
  );
  return (
    <div className={`campo ${error ? 'campo-con-error' : ''} ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {esContrasena ? (
        <div className="campo-contrasena">
          {entrada}
          <button
            type="button"
            className="campo-contrasena-ojo"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
            aria-controls={id}
          >
            <Icono nombre={visible ? 'ojo-tachado' : 'ojo'} tamano={20} />
          </button>
        </div>
      ) : (
        entrada
      )}
      {error ? (
        <span id={`${id}-nota`} className="campo-error">{error}</span>
      ) : ayuda ? (
        <span id={`${id}-nota`} className="campo-ayuda">{ayuda}</span>
      ) : null}
    </div>
  );
}

export function CampoSelect({ etiqueta, error, ayuda, className = '', children, ...props }: PropsCampoBase & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={`campo ${error ? 'campo-con-error' : ''} ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      <select id={id} aria-invalid={!!error} {...props}>{children}</select>
      {error ? <span className="campo-error">{error}</span> : ayuda ? <span className="campo-ayuda">{ayuda}</span> : null}
    </div>
  );
}

export function CampoTexto({ etiqueta, error, ayuda, className = '', ...props }: PropsCampoBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={`campo ${error ? 'campo-con-error' : ''} ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      <textarea id={id} aria-invalid={!!error} {...props} />
      {error ? <span className="campo-error">{error}</span> : ayuda ? <span className="campo-ayuda">{ayuda}</span> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mensajes (C12, AD83, AD84)
// ---------------------------------------------------------------------------

type TipoAlerta = 'error' | 'exito' | 'aviso' | 'info';

export function Alerta({ tipo = 'info', titulo, children }: { tipo?: TipoAlerta; titulo?: string; children?: ReactNode }) {
  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <div>
        {titulo && <strong>{titulo}</strong>}
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return <div className="cargando" role="status">{texto}</div>;
}

/** AD83: error al cargar información, con opción de reintentar. */
export function ErrorCarga({ mensaje, alReintentar }: { mensaje: string; alReintentar?: () => void }) {
  return (
    <div className="tarjeta vacio">
      <div className="icono-circulo"><Icono nombre="alerta" tamano={32} /></div>
      <h3>No pudimos cargar la información</h3>
      <p>{mensaje}</p>
      {alReintentar && (
        <button type="button" className="boton boton-secundario" onClick={alReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="vacio">
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Confirmación (AD25, AD53, AD81)
// ---------------------------------------------------------------------------

interface PropsConfirmacion {
  abierto: boolean;
  titulo: string;
  children?: ReactNode;
  textoConfirmar?: string;
  peligro?: boolean;
  ocupado?: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
}

export function Confirmacion({ abierto, titulo, children, textoConfirmar = 'Confirmar', peligro, ocupado, alConfirmar, alCancelar }: PropsConfirmacion) {
  const botonCancelar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    if (!abierto) return;
    botonCancelar.current?.focus();
    const alTeclado = (e: KeyboardEvent) => e.key === 'Escape' && alCancelar();
    window.addEventListener('keydown', alTeclado);
    return () => window.removeEventListener('keydown', alTeclado);
  }, [abierto, alCancelar]);

  if (!abierto) return null;
  return (
    <div className="modal-fondo" onClick={alCancelar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={idTitulo} onClick={(e) => e.stopPropagation()}>
        <h2 id={idTitulo}>{titulo}</h2>
        {children}
        <div className="modal-acciones">
          <button ref={botonCancelar} type="button" className="boton boton-secundario" onClick={alCancelar} disabled={ocupado}>
            Cancelar
          </button>
          <button type="button" className={`boton ${peligro ? 'boton-peligro' : 'boton-primario'}`} onClick={alConfirmar} disabled={ocupado}>
            {ocupado ? 'Procesando…' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Otros
// ---------------------------------------------------------------------------

export function EtiquetaEstado({ estado }: { estado: string }) {
  const clase =
    ['ACTIVO', 'ACTIVA'].includes(estado) ? 'estado-activo'
    : ['INACTIVO', 'INACTIVA', 'DESACTIVADO'].includes(estado) ? 'estado-inactivo'
    : ['BLOQUEADO', 'AGOTADO'].includes(estado) ? 'estado-aviso'
    : 'estado-neutro';
  const texto = estado.charAt(0) + estado.slice(1).toLowerCase().replace(/_/g, ' ');
  return <span className={`estado ${clase}`}>{texto}</span>;
}

export function Logo({ a = '/', sub = 'Floristería' }: { a?: string; sub?: string }) {
  return (
    <Link to={a} className="logo" aria-label="Aroma de Rosas, inicio">
      <span className="logo-nombre">Aroma de Rosas</span>
      <span className="logo-sub">{sub}</span>
    </Link>
  );
}

/** Pantalla provisional para los módulos que todavía no se construyen. */
export function EnConstruccion({ modulo, pantallas, historias }: { modulo: string; pantallas?: string; historias?: string }) {
  return (
    <div className="tarjeta vacio">
      <div className="icono-circulo"><Icono nombre="flor" tamano={32} /></div>
      <h2>{modulo}</h2>
      <p>Este módulo está en construcción.</p>
      {pantallas && <p className="texto-pequeno">Pantallas del prototipo: {pantallas}</p>}
      {historias && <p className="texto-pequeno">Historias: {historias}</p>}
    </div>
  );
}
