import { useId, type ReactElement } from 'react';

interface LegalConsentProps {
  isAccepted: boolean;
  onChange: (isAccepted: boolean) => void;
}

/** Outside the app: they are separate pages, so they open in another tab and nothing typed is lost. */
export default function LegalConsent({ isAccepted, onChange }: LegalConsentProps): ReactElement {
  const id = useId();
  return (
    <div className="legal-consent">
      <input id={id} type="checkbox" required checked={isAccepted} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id}>
        Acepto los <a href="terminos.html" target="_blank">términos de uso</a> y el tratamiento de mis datos según la{' '}
        <a href="privacidad.html" target="_blank">política de privacidad</a>
      </label>
    </div>
  );
}
