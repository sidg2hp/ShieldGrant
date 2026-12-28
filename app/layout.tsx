import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./style.css";
export const metadata = {
  title: "Veil Wallet · ShieldGrant",
  description: "Support the next open-source release of Veil Wallet with ZEC.",
  referrer: "no-referrer",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
