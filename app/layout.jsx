import "./globals.css";
import Providers from "@/components/Providers";

export const metadata = {
  title: "Cron Job Monitor — know when a job silently dies",
  description:
    "Self-hostable heartbeat monitoring for cron jobs. One line of code per job, instant Slack & email alerts when a ping goes missing.",
};

export const viewport = {
  themeColor: "#08080a",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
