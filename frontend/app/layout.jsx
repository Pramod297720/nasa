import "@ant-design/v5-patch-for-react-19";
import QueryProvider from "@/components/providers/QueryProvider";
import AuthContext from "@/contexts/AuthContext";
import ToastProvider from "@/components/providers/ToastProvider";
import "./globals.css";

export const metadata = {
  title: "Nasa E-Commerse - Your Trusted Ecommerce Store",
  description: "Shop the best products at Nasa E-Commerse",
  icons: {
    icon: "/assets/Nasa Nepal.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <QueryProvider>
          <AuthContext>
            {children}
            <ToastProvider />
          </AuthContext>
        </QueryProvider>
      </body>
    </html>
  );
}
