import AuthProvider from "./AuthProvider";
import CartProvider from "./CartProvider";
import { ThemeProvider } from "./ThemeContext";

// Tempat semua provider global aplikasi (Auth, Keranjang, & Tema Tampilan)
export default function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>{children}</CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
