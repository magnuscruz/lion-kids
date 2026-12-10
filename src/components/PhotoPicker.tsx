import { useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { compressAndUploadPhoto } from '../utils/photoUpload';

interface PhotoPickerProps {
  value?: string;
  onChange: (url: string) => void;
  churchId?: string;
  label?: string;
}

export function PhotoPicker({ value, onChange, churchId = 'ch-1', label = 'Foto' }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await compressAndUploadPhoto(file, churchId);
      onChange(url);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleFile}
        className="hidden"
      />
      {value ? (
        <div className="relative h-12 w-12 shrink-0">
          <img
            src={value}
            alt={label}
            className="h-12 w-12 rounded-full border border-slate-200 object-cover"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute -right-1 -top-1 rounded-full bg-slate-900 p-0.5 text-white hover:bg-rose-600"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-amber-400 hover:text-amber-600"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-5 w-5" />}
        </button>
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        {uploading ? 'Enviando...' : value ? `Trocar ${label}` : `Adicionar ${label}`}
      </button>
    </div>
  );
}
