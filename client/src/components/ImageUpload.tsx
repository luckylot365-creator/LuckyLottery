import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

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
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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
      setUploading(true);
      
      // Show processing notification
      toast({
        title: "Processing file...",
        description: `Checking ${file.name}`,
      });

      // Enhanced validation
      if (!file) {
        console.error('No file selected');
        toast({
          title: "Selection Error",
          description: "No file was selected. Please try again.",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      // Validate file type with more robust checking
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const isValidType = file.type && allowedTypes.includes(file.type.toLowerCase());
      const hasValidExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
      
      if (!isValidType && !hasValidExtension) {
        console.error('Invalid file type:', file.type, 'Name:', file.name);
        toast({
          title: "Invalid File Type",
          description: "Please select a valid image file (JPG, PNG, GIF, WEBP)",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      // Validate file size
      const fileSizeInMB = file.size / (1024 * 1024);
      if (fileSizeInMB > maxSize) {
        console.error('File too large:', fileSizeInMB, 'MB');
        toast({
          title: "File Too Large",
          description: `File size must be less than ${maxSize}MB. Your file is ${fileSizeInMB.toFixed(2)}MB`,
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      // Additional validation for very small files (likely corrupted)
      if (file.size < 100) {
        console.error('File too small:', file.size, 'bytes');
        toast({
          title: "Invalid File",
          description: "Selected file appears to be corrupted or empty",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      console.log('File validation passed:', {
        name: file.name,
        type: file.type,
        size: `${fileSizeInMB.toFixed(2)}MB`
      });

      // Success notification
      toast({
        title: "File Selected Successfully",
        description: `${file.name} (${fileSizeInMB.toFixed(2)}MB) is ready to upload`,
      });

      onImageSelect(file);
      setUploading(false);
    } catch (error) {
      console.error('Error in file selection:', error);
      toast({
        title: "Selection Error",
        description: "Error processing file. Please try again.",
        variant: "destructive",
      });
      setUploading(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const files = e.target.files;
      console.log('File input triggered:', { filesLength: files?.length });
      
      if (!files || files.length === 0) {
        console.warn('No files selected from input');
        toast({
          title: "No File Selected",
          description: "Please select a file to upload",
          variant: "destructive",
        });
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
      toast({
        title: "Input Error",
        description: "Error processing selected file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const openFileDialog = () => {
    try {
      console.log('Opening file dialog...');
      
      if (uploading) {
        toast({
          title: "Please Wait",
          description: "File processing in progress...",
        });
        return;
      }

      if (fileInputRef.current) {
        fileInputRef.current.click();
      } else {
        console.error('File input ref not available');
        toast({
          title: "System Error",
          description: "File picker not available. Please refresh the page and try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error opening file dialog:', error);
      toast({
        title: "System Error",
        description: "Unable to open file picker. Please refresh the page.",
        variant: "destructive",
      });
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
            {uploading ? (
              /* Loading State */
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                <p className="text-white font-medium">Processing file...</p>
                <p className="text-slate-400 text-sm">Please wait while we verify your image</p>
              </div>
            ) : (
              /* Normal Upload State */
              <>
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
                    disabled={uploading}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 inline-flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Choose File
                  </button>
                  
                  {/* Status Messages */}
                  <div className="mt-3 text-xs text-slate-500">
                    <p>💡 If upload fails, try refreshing the page</p>
                    <p>📱 Mobile users: Tap "Choose File" button</p>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      
      {selectedImage && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <div className="text-green-400 font-medium text-sm">✅ File Ready</div>
              <div className="text-green-300 text-xs">
                {selectedImage.name} ({(selectedImage.size / (1024 * 1024)).toFixed(2)}MB)
              </div>
            </div>
          </div>
        </div>
      )}
      
      {uploading && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></div>
            <div className="text-blue-400 text-sm">Processing file, please wait...</div>
          </div>
        </div>
      )}
    </div>
  );
}