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
    try {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      console.log('File dropped');
      
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const file = e.dataTransfer.files[0];
        console.log('Dropped file:', {
          name: file.name,
          type: file.type,
          size: file.size
        });
        handleFileSelection(file);
      } else {
        console.warn('No files in drop event');
      }
    } catch (error) {
      console.error('Error in drop handler:', error);
      alert('Error processing dropped file. Please try clicking to upload instead.');
    }
  };

  const handleFileSelection = (file: File) => {
    try {
      // Enhanced validation
      if (!file) {
        console.error('No file selected');
        return;
      }

      // Validate file type with more robust checking
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const isValidType = file.type && allowedTypes.includes(file.type.toLowerCase());
      const hasValidExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
      
      if (!isValidType && !hasValidExtension) {
        alert('Please select a valid image file (JPG, PNG, GIF, WEBP)');
        console.error('Invalid file type:', file.type, 'Name:', file.name);
        return;
      }

      // Validate file size
      const fileSizeInMB = file.size / (1024 * 1024);
      if (fileSizeInMB > maxSize) {
        alert(`File size must be less than ${maxSize}MB. Current size: ${fileSizeInMB.toFixed(2)}MB`);
        console.error('File too large:', fileSizeInMB, 'MB');
        return;
      }

      // Additional validation for very small files (likely corrupted)
      if (file.size < 100) {
        alert('Selected file appears to be corrupted or empty');
        console.error('File too small:', file.size, 'bytes');
        return;
      }

      console.log('File validation passed:', {
        name: file.name,
        type: file.type,
        size: `${fileSizeInMB.toFixed(2)}MB`
      });

      onImageSelect(file);
    } catch (error) {
      console.error('Error in file selection:', error);
      alert('Error selecting file. Please try again.');
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const files = e.target.files;
      console.log('File input triggered:', { filesLength: files?.length });
      
      if (!files || files.length === 0) {
        console.warn('No files selected from input');
        return;
      }

      const file = files[0];
      console.log('File selected from input:', {
        name: file.name,
        type: file.type,
        size: file.size
      });

      handleFileSelection(file);
      
      // Reset input value to allow selecting the same file again if needed
      e.target.value = '';
    } catch (error) {
      console.error('Error handling file input:', error);
      alert('Error processing selected file. Please try again.');
    }
  };

  const openFileDialog = () => {
    try {
      console.log('Opening file dialog...');
      if (fileInputRef.current) {
        fileInputRef.current.click();
      } else {
        console.error('File input ref not available');
        alert('File picker not available. Please refresh the page and try again.');
      }
    } catch (error) {
      console.error('Error opening file dialog:', error);
      alert('Unable to open file picker. Please try refreshing the page.');
    }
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
          multiple={false}
          capture="environment"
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
          <div className="space-y-4">
            <div className="flex justify-center">
              <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div className="text-center">
              <p className="text-white font-medium mb-2">Click to upload or drag and drop</p>
              <p className="text-slate-400 text-sm mb-3">PNG, JPG, JPEG up to {maxSize}MB</p>
              
              {/* Alternative Upload Button for Better Compatibility */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openFileDialog();
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 inline-flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Choose File
              </button>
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