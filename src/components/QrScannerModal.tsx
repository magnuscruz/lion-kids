import { useEffect, useRef, useState } from 'react';
import { Camera, QrCode, X } from 'lucide-react';

interface QrScannerModalProps {
  onScan: (rawValue: string) => void;
  onClose: () => void;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}

export function QrScannerModal({ onScan, onClose }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [cameraStatus, setCameraStatus] = useState<string>('Iniciando câmara...');
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId: number | null = null;
    let stopped = false;

    const startCamera = async () => {
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('Câmara indisponível neste dispositivo. Use o leitor USB ou cole o código abaixo.');
        return;
      }

      if (!BarcodeDetectorCtor) {
        setCameraStatus('Leitura por câmara requer Chrome/Edge/Android. Use o leitor USB ou digite abaixo.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraActive(true);
        setCameraStatus('Aponte a câmara para o QR Code do crachá ou da etiqueta...');

        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });

        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                stopped = true;
                stream?.getTracks().forEach((t) => t.stop());
                onScan(codes[0].rawValue);
                return;
              }
            }
          } catch {
            // Ignore transient frame detection errors
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setCameraStatus('Permissão da câmara negada ou indisponível. Use o leitor USB ou digite abaixo.');
      }
    };

    startCamera();

    return () => {
      stopped = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [onScan]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    onScan(manualInput.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Ler Crachá ou Etiqueta</h3>
              <p className="text-xs text-slate-500">Câmara ou leitor QR/pistola USB</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mb-3 overflow-hidden rounded-xl bg-slate-950">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-56 w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          {!cameraActive && (
            <div className="flex h-40 flex-col items-center justify-center gap-2 px-4 text-center text-xs text-slate-300">
              <Camera className="h-7 w-7 text-slate-500" />
              <p>{cameraStatus}</p>
            </div>
          )}
          {cameraActive && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-36 w-36 rounded-2xl border-2 border-amber-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>
          )}
        </div>

        <form onSubmit={handleManualSubmit} className="space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Leitor USB / Código Manual
          </label>
          <div className="flex gap-2">
            <input
              autoFocus
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Bipe o QR (LIONKIDS:...) ou digite o código (ex: A42)"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Ler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
