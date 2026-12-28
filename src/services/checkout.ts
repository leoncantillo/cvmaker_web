import { apiClient } from './api/client';
import type { PurchaseRequest } from './api/types';
import { readStorage, writeStorage } from './storage';

const STORAGE_KEY = 'cvmaker_payment';

/** Reference of the last purchase, to ask for its result on return. */
export function readLastPayment(): string | null {
  return readStorage(STORAGE_KEY);
}

/** Takes the buyer to the page of Wompi. The card is never entered here. */
export async function startCheckout(purchase: PurchaseRequest): Promise<void> {
  const { reference, checkout } = await apiClient.createPayment(purchase);
  writeStorage(STORAGE_KEY, reference);

  const form = document.createElement('form');
  form.method = 'GET';
  form.action = checkout.url;
  for (const [name, value] of Object.entries(checkout.fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}
