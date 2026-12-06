import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, SwitchCamera } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { cameraErrorMessage } from './devicePermissions';

const MAX_MB = 8;

/**
 * Take a photo with the device camera (asked for only when "Open camera" is pressed), or pick an
 * image file. Calls onChange with a JPEG File, or null when cleared.
 */
export function CameraCapture({ value, onChange, facing = 'user', label = 'photo' }: { value: File | null; onChange: (f: File | null) => void; facing?: 'user' | 'environment'; label?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState(false);
  const [mode, setMode] = useState(facing);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setLive(false);
  }, []);

  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (!value) return setPreview(null);
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const start = async (facingMode = mode) => {
    setError(null);
    stop();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      setLive(true);
      onChange(null);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play().catch(() => undefined);
        }
      });
    } catch (err) {
      setError(cameraErrorMessage(err));
    }
  };

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d')?.drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError('The photo could not be taken. Try again.');
        onChange(new File([blob], `${label}-${Date.now()}.jpg`, { type: 'image/jpeg' }));
        stop();
      },
      'image/jpeg',
      0.9,
    );
  };

  return (
    <div className="space-y-3">
      {error && <Alert tone="warning">{error}</Alert>}
      <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900/95">
        {live ? (
          <video ref={video} playsInline muted className={`h-full w-full object-cover ${mode === 'user' ? '-scale-x-100' : ''}`} />
        ) : preview ? (
          <img src={preview} alt="Captured" className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-sm text-slate-300">
            <Camera className="h-8 w-8" /> No {label} yet
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {live ? (
          <>
            <Button leftIcon={<Camera className="h-4 w-4" />} onClick={capture}>
              Take photo
            </Button>
            <Button
              variant="outline"
              leftIcon={<SwitchCamera className="h-4 w-4" />}
              onClick={() => {
                const next = mode === 'user' ? 'environment' : 'user';
                setMode(next);
                void start(next);
              }}
            >
              Switch camera
            </Button>
            <Button variant="ghost" onClick={stop}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button variant={value ? 'outline' : 'primary'} leftIcon={value ? <RefreshCw className="h-4 w-4" /> : <Camera className="h-4 w-4" />} onClick={() => start()}>
              {value ? 'Retake' : 'Open camera'}
            </Button>
            <Button variant="outline" leftIcon={<ImagePlus className="h-4 w-4" />} onClick={() => fileInput.current?.click()}>
              Choose a photo
            </Button>
          </>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          capture={mode}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            if (!f.type.startsWith('image/')) return setError('Choose an image file.');
            if (f.size > MAX_MB * 1024 * 1024) return setError(`The image is larger than ${MAX_MB} MB.`);
            setError(null);
            onChange(f);
          }}
        />
      </div>
    </div>
  );
}
