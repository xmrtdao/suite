import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Download, Image, Video, FileText, Upload, CheckCircle, AlertCircle } from 'lucide-react';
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
  const [dropStatus, setDropStatus] = useState<'idle' | 'dragging' | 'processing' | 'success' | 'error'>('idle');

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
    setDropStatus('processing');
    const pendingFiles = assetFiles.filter(f => f.status === 'idle');
    await Promise.all(pendingFiles.map(processFile));
    setIsProcessing(false);
    setDropStatus('success');
    setTimeout(() => setDropStatus('idle'), 3000);
    if (onAssetsProcessed) {
      onAssetsProcessed(assetFiles.filter(f => f.status === 'success'));
    }
  };

  const removeFile = (id: string) => {
    setAssetFiles(prev => prev.filter(f => f.id !== id));
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const newFiles: AssetFile[] = acceptedFiles.map(file => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'idle',
    }));
    setAssetFiles(prev => [...prev, ...newFiles]);
    setDropStatus('success');
    setTimeout(() => setDropStatus('idle'), 2000);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept,
    multiple: true,
    maxFiles,
    onDrop,
    noClick: true,
  });

  const handleBrowseClick = () => {
    open();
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
      
      <div 
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragActive ? 'border-blue-500 bg-blue-50' :
          dropStatus === 'success' ? 'border-green-500 bg-green-50' :
          dropStatus === 'error' ? 'border-red-500 bg-red-50' :
          'border-gray-300 hover:border-gray-400'
        }`}
        {...getRootProps()}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center h-[300px] w-full gap-4">
          <div className={`w-16 h-16 rounded-lg flex items-center justify-center border-2 border-dashed transition-colors ${
            isDragActive ? 'border-blue-500 bg-blue-100' :
            dropStatus === 'success' ? 'border-green-500 bg-green-100' :
            dropStatus === 'error' ? 'border-red-500 bg-red-100' :
            'border-gray-400 bg-gray-100'
          }`}>
            {isProcessing ? (
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-300 border-t-2 border-r-2 border-gray-300"></div>
            ) : dropStatus === 'success' ? (
              <CheckCircle className="w-8 h-8 text-green-600" />
            ) : dropStatus === 'error' ? (
              <AlertCircle className="w-8 h-8 text-red-600" />
            ) : (
              <Upload className="w-8 h-8 text-gray-400" />
            )}
          </div>
          
          <div className="text-center">
            <p className="text-lg font-medium text-gray-700">
              {isDragActive ? 'Drop files here' :
               isProcessing ? 'Processing...' :
               dropStatus === 'success' ? 'Files added!' :
               'Drag and drop files here'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              {isDragActive ? 'Release to upload' : 'or click to browse'}
            </p>
          </div>
          
          {!isDragActive && !isProcessing && (
            <Button variant="outline" size="sm" onClick={handleBrowseClick}>
              <Upload className="w-4 h-4 mr-2" /> Browse Files
            </Button>
          )}
        </div>

        {isDragActive && (
          <div className="absolute inset-0 bg-blue-900/20 backdrop-blur-sm flex items-center justify-center z-20 border border-blue-500/30 rounded-lg pointer-events-none">
            <div className="text-center text-white">
              <p className="text-lg font-medium">Drop files here</p>
              <p className="text-sm text-blue-100 mt-1">Release to upload</p>
            </div>
          </div>
        )}
      </div>

      {assetFiles.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-700">{assetFiles.length} file{assetFiles.length > 1 ? 's' : ''} added</p>
            <Button variant="ghost" size="sm" onClick={() => setAssetFiles([])} className="text-xs text-red-500">
              Clear all
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {assetFiles.map((file) => (
              <div key={file.id} className="relative group bg-gray-50 rounded-lg border border-gray-200 p-2">
                <button
                  onClick={() => removeFile(file.id)}
                  className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                  <X className="w-3 h-3" />
                </button>
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded flex items-center justify-center ${
                    file.status === 'success' ? 'bg-green-100' :
                    file.status === 'error' ? 'bg-red-100' :
                    file.status === 'processing' ? 'bg-blue-100' :
                    'bg-gray-100'
                  }`}>
                    {file.status === 'processing' ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-300 border-t-2 border-r-2 border-gray-300"></div>
                    ) : (
                      getIconForType(file.file.type)
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 truncate">{file.file.name}</p>
                    <p className="text-[10px] text-gray-500">{file.status}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetDropzone;
