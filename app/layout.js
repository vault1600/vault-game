export const metadata = {
  title: 'The Vault | الخزنة',
  description: 'تحدي فتح الخزنة',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, backgroundColor: '#09090b', color: '#fafafa', fontFamily: 'system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
