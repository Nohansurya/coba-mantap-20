import AuthProvider from "./AuthProvider";

// Tempat semua provider global. PR-3 menambah CartProvider di sini.
export default function AppProviders({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
