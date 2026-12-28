import { useId, type ReactElement } from 'react';
import { LANGUAGE_LEVEL_OPTIONS, LANGUAGE_NAMES, matchLanguageLevel } from '../config/languages';

interface LanguageValue {
  language: string;
  proficiency: string;
}

interface LanguageFieldsProps {
  value: LanguageValue;
  onChange: (value: LanguageValue) => void;
}

export default function LanguageFields({ value, onChange }: LanguageFieldsProps): ReactElement {
  const id = useId();
  const { language, proficiency } = value;
  const level = matchLanguageLevel(proficiency);

  return (
    <div className="form-row">
      <div className="form-group">
        <label htmlFor={`${id}-language`}>Idioma</label>
        <input
          id={`${id}-language`}
          type="text"
          list={`${id}-names`}
          autoComplete="off"
          placeholder="Elige o escribe un idioma"
          value={language}
          onChange={(e) => onChange({ language: e.target.value, proficiency })}
        />
        <datalist id={`${id}-names`}>
          {LANGUAGE_NAMES.map((name) => <option key={name} value={name} />)}
        </datalist>
      </div>
      <div className="form-group">
        <label htmlFor={`${id}-level`}>Nivel</label>
        <select
          id={`${id}-level`}
          value={level ?? proficiency}
          onChange={(e) => onChange({ language, proficiency: e.target.value })}
        >
          <option value="">Sin indicar</option>
          {LANGUAGE_LEVEL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
          {proficiency && !level && <option value={proficiency}>{proficiency}</option>}
        </select>
      </div>
    </div>
  );
}
