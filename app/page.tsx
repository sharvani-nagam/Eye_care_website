import Link from "next/link";
export default function Home() {
  return (
    <main>
      <section className="card grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div>
          <h1 className="text-3xl font-bold text-eyegreen">See the World Clearly — Quick Clinic-Grade Test</h1>
          <p className="mt-4 text-gray-700">Interactive Snellen test with camera gesture mode (3m) and voice mode (1m). Calibrated for clinic-like accuracy.</p>
          <div className="mt-6 flex gap-4">
            <Link href="/test" className="px-6 py-3 bg-eyegreen text-white rounded-lg">Start Test</Link>
            <Link href="/test/three-meter" className="px-6 py-3 border border-eyegreen text-eyegreen rounded-lg">3m Gesture</Link>
            <Link href="/test/one-meter" className="px-6 py-3 border border-eyegreen text-eyegreen rounded-lg">1m Voice</Link>
          </div>
        </div>
        <div className="p-6 bg-white rounded-lg">
          <img src="/clinic-sample.png" alt="clinic" className="w-full rounded-md shadow" />
        </div>
      </section>
    </main>
  );
}
