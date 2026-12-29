import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import LegalConsent from '../components/LegalConsent';
import { DAYS_WITHOUT_PREMIUM, describePlan, formatPrice, MAX_CVS } from '../config/plans';
import { useAuth } from '../context/useAuth';
import { useProducts } from '../context/useProducts';
import { startCheckout } from '../services/checkout';
import { GUEST_CV_DAYS } from '../services/guestCv';
import { readError } from '../services/readError';
import '../styles/Premium.scss';

const COMPARISON = [
  ['Hojas de vida', 'Una', `Hasta ${MAX_CVS}`],
  ['Dónde se guardan', 'Solo en tu navegador', 'En tu cuenta, para abrirlas en cualquier equipo'],
  ['Enlace personal para compartir', 'No', 'Sí, con el final que elijas, como ana-ruiz'],
  ['Descargar en PDF', 'Puede pedir ver anuncios', 'Sin anuncios'],
  ['Se borra', `Tras ${GUEST_CV_DAYS} días sin abrir CVmaker`, 'No, mientras seas premium'],
] as const;

const OFFERS = [
  {
    product: 'pass',
    name: 'Pase de 30 días',
    detail: 'Un solo pago, sin renovación automática. Si compras otro antes de que termine, los días se suman. ' +
      `Al terminar, tu enlace deja de funcionar y tu cuenta se borra a los ${DAYS_WITHOUT_PREMIUM} días.`,
  },
  {
    product: 'lifetime',
    name: 'De por vida',
    detail: 'Un solo pago. El acceso dura mientras CVmaker siga funcionando.',
  },
] as const;

export default function PremiumPage(): ReactElement {
  const { user } = useAuth();
  const { products, hasFailed } = useProducts();
  const [isPaying, setIsPaying] = useState(false);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBuy = async (product: 'pass' | 'lifetime'): Promise<void> => {
    setIsPaying(true);
    setError(null);
    try {
      await startCheckout({ product });
    } catch (err) {
      setError(readError(err));
      setIsPaying(false);
    }
  };

  return (
    <section className="premium-page">
      <h2>CVmaker Premium</h2>
      <p>Guarda tus hojas de vida en tu cuenta y compártelas con tu enlace personal.</p>
      {user?.plan.isPremium && <p className="status-banner success">Tu plan: {describePlan(user.plan)}.</p>}

      <div className="premium-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Qué incluye</th>
              <th scope="col">Sin cuenta</th>
              <th scope="col">Premium</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map(([feature, free, premium]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                <td>{free}</td>
                <td>{premium}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p className="status-banner error" role="alert">{error}</p>}
      {!user?.plan.isLifetime && (
        <>
          {products === null && !hasFailed && <p role="status">Cargando precios...</p>}
          {hasFailed && <p className="status-banner error">No se pudieron cargar los precios. Vuelve a abrir la página.</p>}
          {products?.isAvailable === false && <p className="status-banner warning">Premium estará a la venta pronto.</p>}
          {products?.isAvailable && (
            <>
              {user && <LegalConsent isAccepted={hasAccepted} onChange={setHasAccepted} />}
              <div className="premium-offers">
                {OFFERS.map(({ product, name, detail }) => (
                  <article key={product} className="premium-offer">
                    <h3>{name}</h3>
                    <p className="premium-price">{formatPrice(products.prices[product])}</p>
                    <p>{detail}</p>
                    {user ? (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={isPaying || !hasAccepted}
                        aria-label={`Comprar ${name}`}
                        onClick={() => { void handleBuy(product); }}
                      >
                        {isPaying ? 'Abriendo el pago...' : 'Comprar'}
                      </button>
                    ) : (
                      <Link to="/register" className="btn-primary">Crear cuenta para comprar</Link>
                    )}
                  </article>
                ))}
              </div>
              <p>
                Pagas en la página de Wompi, con tarjeta, PSE u otros medios. CVmaker no recibe los datos de tu tarjeta.{!user && <> ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>.</>}
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
