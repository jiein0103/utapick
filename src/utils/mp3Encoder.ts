import { Mp3Encoder } from '@breezystack/lamejs';

function floatToInt16(float32: Float32Array): Int16Array {
  const output = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    output[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return output;
}

interface AudioContextWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

/**
 * 録音された音声 Blob（webm / mp4 等）をデコードし、128kbps の MP3 Blob に変換する。
 */
export async function encodeBlobToMp3(sourceBlob: Blob): Promise<Blob> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as AudioContextWindow).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('このブラウザは MP3 変換（Web Audio API）に対応していません。');
  }

  const audioContext = new AudioCtx();
  try {
    const arrayBuffer = await sourceBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));

    const channels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels));
    const sampleRate = audioBuffer.sampleRate;
    const kbps = 128;

    const encoder = new Mp3Encoder(channels, sampleRate, kbps);
    const leftPcm = floatToInt16(audioBuffer.getChannelData(0));
    const rightPcm =
      channels > 1 ? floatToInt16(audioBuffer.getChannelData(1)) : undefined;

    const blockSize = 1152;
    const mp3Chunks: BlobPart[] = [];

    for (let i = 0; i < leftPcm.length; i += blockSize) {
      const leftChunk = leftPcm.subarray(i, i + blockSize);
      const rightChunk = rightPcm
        ? rightPcm.subarray(i, i + blockSize)
        : undefined;

      const encoded =
        channels > 1 && rightChunk
          ? encoder.encodeBuffer(leftChunk, rightChunk)
          : encoder.encodeBuffer(leftChunk);

      if (encoded.length > 0) {
        mp3Chunks.push(new Uint8Array(encoded));
      }
    }

    const flushed = encoder.flush();
    if (flushed.length > 0) {
      mp3Chunks.push(new Uint8Array(flushed));
    }

    return new Blob(mp3Chunks, { type: 'audio/mpeg' });
  } finally {
    try {
      await audioContext.close();
    } catch {
      // ignore close errors
    }
  }
}
