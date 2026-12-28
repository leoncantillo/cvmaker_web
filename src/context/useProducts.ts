import { useEffect, useState } from 'react';
import { apiClient } from '../services/api/client';
import type { ProductsResponse } from '../services/api/types';

export interface ProductsState {
  products: ProductsResponse | null;
  hasFailed: boolean;
}

export function useProducts(): ProductsState {
  const [state, setState] = useState<ProductsState>({ products: null, hasFailed: false });

  useEffect(() => {
    let isCurrent = true;
    apiClient.getProducts().then(
      (products) => { if (isCurrent) setState({ products, hasFailed: false }); },
      () => { if (isCurrent) setState({ products: null, hasFailed: true }); },
    );
    return () => { isCurrent = false; };
  }, []);

  return state;
}
