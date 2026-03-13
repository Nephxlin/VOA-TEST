"use client";

interface VolumeIndicatorProps {
  volume: number;
}

export function VolumeIndicator({ volume }: VolumeIndicatorProps) {
  const getColor = () => {
    if (volume < 30) return "bg-green-500";
    if (volume < 70) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500 w-12">Vol.</span>
      <div className="h-3 w-48 overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-full rounded-full transition-all duration-75 ${getColor()}`}
          style={{ width: `${volume}%` }}
        />
      </div>
    </div>
  );
}
