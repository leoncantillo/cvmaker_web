import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DownloadModal from '../src/components/DownloadModal';
import ShareModal from '../src/components/ShareModal';
import { DEFAULT_PUBLICATION } from '../src/config/publication';
import { isAboutToExpire } from '../src/config/plans';
import { AuthProvider } from '../src/context/AuthContext';
import CoffeePage from '../src/pages/Coffee';
import ForgotPassword from '../src/pages/ForgotPassword';
import PaymentResultPage from '../src/pages/PaymentResult';
import PremiumPage from '../src/pages/Premium';
import ResetPassword from '../src/pages/ResetPassword';
import { apiClient, ApiError } from '../src/services/api/client';
import type { PaymentStatusResponse, Plan, ProductsResponse } from '../src/services/api/types';
import { FREE, LIFETIME } from './plans';
import SignedIn from './SignedIn';

vi.mock('../src/config/env', () => ({ env: { apiUrl: 'http://api.test', paypalUrl: 'https://paypal.test/donar' } }));

const products: ProductsResponse = {
  isAvailable: true,
  prices: { download: 4900, pass: 12900, lifetime: 59900 },
  coffee: [5000, 10000],
};
const checkout = { url: 'https://wompi.test/p/', fields: { reference: 'ref-1', 'signature:integrity': 'abc' } };
const status = (value: Partial<PaymentStatusResponse['payment']>): PaymentStatusResponse => ({
  payment: { product: 'pass', status: 'APPROVED', cvId: null, ...value },
});
const sent: Record<string, string>[] = [];

const open = (page: ReactElement, { path = '/', plan }: { path?: string; plan?: Plan } = {}) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      {plan ? <SignedIn plan={plan}>{page}</SignedIn> : <AuthProvider>{page}</AuthProvider>}
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  sent.length = 0;
  vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function submit(this: HTMLFormElement) {
    sent.push({ action: this.action, ...Object.fromEntries([...this.querySelectorAll('input')].map((i) => [i.name, i.value])) });
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('premium page', () => {
  it('takes the buyer to Wompi and reports an error', async () => {
    vi.spyOn(apiClient, 'getProducts').mockResolvedValue(products);
    const create = vi.spyOn(apiClient, 'createPayment')
      .mockRejectedValueOnce(new ApiError('CONFLICT', 'Ya eres premium.', 409))
      .mockResolvedValue({ reference: 'ref-1', checkout });
    open(<PremiumPage />, { plan: FREE });
    const buy = await screen.findByRole('button', { name: 'Comprar Pase de 30 días' });
    expect(screen.getByText(/12\.900/)).toBeInTheDocument();
    expect(buy).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /términos de uso/ }));
    fireEvent.click(buy);
    expect(await screen.findByText('Ya eres premium.')).toBeInTheDocument();
    fireEvent.click(buy);
    await waitFor(() => expect(sent).toEqual([{ action: checkout.url, ...checkout.fields }]));
    expect(create).toHaveBeenLastCalledWith({ product: 'pass' });
    expect(localStorage.getItem('cvmaker_payment')).toBe('ref-1');
  });

  it('asks for an account first, and sells nothing when payments are off or not needed', async () => {
    const get = vi.spyOn(apiClient, 'getProducts').mockResolvedValue(products);
    open(<PremiumPage />);
    expect(await screen.findAllByRole('link', { name: 'Crear cuenta para comprar' })).toHaveLength(2);
    cleanup();
    open(<PremiumPage />, { plan: LIFETIME });
    expect(await screen.findByText(/Premium de por vida/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    cleanup();
    get.mockResolvedValue({ ...products, isAvailable: false });
    open(<PremiumPage />, { plan: FREE });
    expect(await screen.findByText(/estará a la venta pronto/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('warns only when a pass is about to end', () => {
    const pass = (days: number): Plan => ({ ...FREE, isPremium: true, premiumUntil: new Date(Date.now() + days * 86_400_000).toISOString() });
    expect([pass(4), pass(6), LIFETIME, FREE].map(isAboutToExpire)).toEqual([true, false, false, false]);
  });
});

describe('coffee', () => {
  it('can be paid with Wompi or PayPal, and PayPal remains if the API fails', async () => {
    const get = vi.spyOn(apiClient, 'getProducts').mockResolvedValue(products);
    const create = vi.spyOn(apiClient, 'createPayment').mockResolvedValue({ reference: 'ref-1', checkout });
    open(<CoffeePage />);
    fireEvent.click(await screen.findByRole('button', { name: /10\.000/ }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(create).toHaveBeenCalledWith({ product: 'coffee', amount: 10000 });
    cleanup();
    get.mockRejectedValue(new Error('x'));
    open(<CoffeePage />);
    await waitFor(() => expect(screen.queryByText('Cargando opciones...')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Donar con PayPal' })).toHaveAttribute('href', 'https://paypal.test/donar');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('return from the payment', () => {
  it('waits while it is pending and then leads to the CV', async () => {
    vi.useFakeTimers();
    localStorage.setItem('cvmaker_payment', 'ref-1');
    const get = vi.spyOn(apiClient, 'getPaymentStatus')
      .mockResolvedValueOnce(status({ product: 'download', status: 'PENDING', cvId: 'local' }))
      .mockResolvedValue(status({ product: 'download', cvId: 'local' }));
    open(<PaymentResultPage />, { path: '/pago?transaction=tx-1' });
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(screen.getByText(/aún lo está procesando/)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText('Pago aprobado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi CV y descargar' })).toHaveAttribute('href', '/cvs/local');
    expect(get).toHaveBeenCalledWith({ transaction: 'tx-1', reference: 'ref-1' });
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('explains a declined payment, a failure and a missing purchase', async () => {
    const get = vi.spyOn(apiClient, 'getPaymentStatus').mockResolvedValue(status({ status: 'DECLINED' }));
    open(<PaymentResultPage />, { path: '/pago?transaction=tx-1', plan: FREE });
    expect(await screen.findByText('El pago no se completó')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a premium' })).toBeInTheDocument();
    cleanup();
    open(<PaymentResultPage />, { path: '/pago' });
    expect(await screen.findByText('No encontramos ningún pago reciente.')).toBeInTheDocument();
    cleanup();
    get.mockRejectedValueOnce(new ApiError('NETWORK_ERROR', 'x', 0)).mockResolvedValue(status({}));
    open(<PaymentResultPage />, { path: '/pago?transaction=tx-1' });
    fireEvent.click(await screen.findByRole('button', { name: 'Comprobar de nuevo' }));
    expect(await screen.findByText('Pago aprobado')).toBeInTheDocument();
  });
});

describe('other places', () => {
  it('offers paying in the download dialog', async () => {
    vi.spyOn(apiClient, 'getProducts').mockResolvedValue(products);
    vi.spyOn(apiClient, 'openDownload').mockResolvedValue({ download: { id: 'd', adsRequired: 3, adsViewed: 0, openSeconds: 0 } });
    const create = vi.spyOn(apiClient, 'createPayment').mockResolvedValue({ reference: 'ref-1', checkout });
    open(<DownloadModal cvId="cv-1" onReady={vi.fn()} onShare={vi.fn()} onClose={vi.fn()} />);
    const pay = await screen.findByRole('button', { name: /Pagar esta descarga: .*4\.900/ });
    expect(pay).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /términos de uso/ }));
    fireEvent.click(pay);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(create).toHaveBeenCalledWith({ product: 'download', cvId: 'cv-1', guestCode: undefined });
  });

  it.each([[LIFETIME, 1], [FREE, 0]] as const)('lets only premium accounts choose the link', (plan, count) => {
    open(<ShareModal cvId="1" publication={DEFAULT_PUBLICATION} onChange={vi.fn()} onClose={vi.fn()} />, { plan });
    expect(screen.queryAllByLabelText('Final del enlace')).toHaveLength(count);
  });

  it('requests a link and changes the password with it', async () => {
    const request = vi.spyOn(apiClient, 'requestPasswordReset').mockResolvedValue({ accepted: true });
    open(<ForgotPassword />);
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), { target: { value: 'ana@test.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviarme el enlace' }));
    expect(await screen.findByText(/recibirá un enlace/)).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith('ana@test.com');
    cleanup();

    const reset = vi.spyOn(apiClient, 'resetPassword')
      .mockRejectedValueOnce(new ApiError('VALIDATION_ERROR', 'El enlace caducó.', 400))
      .mockResolvedValue({ success: true });
    open(<ResetPassword />, { path: '/restablecer?token=abc' });
    fireEvent.change(screen.getByLabelText(/Contraseña nueva/), { target: { value: 'NuevaClave123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(await screen.findByText('El enlace caducó.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(await screen.findByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(reset).toHaveBeenLastCalledWith('abc', 'NuevaClave123');
  });
});
