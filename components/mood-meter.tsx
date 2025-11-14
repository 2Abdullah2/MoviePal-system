interface MoodMeterProps {
  positiveAffect: number
  negativeAffect: number
}

export function MoodMeter({ positiveAffect, negativeAffect }: MoodMeterProps) {
  // Normalize values to percentages (assuming scale is 0-50)
  const positivePercent = Math.min(Math.max((positiveAffect / 50) * 100, 0), 100)
  const negativePercent = Math.min(Math.max((negativeAffect / 50) * 100, 0), 100)

  // Determine mood category
  let moodCategory = "Neutral"
  let moodColor = "bg-gray-500"

  if (positiveAffect > 35 && negativeAffect < 20) {
    moodCategory = "Uplifting"
    moodColor = "bg-green-500"
  } else if (positiveAffect < 20 && negativeAffect > 35) {
    moodCategory = "Intense"
    moodColor = "bg-red-500"
  } else if (positiveAffect > 30 && negativeAffect > 30) {
    moodCategory = "Bittersweet"
    moodColor = "bg-yellow-500"
  } else if (positiveAffect < 20 && negativeAffect < 20) {
    moodCategory = "Calm"
    moodColor = "bg-blue-500"
  }

  return (
    <div className="bg-gray-800/50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <span className="text-white font-medium">Mood Category:</span>
        <span className={`px-3 py-1 rounded-full text-white text-sm ${moodColor}`}>{moodCategory}</span>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between mb-1">
            <span className="text-sm text-gray-300">Positive Affect</span>
            <span className="text-sm text-gray-300">{positiveAffect.toFixed(1)}/50</span>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${positivePercent}%` }}></div>
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span className="text-sm text-gray-300">Negative Affect</span>
            <span className="text-sm text-gray-300">{negativeAffect.toFixed(1)}/50</span>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full" style={{ width: `${negativePercent}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  )
}
