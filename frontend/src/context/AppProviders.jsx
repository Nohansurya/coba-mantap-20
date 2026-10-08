import AuthProvider from "./AuthProvider";
import CartProvider from "./CartProvider";

// Tempat semua provider global.
export default function AppProviders({ children }) {
  return (
    <AuthProvider>
      <CartProvider>{children}</CartProvider>
    </AuthProvider>
  );
}
