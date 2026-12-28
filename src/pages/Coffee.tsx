import { useState, type ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMugHot } from '@fortawesome/free-solid-svg-icons';
import { env } from '../config/env';
import { formatPrice } from '../config/plans';
import { useProducts } from '../context/useProducts';
import { startCheckout } from '../services/checkout';
import { readError } from '../services/readError';
import '../styles/Premium.scss';

export default function CoffeePage(): ReactElement {
  const { products, hasFailed } = useProducts();
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async (amount: number): Promise<void> => {
    setIsPaying(true);
    setError(null);
    try {
      await startCheckout({ product: 'coffee', amount });
    } catch (err) {
      setError(readError(err));
      setIsPaying(false);
    }
  };

  const isLoading = products === null && !hasFailed;
  const canPayHere = products?.isAvailable === true;

  return (
    <section className="coffee-page">
      <FontAwesomeIcon icon={faMugHot} className="coffee-icon" />
      <h2>Cómprame un café</h2>
      <p>
        Si CVmaker te ayudó con tu hoja de vida, un café ayuda a pagar el servidor. Es voluntario y no cambia tu
        cuenta.
      </p>

      {error && <p className="status-banner error" role="alert">{error}</p>}
      {isLoading && <p role="status">Cargando opciones...</p>}

      {canPayHere && (
        <div>
          <h3>Desde Colombia</h3>
          <p>Con los medios de pago de Wompi, como tarjeta o PSE.</p>
          <div className="coffee-options">
            {products.coffee.map((amount) => (
              <button
                key={amount}
                type="button"
                className="btn-primary"
                disabled={isPaying}
                onClick={() => { void handlePay(amount); }}
              >
                {formatPrice(amount)}
              </button>
            ))}
          </div>
        </div>
      )}
      {env.paypalUrl && (
        <div>
          <h3>Desde cualquier país</h3>
          <a className="button btn-secondary" href={env.paypalUrl} target="_blank" rel="noreferrer">
            Donar con PayPal
          </a>
        </div>
      )}
      {!isLoading && !canPayHere && !env.paypalUrl && <p>Las donaciones no están disponibles por ahora.</p>}
    </section>
  );
}
