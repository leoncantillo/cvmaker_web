import { useState, type ChangeEvent, type ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faPlus, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import type { CVPersonalInfo, ProfileLink } from '../services/api/types';
import { compressPhoto } from '../services/compressPhoto';

interface PersonalExtrasProps {
  value: CVPersonalInfo;
  /** Accounts change their photo in the profile. */
  canEditPhoto: boolean;
  onChange: (changes: Partial<CVPersonalInfo>) => void;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read the photo'));
    reader.readAsDataURL(file);
  });
}

export default function PersonalExtras({ value, canEditPhoto, onChange }: PersonalExtrasProps): ReactElement {
  const [photoError, setPhotoError] = useState<string | null>(null);
  const links = value.links ?? [];

  const updateLink = (index: number, changes: Partial<ProfileLink>): void => {
    onChange({ links: links.map((link, i) => (i === index ? { ...link, ...changes } : link)) });
  };

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      onChange({ photoUrl: await readAsDataUrl(await compressPhoto(file)) });
    } catch {
      setPhotoError('No se pudo leer la imagen. Prueba con otra.');
    } finally {
      input.value = '';
    }
  };

  return (
    <>
      {canEditPhoto && (
        <div className="form-group">
          <span className="personal-extra-label">Foto (opcional)</span>
          <div className="personal-photo">
            {value.photoUrl && <img src={value.photoUrl} alt="Tu foto" />}
            <label className="button btn-secondary btn-sm">
              <FontAwesomeIcon icon={faCamera} />
              <span>{value.photoUrl ? 'Cambiar foto' : 'Añadir foto'}</span>
              <input
                type="file"
                className="visually-hidden"
                accept="image/png,image/jpeg"
                onChange={(e) => { void handlePhoto(e); }}
              />
            </label>
            {value.photoUrl && (
              <button type="button" className="btn-secondary btn-sm" onClick={() => onChange({ photoUrl: null })}>
                Quitar
              </button>
            )}
          </div>
          {photoError && <p className="status-banner error" role="alert">{photoError}</p>}
        </div>
      )}

      <div className="form-group">
        <span className="personal-extra-label">Enlaces (LinkedIn, portafolio...)</span>
        {links.map((link, index) => (
          <div key={index} className="personal-link">
            <input
              type="text"
              placeholder="LinkedIn"
              aria-label={`Nombre del enlace ${index + 1}`}
              value={link.label}
              onChange={(e) => updateLink(index, { label: e.target.value })}
            />
            <input
              type="url"
              placeholder="https://linkedin.com/in/..."
              aria-label={`Dirección del enlace ${index + 1}`}
              value={link.url}
              onChange={(e) => updateLink(index, { url: e.target.value })}
            />
            <button
              type="button"
              className="btn-remove-compact"
              aria-label={`Eliminar enlace ${index + 1}`}
              onClick={() => onChange({ links: links.filter((_, i) => i !== index) })}
            >
              <FontAwesomeIcon icon={faTrashCan} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => onChange({ links: [...links, { label: '', url: '' }] })}
        >
          <FontAwesomeIcon icon={faPlus} />
          <span>Añadir enlace</span>
        </button>
      </div>
    </>
  );
}
