import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import LegalConsent from '../components/LegalConsent';
import { describePlan, formatPrice, FREE_ACCOUNT_DAYS } from '../config/plans';
import { useAuth } from '../context/useAuth';
import { useProducts } from '../context/useProducts';
import { startCheckout } from '../services/checkout';
import { readError } from '../services/readError';
import '../styles/Premium.scss';

const COMPARISON = [
  ['Hojas de vida', 'Una', 'Todas las que quieras'],
  ['Descargar en PDF', 'Puede pedir ver anuncios', 'Sin anuncios'],
  ['Compartir con un enlace', 'Sí', 'Sí'],
  ['Final del enlace', 'Un código, como cv-8f3a2c1b', 'El que elijas, como ana-ruiz'],
  ['Anuncios en tu página', 'Puede tener', 'Nunca'],
  ['Se borra', `Tras ${FREE_ACCOUNT_DAYS} días sin uso ni visitas`, 'No, mientras seas premium'],
] as const;

const OFFERS = [
  {
    product: 'pass',
    name: 'Pase de 30 días',
    detail: 'Un solo pago, sin renovación automática. Si compras otro antes de que termine, los días se suman.',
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
      <p>Crea una hoja de vida para cada oferta y descárgalas sin anuncios.</p>
      {user?.plan.isPremium && <p className="status-banner success">Tu plan: {describePlan(user.plan)}.</p>}

      <div className="premium-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Qué incluye</th>
              <th scope="col">Cuenta gratis</th>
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
                      <Link to="/register" className="button btn-primary">Crear cuenta para comprar</Link>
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
