const rawWhatsApp = (import.meta.env.VITE_SUPPORT_WHATSAPP || "081246538295").replace(/\D/g, "");
const waInternational = rawWhatsApp.startsWith("0")
  ? `62${rawWhatsApp.slice(1)}`
  : rawWhatsApp.startsWith("62")
  ? rawWhatsApp
  : `62${rawWhatsApp}`;

function formatIndoPhone(digits62) {
  const local = digits62.startsWith("62") ? digits62.slice(2) : digits62;
  if (local.length >= 10) {
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }
  return `+${digits62}`;
}

export const SITE_CONFIG = {
  brandName: "JimbaranDrive",
  brandPrefix: "Jimbaran",
  brandAccent: "Drive",
  location: import.meta.env.VITE_POOL_LOCATION || "Jimbaran",
  locationFull: import.meta.env.VITE_POOL_LOCATION_FULL || "Jimbaran, Bali",
  operatingHours: "07:00–21:00 WITA",
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || "admin@jimbarandrive.com",
  whatsapp: {
    raw: rawWhatsApp,
    international: waInternational,
    display: formatIndoPhone(waInternational),
    url: (message = "Halo JimbaranDrive, saya ingin bertanya seputar sewa armada") =>
      `https://wa.me/${waInternational}?text=${encodeURIComponent(message)}`,
  },
  payment: {
    banks: [
      {
        bank: "Bank BCA",
        accountNumber: import.meta.env.VITE_BANK_BCA_NUMBER || "7720-123-456",
        accountHolder: import.meta.env.VITE_BANK_ACCOUNT_HOLDER || "PT JimbaranDrive Bali",
      },
      {
        bank: "Bank Mandiri",
        accountNumber: import.meta.env.VITE_BANK_MANDIRI_NUMBER || "145-00-9876543",
        accountHolder: import.meta.env.VITE_BANK_ACCOUNT_HOLDER || "PT JimbaranDrive Bali",
      },
    ],
    qris: {
      merchantName: import.meta.env.VITE_QRIS_MERCHANT_NAME || "QRIS JIMBARANDRIVE",
      nmid: import.meta.env.VITE_QRIS_NMID || "ID1020003456",
    },
  },
};
