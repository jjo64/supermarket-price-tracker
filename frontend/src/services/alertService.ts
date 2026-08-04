import { apiClient } from './apiClient';

export interface Alert {
  id: string;
  product_id: string;
  product_name: string;
  brand?: string;
  unit: string;
  target: number;
  current: number;
  market: string;
  status: 'waiting' | 'below' | 'triggered';
  created: string;
}

export const alertService = {
  async getAlerts(): Promise<Alert[]> {
    return apiClient<Alert[]>('/api/alerts');
  },

  async createAlert(productId: string, targetPrice: number): Promise<Alert> {
    return apiClient<Alert>('/api/alerts', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, target_price: targetPrice }),
    });
  },

  async deleteAlert(id: string): Promise<{ status: string; id: string }> {
    return apiClient<{ status: string; id: string }>(`/api/alerts/${id}`, {
      method: 'DELETE',
    });
  },
};
