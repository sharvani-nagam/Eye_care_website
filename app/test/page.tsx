import Link from "next/link";
export default function TestIndex(){
  return (
    <main>
      <div className="card">
        <h2 className="text-2xl font-bold text-eyegreen">Choose Mode</h2>
        <div className="mt-6 flex gap-4">
          <Link href="/test/three-meter" className="px-6 py-3 bg-eyegreen text-white rounded-lg">3m Gesture Test</Link>
          <Link href="/test/one-meter" className="px-6 py-3 bg-eyegreen text-white rounded-lg">1m Voice Test</Link>
        </div>
      </div>
    </main>
  );
}
