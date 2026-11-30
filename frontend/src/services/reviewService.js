import api from "./api";

export const reviewService = {
  /**
   * Mengambil daftar ulasan untuk kendaraan tertentu
   */
  async getVehicleReviews(vehicleId, params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        query.set(key, String(value));
      }
    });
    const qs = query.toString() ? `?${query.toString()}` : "";
    const res = await api.get(`/vehicles/${vehicleId}/reviews${qs}`);
    return res.data;
  },

  /**
   * Mengirim ulasan baru atau memperbarui ulasan (khusus user yang sudah login)
   */
  async submitReview(data) {
    const res = await api.post("/reviews", data);
    return res.data;
  },

  /**
   * Menghapus ulasan milik sendiri atau oleh admin
   */
  async deleteReview(reviewId) {
    const res = await api.delete(`/reviews/${reviewId}`);
    return res.data;
  },
};
