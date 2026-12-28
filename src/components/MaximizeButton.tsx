import type { ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCompress, faExpand } from '@fortawesome/free-solid-svg-icons';

interface MaximizeButtonProps {
  sectionTitle: string;
  isMaximized: boolean;
  onToggle: () => void;
}

export default function MaximizeButton({ sectionTitle, isMaximized, onToggle }: MaximizeButtonProps): ReactElement {
  const action = isMaximized ? 'Restaurar' : 'Maximizar';

  return (
    <button
      type="button"
      className="btn-icon btn-maximize"
      onClick={onToggle}
      title={isMaximized ? 'Restaurar (Esc)' : 'Maximizar sección'}
      aria-label={`${action} ${sectionTitle}`}
    >
      <FontAwesomeIcon icon={isMaximized ? faCompress : faExpand} />
      {isMaximized && <span>Restaurar</span>}
    </button>
  );
}
