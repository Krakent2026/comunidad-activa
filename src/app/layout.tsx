import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ComunidadActiva',
  description: 'Gestión y vida comunitaria de tu comunidad de propietarios',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
