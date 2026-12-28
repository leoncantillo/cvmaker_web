import { useId, type ReactElement } from 'react';
import { toWebUrl } from '../config/links';

interface CredentialUrlFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export default function CredentialUrlField({ value, onChange }: CredentialUrlFieldProps): ReactElement {
  const id = useId();
  const isInvalid = value.trim() !== '' && toWebUrl(value) === null;

  return (
    <div className="form-group">
      <label htmlFor={id}>Enlace del certificado (opcional)</label>
      <input
        id={id}
        type="url"
        inputMode="url"
        placeholder="https://..."
        value={value}
        aria-invalid={isInvalid}
        aria-describedby={`${id}-hint`}
        onChange={(e) => onChange(e.target.value)}
      />
      <small id={`${id}-hint`} className={isInvalid ? 'form-hint invalid' : 'form-hint'}>
        {isInvalid
          ? 'Escribe una dirección web completa, por ejemplo https://ejemplo.com/certificado'
          : 'Se ve en pantalla, pero no al imprimir ni en el PDF.'}
      </small>
    </div>
  );
}
