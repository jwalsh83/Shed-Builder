import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import { XIcon } from './icons/XIcon';

interface ImageUploaderProps {
  onFilesChange: (files: File[]) => void;
  maxFiles?: number;
}

interface FilePreview {
  name: string;
  url: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onFilesChange, maxFiles = 5 }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const newFilePreviews = files.map(file => ({
      name: file.name,
      url: URL.createObjectURL(file)
    }));
    
    // Clean up old object URLs
    const oldUrls = filePreviews.map(p => p.url);
    const newUrls = new Set(newFilePreviews.map(p => p.url));
    oldUrls.forEach(url => {
        if (!newUrls.has(url)) {
            URL.revokeObjectURL(url);
        }
    });

    setFilePreviews(newFilePreviews);

    return () => {
      newFilePreviews.forEach(preview => URL.revokeObjectURL(preview.url));
    };
  }, [files]);


  const handleFiles = useCallback((incomingFiles: FileList | null) => {
    if (!incomingFiles) return;
    const newFiles = Array.from(incomingFiles).filter(file => file.type.startsWith('image/'));
    
    setFiles(prevFiles => {
      const combined = [...prevFiles, ...newFiles];
      const uniqueFiles = Array.from(new Map(combined.map(file => [file.name, file])).values());
      const limitedFiles = uniqueFiles.slice(0, maxFiles);
      onFilesChange(limitedFiles);
      return limitedFiles;
    });
  }, [maxFiles, onFilesChange]);

  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };
  
  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = '';
  };

  const handleRemoveFile = (fileName: string) => {
    setFiles(prevFiles => {
      const newFiles = prevFiles.filter(file => file.name !== fileName);
      onFilesChange(newFiles);
      return newFiles;
    });
  };

  return (
    <div className="flex flex-col space-y-4">
      <label
        htmlFor="image-upload"
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center w-full h-32 px-4 transition bg-white border-2 border-slate-300 border-dashed rounded-md appearance-none cursor-pointer hover:border-slate-400 focus:outline-none ${isDragging ? 'border-blue-500 bg-blue-50' : ''}`}
      >
        <div className="flex flex-col items-center space-y-2 text-center">
            <UploadIcon className="w-8 h-8 text-slate-400"/>
            <p className="text-sm text-slate-600">
                <span className="font-semibold text-blue-600">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500">Up to {maxFiles} images (PNG, JPG, WEBP)</p>
        </div>
        <input
          id="image-upload"
          name="image-upload"
          type="file"
          multiple
          accept="image/png, image/jpeg, image/webp"
          className="sr-only"
          onChange={handleFileChange}
          disabled={files.length >= maxFiles}
        />
      </label>

      {filePreviews.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
          {filePreviews.map((file) => (
            <div key={file.name} className="relative aspect-square">
              <img src={file.url} alt={file.name} className="object-cover w-full h-full rounded-md" />
              <button
                type="button"
                onClick={() => handleRemoveFile(file.name)}
                className="absolute top-1 right-1 p-0.5 bg-slate-800/60 text-white rounded-full hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-white"
                aria-label={`Remove ${file.name}`}
              >
                <XIcon className="w-3 h-3"/>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
