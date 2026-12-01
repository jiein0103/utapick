import { useCallback, useEffect, useRef, useState } from 'react';
import { encodeBlobToMp3 } from '../utils/mp3Encoder';
import {
  saveRecordingToFolder,
  writeMp3ToLocalFolder,
  type DirectoryHandleLike,
  type StoredRecording,
} from '../utils/recordingStorage';

const CANDIDATE_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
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

function detectSupportedMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return null;

  for (const mimeType of CANDIDATE_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        return mimeType;
      }
    } catch {
      // ignore
    }
  }
  return null;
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
  localFolderHandle?: DirectoryHandleLike | null;
  onSaved?: (recording: StoredRecording, savedToLocalFolder: boolean) => void;
  onError?: (message: string) => void;
}

export function useAudioRecorder({
  localFolderHandle = null,
  onSaved,
  onError,
}: UseAudioRecorderOptions = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const suggestedBaseNameRef = useRef<string>('');
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const localFolderHandleRef = useRef<DirectoryHandleLike | null>(
    localFolderHandle
  );
  const onSavedRef = useRef(onSaved);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    localFolderHandleRef.current = localFolderHandle;
  }, [localFolderHandle]);

  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = wakeLockRef.current;
    wakeLockRef.current = null;
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // ignore
      }
    }
  }, []);

  const acquireWakeLock = useCallback(async () => {
    const nav = navigator as unknown as WakeLockNavigatorLike;
    if (!nav.wakeLock) return;
    try {
      wakeLockRef.current = await nav.wakeLock.request('screen');
    } catch {
      // optional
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
    };
  }, [stopTimer, stopMediaTracks, releaseWakeLock]);

  const startRecording = useCallback(
    async (songTitle?: string | null) => {
      if (isRecording || isEncoding) return;

      if (
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function' ||
        typeof MediaRecorder === 'undefined'
      ) {
        onErrorRef.current?.(
          'このブラウザは録音機能に対応していません。Safari または Chrome の最新版でお試しください。'
        );
        return;
      }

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
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          onErrorRef.current?.(
            'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。'
          );
        } else if (err instanceof DOMException && err.name === 'NotFoundError') {
          onErrorRef.current?.('使用できるマイクが見つかりませんでした。');
        } else {
          onErrorRef.current?.('マイクの起動に失敗しました。');
        }
        return;
      }

      const detectedMime = detectSupportedMime();
      let recorder: MediaRecorder;
      try {
        recorder = detectedMime
          ? new MediaRecorder(stream, { mimeType: detectedMime })
          : new MediaRecorder(stream);
      } catch {
        try {
          recorder = new MediaRecorder(stream);
        } catch {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          onErrorRef.current?.('録音の初期化に失敗しました。');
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
          recorder.mimeType || detectedMime || 'audio/webm';
        const rawBlob = new Blob(chunksRef.current, { type: actualMime });
        chunksRef.current = [];
        recorderRef.current = null;

        if (rawBlob.size === 0) {
          onErrorRef.current?.('録音データが取得できませんでした。');
          return;
        }

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAtRef.current) / 1000)
        );
        const title = suggestedBaseNameRef.current;

        setIsEncoding(true);
        void (async () => {
          try {
            const mp3Blob = await encodeBlobToMp3(rawBlob);
            const stored: StoredRecording = {
              id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              title,
              createdAt: new Date().toISOString(),
              durationSec,
              sizeBytes: mp3Blob.size,
              blob: mp3Blob,
            };

            await saveRecordingToFolder(stored);

            let savedToLocalFolder = false;
            if (localFolderHandleRef.current) {
              savedToLocalFolder = await writeMp3ToLocalFolder(
                localFolderHandleRef.current,
                stored.title,
                mp3Blob
              );
            }

            onSavedRef.current?.(stored, savedToLocalFolder);
          } catch (err) {
            const msg =
              err instanceof Error
                ? err.message
                : 'MP3 への変換・保存に失敗しました。';
            onErrorRef.current?.(msg);
          } finally {
            setIsEncoding(false);
          }
        })();
      };

      recorder.onerror = () => {
        stopTimer();
        stopMediaTracks();
        void releaseWakeLock();
        recorderRef.current = null;
        chunksRef.current = [];
        setIsRecording(false);
        onErrorRef.current?.('録音中にエラーが発生しました。');
      };

      try {
        recorder.start(1000);
      } catch {
        stopMediaTracks();
        recorderRef.current = null;
        onErrorRef.current?.('録音を開始できませんでした。');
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
      isEncoding,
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
    isEncoding,
    elapsedSec,
    startRecording,
    stopRecording,
  };
}
