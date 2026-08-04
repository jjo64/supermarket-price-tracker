import { apiClient } from './apiClient';

export interface ProductSummary {
  id: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  unit: string;
  price: number;
  pricePerKg?: number;
  variation?: number;
  prices: Record<string, number>;
  isHistoricMin: boolean;
  cheapestAt: string;
}

export interface PaginatedProducts {
  total: number;
  page: number;
  limit: number;
  results: ProductSummary[];
}

export interface SupermarketPrice {
  supermarket_id: string;
  name: string;
  price: number;
  price_per_unit?: number;
  unit_name?: string;
  is_offer: boolean;
  sevenDayChange: number;
  inZone: boolean;
  product_url?: string;
}

export interface ProductDetail {
  id: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  unit: string;
  cheapestPrice: number;
  cheapestMarket: string;
  isHistoricMin: boolean;
  prices: SupermarketPrice[];
  history: Array<{ month: string; [supermarket: string]: any }>;
}

export interface Category {
  id: string;
  label: string;
  image: string;
  from: string;
  count: number;
  trend: 'down' | 'up' | 'stable';
}

export interface Stats {
  active_alerts: number;
  below_target: number;
  price_drops_month: number;
  tracked_count: number;
}

export const productService = {
  async getProducts(params: {
    q?: string;
    category?: string;
    supermarket?: string;
    max_price?: number;
    has_price_drop?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<PaginatedProducts> {
    const queryParts = Object.entries(params)
      .filter(([_, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
    const queryStr = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return apiClient<PaginatedProducts>(`/api/products${queryStr}`);
  },

  async getProductDetail(id: string): Promise<ProductDetail> {
    return apiClient<ProductDetail>(`/api/products/${id}`);
  },

  async getCategories(): Promise<Category[]> {
    return apiClient<Category[]>('/api/categories');
  },

  async getStats(): Promise<Stats> {
    return apiClient<Stats>('/api/dashboard/stats');
  },
};
