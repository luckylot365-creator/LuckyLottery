import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';

interface ImageUploadProps {
  label: string;
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
  selectedImage?: File | null;
  imagePreview?: string | null;
  required?: boolean;
  accept?: string;
  maxSize?: number; // in MB
  className?: string;
}

export function ImageUpload({
  label,
  onImageSelect,
  onImageRemove,
  selectedImage,
  imagePreview,
  required = false,
  accept = "image/*",
  maxSize = 10,
  className = ""
}: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFileSelection(file);
    }
  };

  const handleFileSelection = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size
    const fileSizeInMB = file.size / (1024 * 1024);
    if (fileSizeInMB > maxSize) {
      alert(`File size must be less than ${maxSize}MB`);
      return;
    }

    onImageSelect(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <label className="block text-white font-medium">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      
      {/* File Upload Area */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all
          ${dragActive 
            ? 'border-yellow-400 bg-yellow-400/10' 
            : 'border-slate-600 hover:border-slate-500 bg-slate-800/50'
          }
          ${selectedImage ? 'border-green-500' : ''}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileInput}
          className="hidden"
        />
        
        {imagePreview ? (
          <div className="space-y-3">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-w-full max-h-48 mx-auto rounded-lg"
            />
            <div className="flex gap-2 justify-center">
              <Button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openFileDialog();
                }}
                className="luckylottery-button-secondary"
              >
                Change Image
              </Button>
              <Button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageRemove();
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-center">
              <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div>
              <p className="text-white font-medium">Click to upload or drag and drop</p>
              <p className="text-slate-400 text-sm">PNG, JPG, JPEG up to {maxSize}MB</p>
            </div>
          </div>
        )}
      </div>
      
      {selectedImage && (
        <div className="text-sm text-slate-400">
          Selected: {selectedImage.name} ({(selectedImage.size / (1024 * 1024)).toFixed(2)}MB)
        </div>
      )}
    </div>
  );
}