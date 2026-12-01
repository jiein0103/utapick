import { useCallback, useEffect, useRef, useState } from 'react';

export interface RecordedAudio {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: string;
  durationSec: number;
  suggestedBaseName: string;
}

interface CandidateMime {
  mimeType: string;
  extension: string;
}

const CANDIDATE_MIMES: CandidateMime[] = [
  { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
  { mimeType: 'audio/webm', extension: 'webm' },
  { mimeType: 'audio/mp4;codecs=mp4a.40.2', extension: 'm4a' },
  { mimeType: 'audio/mp4', extension: 'm4a' },
  { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
];

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

interface WakeLockNavigatorLike {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

function detectSupportedMime(): CandidateMime | null {
  if (typeof MediaRecorder === 'undefined') return null;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return null;

  for (const candidate of CANDIDATE_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // ignore unsupported check errors
    }
  }
  return null;
}

function inferExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('mp4') || lower.includes('aac') || lower.includes('m4a')) {
    return 'm4a';
  }
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('mpeg') || lower.includes('mp3')) return 'mp3';
  return 'webm';
}

export function sanitizeAudioFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function buildTimestampStamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}_${hh}${mm}`;
}

export function formatRecordingDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface UseAudioRecorderOptions {
  onError?: (message: string) => void;
}

export function useAudioRecorder({ onError }: UseAudioRecorderOptions = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudio | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const suggestedBaseNameRef = useRef<string>('');
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const recordedUrlRef = useRef<string | null>(null);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = wakeLockRef.current;
    wakeLockRef.current = null;
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // ignore wake lock release errors
      }
    }
  }, []);

  const acquireWakeLock = useCallback(async () => {
    const nav = navigator as unknown as WakeLockNavigatorLike;
    if (!nav.wakeLock) return;
    try {
      wakeLockRef.current = await nav.wakeLock.request('screen');
    } catch {
      // Wake Lock is optional; ignore if browser denies it
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopMediaTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const discardRecording = useCallback(() => {
    if (recordedUrlRef.current) {
      URL.revokeObjectURL(recordedUrlRef.current);
      recordedUrlRef.current = null;
    }
    setRecordedAudio(null);
  }, []);

  // 画面復帰時に録音中なら Wake Lock を再取得
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isRecording) {
        void acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRecording, acquireWakeLock]);

  // アンマウント時の後始末
  useEffect(() => {
    return () => {
      stopTimer();
      stopMediaTracks();
      void releaseWakeLock();
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current);
        recordedUrlRef.current = null;
      }
    };
  }, [stopTimer, stopMediaTracks, releaseWakeLock]);

  const startRecording = useCallback(
    async (songTitle?: string | null) => {
      if (isRecording) return;

      if (
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function' ||
        typeof MediaRecorder === 'undefined'
      ) {
        onError?.(
          'このブラウザは録音機能に対応していません。Safari または Chrome の最新版でお試しください。'
        );
        return;
      }

      // 既存の未保存録音があれば解放
      discardRecording();

      let stream: MediaStream;
      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
            },
          });
        } catch {
          // 制約指定が端末側で拒否された場合はデフォルト設定で再試行
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          onError?.(
            'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。'
          );
        } else if (err instanceof DOMException && err.name === 'NotFoundError') {
          onError?.('使用できるマイクが見つかりませんでした。');
        } else {
          onError?.('マイクの起動に失敗しました。');
        }
        return;
      }

      const detected = detectSupportedMime();
      let recorder: MediaRecorder;
      try {
        recorder = detected
          ? new MediaRecorder(stream, { mimeType: detected.mimeType })
          : new MediaRecorder(stream);
      } catch {
        try {
          recorder = new MediaRecorder(stream);
        } catch {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          onError?.('録音の初期化に失敗しました。');
          return;
        }
      }

      const baseLabel = songTitle?.trim()
        ? sanitizeAudioFileName(songTitle)
        : 'UtaPick録音';
      suggestedBaseNameRef.current = `${baseLabel}_${buildTimestampStamp()}`;

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsedSec(0);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopTimer();
        stopMediaTracks();
        void releaseWakeLock();
        setIsRecording(false);

        const actualMime =
          recorder.mimeType || detected?.mimeType || 'audio/webm';
        const extension =
          detected?.extension || inferExtensionFromMime(actualMime);
        const blob = new Blob(chunksRef.current, { type: actualMime });
        chunksRef.current = [];
        recorderRef.current = null;

        if (blob.size === 0) {
          onError?.('録音データが取得できませんでした。');
          return;
        }

        const url = URL.createObjectURL(blob);
        recordedUrlRef.current = url;
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAtRef.current) / 1000)
        );

        setRecordedAudio({
          blob,
          url,
          mimeType: actualMime,
          extension,
          durationSec,
          suggestedBaseName: suggestedBaseNameRef.current,
        });
      };

      recorder.onerror = () => {
        stopTimer();
        stopMediaTracks();
        void releaseWakeLock();
        recorderRef.current = null;
        chunksRef.current = [];
        setIsRecording(false);
        onError?.('録音中にエラーが発生しました。');
      };

      try {
        recorder.start(1000);
      } catch {
        stopMediaTracks();
        recorderRef.current = null;
        onError?.('録音を開始できませんでした。');
        return;
      }

      setIsRecording(true);
      void acquireWakeLock();
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 250);
    },
    [
      isRecording,
      discardRecording,
      onError,
      stopTimer,
      stopMediaTracks,
      releaseWakeLock,
      acquireWakeLock,
    ]
  );

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        stopTimer();
        stopMediaTracks();
        void releaseWakeLock();
        setIsRecording(false);
      }
    }
  }, [stopTimer, stopMediaTracks, releaseWakeLock]);

  return {
    isRecording,
    elapsedSec,
    recordedAudio,
    startRecording,
    stopRecording,
    discardRecording,
  };
}
