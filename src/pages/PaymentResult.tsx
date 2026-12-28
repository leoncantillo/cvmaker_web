import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { ApiError, apiClient } from '../services/api/client';
import type { PaymentStatusResponse, Product } from '../services/api/types';
import { readLastPayment } from '../services/checkout';
import { readError } from '../services/readError';
import '../styles/Premium.scss';

const CHECK_EVERY_MS = 3000;
const MAX_CHECKS = 20;

const THANKS: Record<Product, string> = {
  download: 'Ya puedes abrir tu PDF, las veces que quieras durante 24 horas.',
  pass: 'Tu cuenta es premium durante 30 días más.',
  lifetime: 'Tu cuenta es premium de por vida.',
  coffee: '¡Muchas gracias por el café!',
};

type Payment = PaymentStatusResponse['payment'];

export default function PaymentResultPage(): ReactElement {
  const [params] = useSearchParams();
  const transaction = params.get('transaction');
  const { isLoading, isAuthenticated, refreshUser } = useAuth();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState(0);

  const check = useCallback(async (): Promise<Payment> => {
    const reference = readLastPayment();
    if (!transaction && !reference) throw new ApiError('NOT_FOUND', 'No encontramos ningún pago reciente.', 404);
    const result = await apiClient.getPaymentStatus({
      ...(transaction ? { transaction } : {}),
      ...(reference ? { reference } : {}),
    });
    return result.payment;
  }, [transaction]);

  const isFinished = payment !== null && payment.status !== 'PENDING';
  const isWaiting = !isFinished && error === null && checks < MAX_CHECKS;

  useEffect(() => {
    if (!isWaiting) return undefined;
    let isCurrent = true;
    const timer = setTimeout(() => {
      check().then(
        (result) => {
          if (!isCurrent) return;
          setPayment(result);
          setChecks((count) => count + 1);
        },
        (err: unknown) => { if (isCurrent) setError(readError(err)); },
      );
    }, checks === 0 ? 0 : CHECK_EVERY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [check, checks, isWaiting]);

  const isApproved = payment?.status === 'APPROVED';
  useEffect(() => {
    // If it fails, the new plan appears the next time the page is opened
    if (isApproved && !isLoading && isAuthenticated) refreshUser().catch(() => undefined);
  }, [isApproved, isLoading, isAuthenticated, refreshUser]);

  const handleRetry = (): void => {
    setError(null);
    setChecks(0);
  };

  return (
    <section className="payment-result">
      <div role="status">
        {isWaiting && (
          <>
            <h2>Comprobando tu pago...</h2>
            {payment && <p>Wompi aún lo está procesando. Con PSE puede tardar unos minutos.</p>}
          </>
        )}
        {!isWaiting && !isFinished && (
          <>
            <h2>{error ? 'No pudimos comprobar el pago' : 'Tu pago sigue en proceso'}</h2>
            <p>{error ?? 'Puedes cerrar esta página: cuando Wompi lo confirme, se aplicará solo.'}</p>
          </>
        )}
        {isApproved && (
          <>
            <h2>Pago aprobado</h2>
            <p>{THANKS[payment.product]}</p>
          </>
        )}
        {isFinished && !isApproved && (
          <>
            <h2>{payment.status === 'VOIDED' ? 'El pago se anuló' : 'El pago no se completó'}</h2>
            <p>Wompi no aprobó el pago. Puedes intentarlo de nuevo, quizá con otro medio de pago.</p>
          </>
        )}
      </div>

      <div className="payment-actions">
        {!isWaiting && !isFinished && (
          <button type="button" className="btn-primary" onClick={handleRetry}>Comprobar de nuevo</button>
        )}
        {payment?.product === 'download' && payment.cvId && isFinished && (
          <Link to={`/cvs/${payment.cvId}`} className="button btn-primary">
            {isApproved ? 'Ir a mi CV y descargar' : 'Volver a mi CV'}
          </Link>
        )}
        {isFinished && !isApproved && (payment.product === 'pass' || payment.product === 'lifetime') && (
          <Link to="/premium" className="button btn-primary">Volver a premium</Link>
        )}
        <Link to="/cvs" className="button btn-secondary">Mis hojas de vida</Link>
      </div>
    </section>
  );
}
