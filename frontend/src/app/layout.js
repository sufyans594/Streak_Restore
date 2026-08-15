import "./globals.css";
import CustomCursor from "./components/CustomCursor";
import FloatingGhosts from "./components/FloatingGhosts";

export const metadata = {
  title: "STREAK RESTORE — Save Once. Restore Anytime.",
  description: "A premium creative automated utility for managing and restoring Snapchat streaks in one click.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="bg-artwork" />
        <FloatingGhosts />
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
