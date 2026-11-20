import api from "./api";

export const reviewService = {
  /**
   * Mengambil daftar ulasan untuk kendaraan tertentu
   */
  async getVehicleReviews(vehicleId, params = {}) {
    const res = await api.get(`/vehicles/${vehicleId}/reviews`, { params });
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
