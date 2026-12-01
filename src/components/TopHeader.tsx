import { Mic, Square } from 'lucide-react';
import { formatRecordingDuration } from '../hooks/useAudioRecorder';

interface TopHeaderProps {
  isRecording: boolean;
  elapsedSec: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
}

export function TopHeader({
  isRecording,
  elapsedSec,
  onStartRecording,
  onStopRecording,
}: TopHeaderProps) {
  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed left-0 right-0 top-0 z-30 h-[58px] border-b border-white/[0.06] bg-[#121212]/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-full max-w-[540px] items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={handleScrollToTop}
          aria-label="一番上に戻る"
          className="flex min-w-0 flex-1 items-center gap-2 text-left transition-opacity active:opacity-75 focus:outline-none"
        >
          {/* 3-bar soundwave icon */}
          <svg
            width="22"
            height="22"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-white"
          >
            <rect
              x="2"
              y="5"
              width="2.2"
              height="6"
              rx="1.1"
              fill="currentColor"
            />
            <rect
              x="6.9"
              y="2"
              width="2.2"
              height="12"
              rx="1.1"
              fill="currentColor"
            />
            <rect
              x="11.8"
              y="4"
              width="2.2"
              height="8"
              rx="1.1"
              fill="currentColor"
            />
          </svg>
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="shrink-0 text-xl font-bold tracking-tight text-white">
              UtaPick
            </span>
            <span className="shrink-0 text-xs text-[#737373]" aria-hidden="true">
              -
            </span>
            <span className="truncate text-[11px] font-medium text-[#A7A7A7] sm:text-xs">
              音域で絞れる選曲ガチャ
            </span>
          </span>
        </button>

        {/* 録音コントロール */}
        {isRecording ? (
          <button
            type="button"
            onClick={onStopRecording}
            aria-label="録音を停止"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E5534B]/50 bg-[#E5534B]/15 px-3 py-1.5 text-xs font-semibold text-[#E5534B] transition-colors hover:bg-[#E5534B]/25"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#E5534B]" />
            <span className="tabular-nums">
              {formatRecordingDuration(elapsedSec)}
            </span>
            <Square className="h-3 w-3 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartRecording}
            aria-label="録音を開始"
            title="録音を開始"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#A7A7A7] transition-colors hover:border-[#404040] hover:bg-[#242424] hover:text-white"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>録音</span>
          </button>
        )}
      </div>
    </header>
  );
}
