import { getPitchIndex, normalizePitch } from '../utils/pitch';

interface PitchKeyboardProps {
  chestHigh?: string | null;
  falsettoHigh?: string | null;
  compact?: boolean;
}

interface WhiteKeyDef {
  pitch: string;
  sharpPitch?: string;
  anchorLabel?: string;
}

/**
 * mid1G 〜 hihiD（白鍵19鍵＋黒鍵13鍵）の標準カラオケ音域鍵盤
 */
const WHITE_KEYS: readonly WhiteKeyDef[] = [
  { pitch: 'mid1G', sharpPitch: 'mid1G#' },
  { pitch: 'mid2A', sharpPitch: 'mid2A#', anchorLabel: 'mid2A' },
  { pitch: 'mid2B' },
  { pitch: 'mid2C', sharpPitch: 'mid2C#', anchorLabel: 'mid2C' },
  { pitch: 'mid2D', sharpPitch: 'mid2D#' },
  { pitch: 'mid2E' },
  { pitch: 'mid2F', sharpPitch: 'mid2F#' },
  { pitch: 'mid2G', sharpPitch: 'mid2G#' },
  { pitch: 'hiA', sharpPitch: 'hiA#', anchorLabel: 'hiA' },
  { pitch: 'hiB' },
  { pitch: 'hiC', sharpPitch: 'hiC#', anchorLabel: 'hiC' },
  { pitch: 'hiD', sharpPitch: 'hiD#' },
  { pitch: 'hiE' },
  { pitch: 'hiF', sharpPitch: 'hiF#' },
  { pitch: 'hiG', sharpPitch: 'hiG#' },
  { pitch: 'hihiA', sharpPitch: 'hihiA#', anchorLabel: 'hihiA' },
  { pitch: 'hihiB' },
  { pitch: 'hihiC', sharpPitch: 'hihiC#', anchorLabel: 'hihiC' },
  { pitch: 'hihiD' },
] as const;

const HI_A_INDEX = getPitchIndex('hiA') ?? 0;

function getKeyFill(params: {
  pitch: string;
  isBlack: boolean;
  chestIdx: number | null;
  falsettoIdx: number | null;
}): string {
  const { pitch, isBlack, chestIdx, falsettoIdx } = params;
  const idx = getPitchIndex(pitch);
  if (idx === null) {
    return isBlack ? '#1F1F1F' : '#EAEAEA';
  }

  // 最優先: 裏声最高音（紫）・地声最高音（赤）のピンポイント強調
  if (falsettoIdx !== null && idx === falsettoIdx) {
    return '#9333EA';
  }
  if (chestIdx !== null && idx === chestIdx) {
    return '#DC2626';
  }

  // 地声レンジの塗り分け（参考画像同様：mid帯は薄青、hi帯以上は薄赤）
  if (chestIdx !== null && idx < chestIdx) {
    if (idx < HI_A_INDEX) {
      return isBlack ? '#5B86B8' : '#CFE2F7';
    }
    return isBlack ? '#B85C66' : '#F6CFD4';
  }

  // 地声最高音〜裏声最高音の区間（裏声ゾーン）は薄紫
  if (
    falsettoIdx !== null &&
    idx < falsettoIdx &&
    (chestIdx === null || idx > chestIdx)
  ) {
    return isBlack ? '#7E5BB8' : '#E3D3F8';
  }

  return isBlack ? '#1F1F1F' : '#EAEAEA';
}

export function PitchKeyboard({
  chestHigh,
  falsettoHigh,
  compact = false,
}: PitchKeyboardProps) {
  const normalizedChest = normalizePitch(chestHigh);
  const normalizedFalsetto = normalizePitch(falsettoHigh);
  const chestIdx = getPitchIndex(normalizedChest);
  const falsettoIdx = getPitchIndex(normalizedFalsetto);

  const keyWidth = 20;
  const totalWidth = WHITE_KEYS.length * keyWidth;
  const whiteHeight = compact ? 42 : 52;
  const blackWidth = 12.6;
  const blackHeight = compact ? 25 : 31;

  return (
    <div className="w-full">
      {/* Legend row */}
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-[#A7A7A7]">音域</span>
        <div className="flex items-center gap-3 tabular-nums">
          {normalizedChest ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              地声 {normalizedChest}
            </span>
          ) : (
            <span className="text-[#737373]">音域未設定</span>
          )}
          {normalizedFalsetto && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-[#9333EA]" />
              裏声 {normalizedFalsetto}
            </span>
          )}
        </div>
      </div>

      {/* Piano SVG */}
      <div className="overflow-hidden rounded-lg border border-[#2E2E2E] bg-[#121212]">
        <svg
          viewBox={`0 0 ${totalWidth} ${whiteHeight}`}
          className="block w-full"
          role="img"
          aria-label={
            normalizedChest || normalizedFalsetto
              ? `音域鍵盤 地声最高音 ${normalizedChest ?? 'なし'} 裏声最高音 ${normalizedFalsetto ?? 'なし'}`
              : '音域鍵盤（未設定）'
          }
        >
          {/* White keys */}
          {WHITE_KEYS.map((key, idx) => {
            const x = idx * keyWidth;
            const fill = getKeyFill({
              pitch: key.pitch,
              isBlack: false,
              chestIdx,
              falsettoIdx,
            });
            return (
              <rect
                key={key.pitch}
                x={x}
                y={0}
                width={keyWidth}
                height={whiteHeight}
                fill={fill}
                stroke="#2E2E2E"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Black keys */}
          {WHITE_KEYS.map((key, idx) => {
            if (!key.sharpPitch) return null;
            const x = (idx + 1) * keyWidth - blackWidth / 2;
            const fill = getKeyFill({
              pitch: key.sharpPitch,
              isBlack: true,
              chestIdx,
              falsettoIdx,
            });
            return (
              <rect
                key={key.sharpPitch}
                x={x}
                y={0}
                width={blackWidth}
                height={blackHeight}
                rx="1.5"
                fill={fill}
                stroke="#181818"
                strokeWidth="0.8"
              />
            );
          })}
        </svg>
      </div>

      {/* Anchor pitch scale ticks */}
      <div className="relative mt-1 h-3.5 select-none">
        {WHITE_KEYS.map((key, idx) => {
          if (!key.anchorLabel) return null;
          const leftPercent = ((idx + 0.5) / WHITE_KEYS.length) * 100;
          return (
            <span
              key={key.pitch}
              style={{ left: `${leftPercent}%` }}
              className="absolute -translate-x-1/2 font-mono text-[9px] text-[#737373]"
            >
              {key.anchorLabel}
            </span>
          );
        })}
      </div>
    </div>
  );
}
