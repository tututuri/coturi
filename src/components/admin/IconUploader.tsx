import React, { useState, useCallback } from 'react';
import { useDropzone, DropzoneOptions } from 'react-dropzone';
import { storage } from '../../lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { UploadCloud, X, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

interface IconUploaderProps {
  onSuccess: (url: string) => void;
  className?: string;
  defaultUrl?: string;
}

export default function IconUploader({ onSuccess, className, defaultUrl }: IconUploaderProps) {
  const [preview, setPreview] = useState<string | null>(defaultUrl || null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('File must be less than 2MB');
      return;
    }

    setError('');
    setUploading(true);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    // Upload to Firebase Storage
    const storageRef = ref(storage, `uploads/icons/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const prog = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setProgress(prog);
      },
      (error) => {
        console.error(error);
        setError('Upload failed: ' + error.message);
        setUploading(false);
        setPreview(defaultUrl || null);
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          onSuccess(downloadURL);
          setUploading(false);
        });
      }
    );
  }, [onSuccess, defaultUrl]);

  const dropzoneOptions: any = {
    onDrop,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
      'image/svg+xml': ['.svg']
    },
    maxFiles: 1,
    disabled: uploading,
    multiple: false
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone(dropzoneOptions as any);

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent opening dropzone
    setPreview(null);
    onSuccess('');
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div 
        {...getRootProps()} 
        className={cn(
          "relative flex items-center justify-center w-full h-32 rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden",
          isDragActive ? "border-primary bg-primary/5" : "border-border dark:border-border-dark bg-background dark:bg-background hover:bg-surface/50",
          error ? "border-error" : ""
        )}
      >
        <input {...getInputProps()} />
        
        {preview && !uploading ? (
          <>
            <img src={preview} alt="Upload preview" className="h-full object-contain p-2" />
            <button 
              type="button"
              onClick={handleClear}
              className="absolute top-2 right-2 p-1 bg-surface dark:bg-surface-dark rounded-full shadow-md text-text-muted hover:text-error transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : uploading ? (
          <div className="flex flex-col items-center gap-2 text-primary">
            <Loader2 className="w-6 h-6 animate-spin" />
            <div className="w-24 h-1 bg-border rounded-full overflow-hidden mt-2">
               <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="text-xs font-medium">{Math.round(progress)}%</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-text-muted px-4 text-center">
            <UploadCloud className="w-8 h-8 opacity-50" />
            <p className="text-xs font-medium">Drag icon here, or click to select</p>
            <p className="text-[10px]">PNG, JPG, WEBP, SVG (max 2MB)</p>
          </div>
        )}
      </div>
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  );
}
