import api from './api';

export const returnService = {
  /**
   * Mengambil riwayat pengembalian unit kendaraan (khusus admin).
   * @param {Object} params - { q, date_from, date_to, page, per_page }
   */
  async getReturns(params = {}) {
    const response = await api.get('/admin/returns', { params });
    return response.data;
  },

  /**
   * Mengambil statistik agregat pengembalian & denda (server-side cached).
   */
  async getStats() {
    const response = await api.get('/admin/returns/stats');
    return response.data;
  },

  /**
   * Simulasi preview kalkulasi denda keterlambatan & kerusakan.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_fine }
   */
  async calculateFine(payload) {
    const response = await api.post('/admin/returns/calculate-fine', payload);
    return response.data;
  },

  /**
   * Memproses pengembalian unit kendaraan.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_notes, damage_fine, fine_payment_method }
   */
  async submitReturn(payload) {
    const response = await api.post('/admin/returns', payload);
    return response.data;
  },
};

export default returnService;
