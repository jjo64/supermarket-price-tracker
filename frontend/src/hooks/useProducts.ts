import { useState, useEffect, useCallback } from 'react';
import { productService, type ProductSummary } from '../services/productService';

interface UseProductsParams {
  q?: string;
  category?: string;
  supermarket?: string;
  max_price?: number;
  has_price_drop?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export function useProducts(initialParams: UseProductsParams = {}) {
  const [params, setParams] = useState<UseProductsParams>(initialParams);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productService.getProducts(params);
      setProducts(data.results);
      setTotal(data.total);
    } catch (err: any) {
      setError(err.message || 'Error cargando productos');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParams = useCallback((newParams: Partial<UseProductsParams>) => {
    setParams(prev => ({ ...prev, ...newParams, page: newParams.page !== undefined ? newParams.page : 1 }));
  }, []);

  return {
    products,
    total,
    loading,
    error,
    params,
    updateParams,
    refresh: fetchProducts,
  };
}
