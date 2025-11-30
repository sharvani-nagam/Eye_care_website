import "./globals.css";
export const metadata = { title: "Snellen Clinic Test" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="max-w-7xl mx-auto p-6">
          <header className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded bg-eyegreen text-white flex items-center justify-center font-bold">O</div>
              <div>
                <div className="font-semibold text-lg">OptiPlus</div>
                <div className="text-sm text-gray-600">Vision Screening</div>
              </div>
            </div>
            <nav className="flex gap-4">
              <a href="/" className="text-sm text-gray-700">Home</a>
              <a href="/test" className="text-sm text-gray-700">Test</a>
            </nav>
          </header>

          {children}

        </div>
      </body>
    </html>
  );
}
