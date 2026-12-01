import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { formatRecordingDuration } from '../hooks/useAudioRecorder';

interface AudioPlayerProps {
  blob: Blob;
  fallbackDurationSec: number;
  autoPlay?: boolean;
}

export function AudioPlayer({
  blob,
  fallbackDurationSec,
  autoPlay = false,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Math.max(0, fallbackDurationSec));

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    setCurrentTime(0);
    setIsPlaying(false);
    setDuration(Math.max(0, fallbackDurationSec));

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob, fallbackDurationSec]);

  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;

    const tick = () => {
      const audio = audioRef.current;
      if (audio) {
        setCurrentTime(audio.currentTime);
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isPlaying]);

  useEffect(() => {
    if (!autoPlay || !audioUrl) return;
    const audio = audioRef.current;
    if (!audio) return;
    void audio.play().catch(() => {
      // 自動再生がブラウザに制限された場合は手動再生に委ねる
    });
  }, [autoPlay, audioUrl]);

  const getEffectiveDuration = (audio: HTMLAudioElement | null): number => {
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      return audio.duration;
    }
    return Math.max(duration, fallbackDurationSec, 0);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => {
        // ignore play errors
      });
    } else {
      audio.pause();
    }
  };

  const seekBy = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDuration = getEffectiveDuration(audio);
    const next = Math.max(
      0,
      Math.min(maxDuration, audio.currentTime + deltaSec)
    );
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const handleRangeChange = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const safeDuration = Math.max(duration, fallbackDurationSec, 0.01);
  const progressPercent = Math.min(
    100,
    Math.max(0, (currentTime / safeDuration) * 100)
  );

  return (
    <div className="rounded-xl border border-[#2E2E2E] bg-[#121212] p-3">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
            }
          }}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
            }
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(getEffectiveDuration(audioRef.current));
          }}
        />
      )}

      {/* シークバー */}
      <div>
        <input
          type="range"
          min={0}
          max={safeDuration}
          step="any"
          value={Math.min(currentTime, safeDuration)}
          onChange={(e) => handleRangeChange(Number(e.target.value))}
          aria-label="再生位置"
          style={{
            background: `linear-gradient(to right, #ffffff ${progressPercent}%, #2E2E2E ${progressPercent}%)`,
          }}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-white"
        />
        <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-[#A7A7A7]">
          <span>{formatRecordingDuration(currentTime)}</span>
          <span>{formatRecordingDuration(duration || fallbackDurationSec)}</span>
        </div>
      </div>

      {/* コントロールボタン（-5秒 / 再生・一時停止 / +5秒） */}
      <div className="mt-2.5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => seekBy(-5)}
          aria-label="5秒戻す"
          title="5秒戻す"
          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 text-xs font-semibold tabular-nums text-white transition-colors hover:bg-[#242424]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>5</span>
        </button>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? '一時停止' : '再生'}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#121212] transition-colors hover:bg-neutral-200 active:scale-95"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          )}
        </button>

        <button
          type="button"
          onClick={() => seekBy(5)}
          aria-label="5秒進める"
          title="5秒進める"
          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 text-xs font-semibold tabular-nums text-white transition-colors hover:bg-[#242424]"
        >
          <span>5</span>
          <RotateCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
