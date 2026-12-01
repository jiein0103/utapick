import { normalizePitch } from '../utils/pitch';

interface PitchKeyboardProps {
  chestHigh?: string | null;
  falsettoHigh?: string | null;
}

interface WhiteKeyDef {
  pitch: string;
  sharpPitch?: string;
}

/**
 * mid2A 〜 hihiD（白鍵18鍵＋黒鍵12鍵）のカラオケ音域鍵盤
 */
const WHITE_KEYS: readonly WhiteKeyDef[] = [
  { pitch: 'mid2A', sharpPitch: 'mid2A#' },
  { pitch: 'mid2B' },
  { pitch: 'mid2C', sharpPitch: 'mid2C#' },
  { pitch: 'mid2D', sharpPitch: 'mid2D#' },
  { pitch: 'mid2E' },
  { pitch: 'mid2F', sharpPitch: 'mid2F#' },
  { pitch: 'mid2G', sharpPitch: 'mid2G#' },
  { pitch: 'hiA', sharpPitch: 'hiA#' },
  { pitch: 'hiB' },
  { pitch: 'hiC', sharpPitch: 'hiC#' },
  { pitch: 'hiD', sharpPitch: 'hiD#' },
  { pitch: 'hiE' },
  { pitch: 'hiF', sharpPitch: 'hiF#' },
  { pitch: 'hiG', sharpPitch: 'hiG#' },
  { pitch: 'hihiA', sharpPitch: 'hihiA#' },
  { pitch: 'hihiB' },
  { pitch: 'hihiC', sharpPitch: 'hihiC#' },
  { pitch: 'hihiD' },
] as const;

const KEY_WIDTH = 20;
const TOTAL_WIDTH = WHITE_KEYS.length * KEY_WIDTH; // 360
const WHITE_KEY_HEIGHT = 96;
const BLACK_KEY_WIDTH = 13.8;
const BLACK_KEY_HEIGHT = 52;

/**
 * 文字列を1文字ずつ縦積みした SVG <text> 要素を返す
 */
function VerticalPitchLabel({
  text,
  cx,
  startY,
  stepY,
  fontSize,
  fill,
}: {
  text: string;
  cx: number;
  startY: number;
  stepY: number;
  fontSize: number;
  fill: string;
}) {
  const chars = text.split('');
  return (
    <text
      x={cx}
      textAnchor="middle"
      fill={fill}
      fontSize={fontSize}
      fontWeight={700}
      fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
      style={{ userSelect: 'none' }}
    >
      {chars.map((ch, i) => (
        <tspan key={`${text}-${i}`} x={cx} y={startY + i * stepY}>
          {ch}
        </tspan>
      ))}
    </text>
  );
}

export function PitchKeyboard({ chestHigh, falsettoHigh }: PitchKeyboardProps) {
  const normalizedChest = normalizePitch(chestHigh);
  const normalizedFalsetto = normalizePitch(falsettoHigh);

  return (
    <div className="w-full">
      {/* 右上: 地声最高音・裏声最高音 */}
      <div className="mb-1.5 flex items-center justify-end gap-3 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
          <span className="font-medium text-[#A7A7A7]">地声最高音</span>
          <span>{normalizedChest ?? 'なし'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#9333EA]" />
          <span className="font-medium text-[#A7A7A7]">裏声最高音</span>
          <span>{normalizedFalsetto ?? 'なし'}</span>
        </span>
      </div>

      {/* 鍵盤本体 */}
      <svg
        viewBox={`0 0 ${TOTAL_WIDTH} ${WHITE_KEY_HEIGHT}`}
        className="block w-full"
        role="img"
        aria-label={`音域鍵盤 地声最高音 ${normalizedChest ?? 'なし'} 裏声最高音 ${normalizedFalsetto ?? 'なし'}`}
      >
        <rect
          x={0.5}
          y={0.5}
          width={TOTAL_WIDTH - 1}
          height={WHITE_KEY_HEIGHT - 1}
          rx={6}
          fill="#121212"
          stroke="#2E2E2E"
          strokeWidth="1"
        />

        {/* 白鍵 */}
        {WHITE_KEYS.map((key, idx) => {
          const x = idx * KEY_WIDTH;
          const isChestPeak = normalizedChest === key.pitch;
          const isFalsettoPeak = normalizedFalsetto === key.pitch;
          const isPeak = isChestPeak || isFalsettoPeak;

          const fill = isFalsettoPeak
            ? '#9333EA'
            : isChestPeak
              ? '#DC2626'
              : '#EBEBEB';
          const textFill = isPeak ? '#FFFFFF' : '#181818';

          const charsCount = key.pitch.length;
          const fontSize = charsCount <= 3 ? 9.2 : 8.2;
          const stepY = charsCount <= 3 ? 10.6 : 8.1;
          const blockHeight = (charsCount - 1) * stepY;
          const startY = 58.5 + (34 - blockHeight) / 2;

          return (
            <g key={key.pitch}>
              <rect
                x={x}
                y={0}
                width={KEY_WIDTH}
                height={WHITE_KEY_HEIGHT}
                rx={idx === 0 || idx === WHITE_KEYS.length - 1 ? 3 : 0}
                fill={fill}
                stroke="#2E2E2E"
                strokeWidth="0.9"
              />
              <VerticalPitchLabel
                text={key.pitch}
                cx={x + KEY_WIDTH / 2}
                startY={startY}
                stepY={stepY}
                fontSize={fontSize}
                fill={textFill}
              />
            </g>
          );
        })}

        {/* 黒鍵 */}
        {WHITE_KEYS.map((key, idx) => {
          if (!key.sharpPitch) return null;
          const x = (idx + 1) * KEY_WIDTH - BLACK_KEY_WIDTH / 2;
          const isChestPeak = normalizedChest === key.sharpPitch;
          const isFalsettoPeak = normalizedFalsetto === key.sharpPitch;
          const isPeak = isChestPeak || isFalsettoPeak;

          const fill = isFalsettoPeak
            ? '#9333EA'
            : isChestPeak
              ? '#DC2626'
              : '#1E1E1E';
          const textFill = isPeak ? '#FFFFFF' : '#E0E0E0';

          const charsCount = key.sharpPitch.length;
          const fontSize = charsCount <= 4 ? 8.2 : 7.3;
          const stepY = charsCount <= 4 ? 9.8 : 7.7;
          const blockHeight = (charsCount - 1) * stepY;
          const startY = 8.5 + (BLACK_KEY_HEIGHT - 12 - blockHeight) / 2;

          return (
            <g key={key.sharpPitch}>
              <rect
                x={x}
                y={0}
                width={BLACK_KEY_WIDTH}
                height={BLACK_KEY_HEIGHT}
                rx="2"
                fill={fill}
                stroke="#121212"
                strokeWidth="0.9"
              />
              <VerticalPitchLabel
                text={key.sharpPitch}
                cx={x + BLACK_KEY_WIDTH / 2}
                startY={startY}
                stepY={stepY}
                fontSize={fontSize}
                fill={textFill}
              />
            </g>
          );
        })}

        {/* 外枠の仕上げ線 */}
        <rect
          x={0.5}
          y={0.5}
          width={TOTAL_WIDTH - 1}
          height={WHITE_KEY_HEIGHT - 1}
          rx={6}
          fill="none"
          stroke="#2E2E2E"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
