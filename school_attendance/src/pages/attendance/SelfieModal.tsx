import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { errorMessage } from '@/api/errors';
import { Alert, Button, Checkbox, Modal } from '@/components/ui';
import { CameraCapture } from './CameraCapture';
import { readLocation } from './devicePermissions';

/**
 * Generic check-in / check-out dialog: front-camera selfie (or a chosen photo) and, for check-in,
 * an optional location asked only when submitting. `submit` must throw when the server refuses;
 * the dialog then shows the server's message and stays open.
 */
export function SelfieModal({
  mode,
  onClose,
  submit,
  onDone,
}: {
  mode: 'in' | 'out' | null;
  onClose: () => void;
  submit: (photo: File, location: string | undefined) => Promise<unknown>;
  onDone: () => void;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [withLocation, setWithLocation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setPhoto(null);
    setError(null);
    setNote(null);
    onClose();
  };

  const send = async () => {
    if (!photo || busy || !mode) return;
    setBusy(true);
    setError(null);
    try {
      let location: string | undefined;
      if (mode === 'in' && withLocation) {
        try {
          location = await readLocation();
        } catch (err) {
          setNote((err as Error).message);
        }
      }
      await submit(photo, location);
      setPhoto(null);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={mode !== null}
      onClose={close}
      busy={busy}
      title={mode === 'in' ? 'Check in' : 'Check out'}
      description="Take a clear selfie facing the camera. It is compared with your profile photo by the server."
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} disabled={!photo} onClick={send}>
            {mode === 'in' ? 'Check in' : 'Check out'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {note && <Alert tone="warning">{note}</Alert>}
        <CameraCapture value={photo} onChange={setPhoto} facing="user" label="selfie" />
        {mode === 'in' && (
          <Checkbox
            label={
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Add my location
              </span>
            }
            description="The browser asks for permission. It is saved with the attendance."
            checked={withLocation}
            onChange={(e) => setWithLocation(e.target.checked)}
          />
        )}
      </div>
    </Modal>
  );
}
