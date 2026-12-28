import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCrown, faMugHot } from '@fortawesome/free-solid-svg-icons';
import '../styles/Footer.scss';

export default function Footer(): ReactElement {
  return (
    <footer className="app-footer no-print">
      <p>¿Te sirvió CVmaker?</p>
      <Link to="/cafe" className="button btn-secondary">
        <FontAwesomeIcon icon={faMugHot} />
        <span>Cómprame un café</span>
      </Link>
      <Link to="/premium" className="button btn-secondary">
        <FontAwesomeIcon icon={faCrown} />
        <span>Ver premium</span>
      </Link>
      <a href="terminos.html">Términos</a>
      <a href="privacidad.html">Privacidad</a>
    </footer>
  );
}
