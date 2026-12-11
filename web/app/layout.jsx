import "./globals.css";

export const metadata = {
  title: {
    default: "CityHaus | Find your stay in Papua New Guinea",
    template: "%s | CityHaus"
  },
  description:
    "Discover accommodation across Papua New Guinea and contact hosts directly through CityHaus.",
  applicationName: "CityHaus"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
