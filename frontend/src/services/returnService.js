import api from "./api";

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : "";
}

export const returnService = {
  /**
   * Mengambil riwayat pengembalian unit kendaraan (khusus admin).
   * @param {Object} params - { q, date_from, date_to, page, per_page }
   */
  async getReturns(params = {}) {
    const response = await api.get(`/admin/returns${buildQuery(params)}`);
    return response.data;
  },

  /**
   * Mengambil statistik agregat pengembalian & denda.
   */
  async getStats() {
    const response = await api.get("/admin/returns/stats");
    return response.data;
  },

  /**
   * Simulasi preview kalkulasi denda keterlambatan & kerusakan.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_fine }
   */
  async calculateFine(payload) {
    const response = await api.post("/admin/returns/calculate-fine", payload);
    return response.data;
  },

  /**
   * Memproses pengembalian unit kendaraan.
   * @param {Object} payload - { rental_item_id, return_date, return_time, late_hours, damage_notes, damage_fine, fine_payment_method }
   */
  async submitReturn(payload) {
    const response = await api.post("/admin/returns", payload);
    return response.data;
  },
};

export default returnService;
