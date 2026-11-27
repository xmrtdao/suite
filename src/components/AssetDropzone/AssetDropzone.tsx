import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Download, Image, Video, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AssetFile {
  id: string;
  file: File;
  previewUrl: string;
  status: 'idle' | 'processing' | 'success' | 'error';
  error?: string;
}

interface AssetDropzoneProps {
  onAssetsProcessed?: (files: AssetFile[]) => void;
  accept?: string[];
  maxFiles?: number;
}

const AssetDropzone: React.FC<AssetDropzoneProps> = ({ 
  onAssetsProcessed, 
  accept = ['image/*', 'application/pdf', 'video/*', 'application/json', 'application/zip'], 
  maxFiles = 20 
}) => {
  const [assetFiles, setAssetFiles] = useState<AssetFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const newFiles: AssetFile[] = acceptedFiles.map(file => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'idle',
    }));
    setAssetFiles(prev => [...prev, ...newFiles]);
    if (onAssetsProcessed) onAssetsProcessed([...prev, ...newFiles]);
  }, []);

  const processFile = async (file: AssetFile) => {
    setAssetFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'processing' } : f));
    try {
      const formData = new FormData();
      formData.append('file', file.file);
      formData.append('filename', file.file.name);
      formData.append('type', file.file.type);

      const response = await fetch('/api/relay-tool/process-asset', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') },
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to process asset');
      const result = await response.json();

      setAssetFiles(prev => prev.map(f => f.id === file.id ? { 
        ...f, 
        status: 'success', 
        previewUrl: result.previewUrl || file.previewUrl,
        error: result.error
      } : f));
    } catch (error) {
      setAssetFiles(prev => prev.map(f => f.id === file.id ? { 
        ...f, 
        status: 'error', 
        error: error.message 
      } : f));
    }
  };

  const processAll = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    const pendingFiles = assetFiles.filter(f => f.status === 'idle');
    await Promise.all(pendingFiles.map(processFile));
    setIsProcessing(false);
  };

  const removeFile = (id: string) => {
    setAssetFiles(prev => prev.filter(f => f.id !== id));
  };

  const getIconForType = (type: string) => {
    if (type.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (type.startsWith('video/')) return <Video className="h-4 w-4" />;
    if (type.includes('pdf')) return <FileText className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-3">
        <CardTitle className="text-sm font-medium">{isProcessing ? 'Processing Assets' : 'Asset Dropzone'}</CardTitle>
        <Button size="sm" onClick={processAll} disabled={isProcessing || assetFiles.length === 0} className="ml-2">
          {isProcessing ? 'Processing...' : 'Process All Assets'}
        </Button>
      </div>
      
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer transition-all duration-300" {...getRootProps()}>
        <div className="flex flex-col items-center justify-center h-[300px] w-[300px] border-2 border-dashed border-gray-300 rounded-lg cursor-pointer transition-all duration-300" {...getInputProps()}>
          <div className="flex flex-col items-center justify-center h-full w-full border-2 border-dashed border-gray-300 rounded-lg p-6 text-gray-500" {...getInputProps()}>
            <div className="text-center mb-4">
              <p className="text-lg">Drag and drop files here, or click to browse</p>
              <input type="file" className="hidden" {...getInputProps()} />
            </div>
            
            {isDragActive && (
              <div className="bg-gray-50 p-4 rounded-lg text-center text-sm text-gray-600">
                <p>Drop files here</p>
              </div>
            )}
            
            {isDropAccepted && (
              <div className="flex items-center justify-center mb-4">
                <div className="flex-1">
                  <p className="text-sm text-gray-600">Drop files here or click to browse</p>
                </div>
                <div className="flex-1 text-center">
                  <Button variant="outline" size="sm" disabled={isProcessing} onClick={() => handleFileChange(assetFiles.map(f => f.file))}>
                    Add Files
                  </Button>
                </div>
              </div>
            )}
            
            {assetFiles.length > 0 && (
              <div className="mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                  {assetFiles.map((file, index) => (
                    <div key={file.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 h-full">
                      <div className="flex items-start w-32">
                        <div className={`w-12 h-12 rounded-lg overflow-hidden ${file.status === 'success' ? 'bg-green-100' : file.status === 'error' ? 'bg-red-100' : 'bg-gray-100'}`}>
                          {file.status === 'processing' && (
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-300 border-t-2 border-r-2 border-gray-300"></div>
                          )}
                          {file.status === 'success' && (
                            <div className="h-8 w-8 border-2 border-green-300 border-t-2 border-r-2 border-gray-300"></div>
                          )}
                          {file.status === 'error' && (
                            <div className="h-8 w-8 border-2 border-red-300 border-t-2 border-r-2 border-gray-300"></div>
                          )}
                        </div>
                        <img src={file.previewUrl} alt={file.file.name} className="h-full w-full object-cover rounded-lg" style={{ objectFit: 'cover' }} />
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex-1 min-w-60">
                          <p className="text-sm text-gray-700 truncate">{file.file.name}</p>
                          <p className="text-xs text-gray-500 mt-1 text-center">{file.status}</p>
                        </div>
                        <button onClick={() => removeFile(file.id)} className="text-red-500 hover:text-red-700 ml-1">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetDropzone;
