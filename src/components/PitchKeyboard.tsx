import { getPitchIndex, normalizePitch } from '../utils/pitch';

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
const ARROW_AREA_HEIGHT = 24;
const WHITE_KEY_HEIGHT = 96;
const BLACK_KEY_WIDTH = 13.8;
const BLACK_KEY_HEIGHT = 52;
const TOTAL_HEIGHT = ARROW_AREA_HEIGHT + WHITE_KEY_HEIGHT;

const MIN_DISPLAY_INDEX = getPitchIndex(WHITE_KEYS[0].pitch) ?? 0;
const MAX_DISPLAY_INDEX =
  getPitchIndex(WHITE_KEYS[WHITE_KEYS.length - 1].pitch) ?? 0;

/**
 * 音名に対応する鍵盤中央の X 座標を返す（範囲外は端へクランプ）
 */
function getPitchCenterX(pitch: string | null): number | null {
  if (!pitch) return null;
  const idx = getPitchIndex(pitch);
  if (idx === null) return null;

  if (idx < MIN_DISPLAY_INDEX) return 4;
  if (idx > MAX_DISPLAY_INDEX) return TOTAL_WIDTH - 4;

  for (let i = 0; i < WHITE_KEYS.length; i += 1) {
    if (WHITE_KEYS[i].pitch === pitch) {
      return i * KEY_WIDTH + KEY_WIDTH / 2;
    }
    if (WHITE_KEYS[i].sharpPitch === pitch) {
      return (i + 1) * KEY_WIDTH;
    }
  }
  return null;
}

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

/**
 * 上部の ←─── ラベル ───→ 範囲矢印を描画する
 */
function RangeArrow({
  x1,
  x2,
  label,
  stroke,
  textFill,
}: {
  x1: number;
  x2: number;
  label: string;
  stroke: string;
  textFill: string;
}) {
  const safeX1 = Math.min(x1, x2);
  const safeX2 = Math.max(x1, x2);
  const span = safeX2 - safeX1;
  if (span < 4) return null;

  const lineY = 16;
  const midX = (safeX1 + safeX2) / 2;
  const head = Math.min(4.2, span / 3);

  return (
    <g>
      {/* ラベル（矢印ラインのすぐ上） */}
      <text
        x={midX}
        y={9.5}
        textAnchor="middle"
        fill={textFill}
        fontSize="8.5"
        fontWeight={600}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        style={{ userSelect: 'none' }}
      >
        {label}
      </text>

      {/* 横ライン */}
      <line
        x1={safeX1 + 1}
        y1={lineY}
        x2={safeX2 - 1}
        y2={lineY}
        stroke={stroke}
        strokeWidth="1.2"
      />

      {/* 左矢頭 ← */}
      <polyline
        points={`${safeX1 + head},${lineY - 2.8} ${safeX1 + 0.8},${lineY} ${safeX1 + head},${lineY + 2.8}`}
        fill="none"
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 右矢頭 → */}
      <polyline
        points={`${safeX2 - head},${lineY - 2.8} ${safeX2 - 0.8},${lineY} ${safeX2 - head},${lineY + 2.8}`}
        fill="none"
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 右端（最高音）から鍵盤への目盛り線 */}
      <line
        x1={safeX2}
        y1={lineY}
        x2={safeX2}
        y2={ARROW_AREA_HEIGHT}
        stroke={stroke}
        strokeWidth="1"
        strokeDasharray="1.5 1.5"
      />
    </g>
  );
}

export function PitchKeyboard({ chestHigh, falsettoHigh }: PitchKeyboardProps) {
  const normalizedChest = normalizePitch(chestHigh);
  const normalizedFalsetto = normalizePitch(falsettoHigh);
  const chestX = getPitchCenterX(normalizedChest);
  const falsettoX = getPitchCenterX(normalizedFalsetto);

  const chestIdx = getPitchIndex(normalizedChest);
  const falsettoIdx = getPitchIndex(normalizedFalsetto);

  const hasChestRange = chestX !== null;
  const hasFalsettoRange =
    falsettoX !== null &&
    (chestIdx === null || (falsettoIdx !== null && falsettoIdx > chestIdx));

  const falsettoStartX = hasChestRange ? chestX + 2 : 2;

  return (
    <div className="w-full">
      {/* 右上: 地声最高音・裏声最高音 */}
      <div className="mb-1 flex items-center justify-end gap-3 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
          <span className="text-[#A7A7A7] font-medium">地声最高音</span>
          <span>{normalizedChest ?? 'なし'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#9333EA]" />
          <span className="text-[#A7A7A7] font-medium">裏声最高音</span>
          <span>{normalizedFalsetto ?? 'なし'}</span>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${TOTAL_WIDTH} ${TOTAL_HEIGHT}`}
        className="block w-full"
        role="img"
        aria-label={`音域鍵盤 地声最高音 ${normalizedChest ?? 'なし'} 裏声最高音 ${normalizedFalsetto ?? 'なし'}`}
      >
        {/* 上部 ←→ 範囲インジケーター */}
        {hasChestRange && (
          <RangeArrow
            x1={2}
            x2={chestX}
            label="地声"
            stroke="#FFFFFF"
            textFill="#FFFFFF"
          />
        )}

        {hasFalsettoRange && falsettoX !== null && (
          <RangeArrow
            x1={falsettoStartX}
            x2={falsettoX}
            label="裏声"
            stroke="#A7A7A7"
            textFill="#A7A7A7"
          />
        )}

        {/* 鍵盤本体 */}
        <g transform={`translate(0, ${ARROW_AREA_HEIGHT})`}>
          {/* 外枠背景 */}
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

            // 縦書き文字を白鍵下部（y=54〜94）にはみ出ない最大サイズで配置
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

          {/* 鍵盤外枠の仕上げ線 */}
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
        </g>
      </svg>
    </div>
  );
}
