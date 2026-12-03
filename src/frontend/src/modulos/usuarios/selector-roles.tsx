import { useId } from 'react';
import { NOMBRE_ROL } from '../../estado/tipos';
import { ROLES_PERSONAL, type RolPersonal } from './servicio';

/** Casillas de roles del personal (AD51, AD52). Una cuenta puede tener varios (RN-G6). */
export function SelectorRoles({ valor, alCambiar, error }: { valor: RolPersonal[]; alCambiar: (roles: RolPersonal[]) => void; error?: string }) {
  const id = useId();
  const alternar = (rol: RolPersonal) =>
    alCambiar(valor.includes(rol) ? valor.filter((r) => r !== rol) : [...valor, rol]);
  return (
    <fieldset className={`campo ${error ? 'campo-con-error' : ''}`} style={{ border: 'none', padding: 0 }} aria-describedby={error ? id : undefined}>
      <legend className="etiqueta" style={{ marginBottom: '0.5rem' }}>Roles *</legend>
      <div className="casillas">
        {ROLES_PERSONAL.map((rol) => (
          <label key={rol} className="casilla">
            <input type="checkbox" checked={valor.includes(rol)} onChange={() => alternar(rol)} />
            {NOMBRE_ROL[rol]}
          </label>
        ))}
      </div>
      {error && <span id={id} className="campo-error">{error}</span>}
    </fieldset>
  );
}
