'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function ResultPage() {
  const [summary, setSummary] = useState<any>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('snellen_result')
      if (stored) setSummary(JSON.parse(stored))
    } catch (e) { /* ignore */ }
  }, [])

  if (!summary) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="p-8 card">
          <h2 className="text-xl font-bold">No result found</h2>
          <div className="mt-4"><Link href="/" className="text-clinic-green">Back home</Link></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-3xl mx-auto card p-8">
        <h2 className="text-2xl font-bold">Test Result</h2>
        <p className="mt-4"><b>Mode:</b> {summary.mode}</p>
        <p><b>Visual Acuity (approx):</b> {summary.acuity}</p>
        <pre className="mt-4 bg-gray-50 p-4 rounded">{JSON.stringify(summary, null, 2)}</pre>
        <div className="mt-6">
          <Link href="/" className="text-clinic-green">Back home</Link>
        </div>
      </div>
    </div>
  )
}
