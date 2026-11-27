import React, { useState, useCallback, useRef } from 'react';
import { X, Download, Image, Video, FileText, Palette, Film, Layers, Bot, Globe, Cloud, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { assetProcessingService, type AssetGroup, type Template, type ProcessedAsset } from '@/services/assetProcessingService';

interface TemplateGalleryProps {
  onAssetGenerated?: (asset: any) => void;
}

interface DesignerSpecs {
  width: number;
  height: number;
  dpi?: number;
  colorSpace: string;
  bleed?: number;
}

const TemplateGallery: React.FC<TemplateGalleryProps> = ({ onAssetGenerated }) => {
  const [groups, setGroups] = useState<AssetGroup[]>(assetProcessingService.getGroups());
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const [designerSpecs, setDesignerSpecs] = useState<DesignerSpecs>({
    width: 2480,
    height: 3508,
    dpi: 300,
    colorSpace: 'CMYK',
    bleed: 0.125,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [dropStatus, setDropStatus] = useState<'idle' | 'dragging' | 'processing' | 'success' | 'error'>('idle');
  const [processedCount, setProcessedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setDropStatus('processing');
    setProcessedCount(0);
    
    try {
      const processPromises = files.map(async (file) => {
        const result = await assetProcessingService.processAsset(file);
        setProcessedCount(prev => prev + 1);
        if (onAssetGenerated) onAssetGenerated(result);
        return result;
      });
      await Promise.all(processPromises);
      setGroups(assetProcessingService.getGroups());
      setDropStatus('success');
      setTimeout(() => setDropStatus('idle'), 3000);
    } catch (error) {
      console.error('[TemplateGallery] Asset processing failed:', error);
      setDropStatus('error');
      setTimeout(() => setDropStatus('idle'), 3000);
    } finally {
      setIsProcessing(false);
    }
  }, [onAssetGenerated]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDropStatus('dragging');
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDropStatus('idle');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDropStatus('idle');
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      processFiles(files);
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [processFiles]);

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleGenerate = (template: Template) => {
    setActiveTemplate(template);
    setDesignerSpecs(template.designerSpecs);
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Dropzone Section */}
      <Card className="glass-card overflow-hidden border-amber-200/30 relative">
        <div className="absolute top-2 left-2 z-10 flex gap-1 bg-black/50 px-2 py-1 rounded-lg">
          <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider bg-amber-200 px-1.5 py-0.5 rounded">
            AI Asset Intelligence
          </span>
        </div>
        
        <div className="flex items-center justify-between mb-3 p-3">
          <CardTitle className="text-xs font-medium flex items-center gap-2">
            <Cloud className="w-4 h-4 text-amber-500" /> Magic Asset Dropzone
          </CardTitle>
          <Button size="sm" onClick={handleBrowseClick} className="ml-2" disabled={isProcessing}>
            {isProcessing ? 'Processing...' : 'Browse'}
          </Button>
        </div>

        <div 
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
            dropStatus === 'dragging' ? 'border-blue-500 bg-blue-50' : 
            dropStatus === 'processing' ? 'border-amber-500 bg-amber-50' :
            dropStatus === 'success' ? 'border-green-500 bg-green-50' :
            dropStatus === 'error' ? 'border-red-500 bg-red-50' :
            'border-amber-200/50 hover:border-amber-300/60'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
        >
          <input 
            ref={fileInputRef}
            type="file" 
            className="hidden" 
            multiple
            accept="image/*,application/pdf,video/*,application/json,application/zip"
            onChange={handleFileSelect}
          />
          
          <div className="flex flex-col items-center justify-center gap-4 p-4">
            <div className={`w-16 h-16 rounded-lg flex items-center justify-center border-2 border-dashed transition-colors ${
              dropStatus === 'dragging' ? 'border-blue-500 bg-blue-100' :
              dropStatus === 'processing' ? 'border-amber-500 bg-amber-100' :
              dropStatus === 'success' ? 'border-green-500 bg-green-100' :
              dropStatus === 'error' ? 'border-red-500 bg-red-100' :
              'border-amber-400 bg-amber-100'
            }`}>
              {isProcessing ? (
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-300 border-t-2 border-r-2 border-amber-600"></div>
              ) : dropStatus === 'success' ? (
                <CheckCircle className="w-8 h-8 text-green-600" />
              ) : dropStatus === 'error' ? (
                <AlertCircle className="w-8 h-8 text-red-600" />
              ) : (
                <Cloud className="w-8 h-8 text-amber-500" />
              )}
            </div>
            
            <div className="text-center">
              <p className="text-sm font-medium text-amber-900">
                {dropStatus === 'dragging' ? 'Drop files here' :
                 isProcessing ? `Processing ${processedCount} files...` :
                 dropStatus === 'success' ? 'Assets processed successfully!' :
                 dropStatus === 'error' ? 'Processing failed' :
                 'Drop media assets here'}
              </p>
              <p className="text-xs text-amber-600/70 mt-1">
                {dropStatus === 'dragging' ? 'Release to upload' :
                 'AI will group by project repo, generate templates & print-ready outputs'}
              </p>
            </div>
            
            {!isProcessing && dropStatus !== 'dragging' && (
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" onClick={handleBrowseClick}>
                  <Upload className="w-4 h-4 mr-2" /> Click to browse files
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
                  // Test: process a dummy file
                  const file = new File(['test content'], 'test-photo.png', { type: 'image/png' });
                  processFiles([file]);
                }}>
                  Test Process
                </Button>
              </div>
            )}
          </div>

          {dropStatus === 'dragging' && (
            <div className="absolute inset-0 bg-amber-900/20 backdrop-blur-sm flex items-center justify-center z-20 border border-amber-500/30 rounded-lg pointer-events-none">
              <div className="text-center text-white">
                <p className="text-lg font-medium">Drop files here</p>
                <p className="text-sm text-amber-100 mt-1">Release to upload and process</p>
              </div>
            </div>
          )}
        </div>

        {/* Asset Count / Status */}
        {groups.length > 0 && (
          <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200/50">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-bold text-amber-900/70 uppercase tracking-wider mb-1">Project Repos</p>
                <p className="text-sm font-medium text-amber-900">{groups.length}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-amber-900/70 uppercase tracking-wider mb-1">Total Assets</p>
                <p className="text-sm font-medium text-amber-900">{groups.reduce((sum, g) => sum + g.assets.length, 0)}</p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Template Gallery Section */}
      {groups.length > 0 && (
        <div className="flex-1 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-xs font-medium flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" /> Templates by Project Repo
            </CardTitle>
            <Select onValueChange={setSelectedRepo}>
              <SelectTrigger className="w-48 text-xs">
                <SelectValue placeholder="All repos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Repos</SelectItem>
                {groups.map(g => (
                  <SelectItem key={g.projectRepo} value={g.projectRepo}>{g.projectRepo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups
              .filter(g => selectedRepo === null || g.projectRepo === selectedRepo)
              .flatMap(group => group.templates.map(template => ({ ...template, projectRepo: group.projectRepo })))
              .map(template => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  projectRepo={template.projectRepo}
                  onSelect={handleGenerate}
                  designerSpecs={designerSpecs}
                  setDesignerSpecs={setDesignerSpecs}
                />
              ))}
          </div>
        </div>
      )}

      {/* Generated Assets Preview */}
      {activeTemplate && (
        <Card className="glass-card overflow-hidden border-amber-200/30">
          <CardHeader className="border-b border-border/60 py-3 px-4 flex-none bg-amber-50/50">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xs font-medium flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-500" /> Template Preview
              </CardTitle>
              <Button variant="outline" size="sm" onClick={() => setActiveTemplate(null)}>
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">{activeTemplate.name}</p>
                  <p className="text-xs text-muted-foreground">{activeTemplate.type}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    Download Template
                  </Button>
                  <Button size="sm">
                    Generate Print-Ready
                  </Button>
                </div>
              </div>

              <div className="relative aspect-[2/3] w-full rounded-lg overflow-hidden border-2 border-amber-200 bg-amber-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-center p-6">
                  <Image className="w-16 h-16 text-amber-400" />
                  <p className="text-sm text-amber-600/70 font-medium">{activeTemplate.name}</p>
                  <p className="text-xs text-amber-500/60">{activeTemplate.designerSpecs.width} × {activeTemplate.designerSpecs.height}px @ {activeTemplate.designerSpecs.dpi} DPI</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <p className="text-[10px] font-bold text-gray-500 uppercase">Width</p>
                  <p className="text-sm font-medium">{activeTemplate.designerSpecs.width}</p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg">
                  <p className="text-[10px] font-bold text-gray-500 uppercase">Height</p>
                  <p className="text-sm font-medium">{activeTemplate.designerSpecs.height}</p>
                </div>
                <div className="p-2 bg-gray-50 rounded-lg">
                  <p className="text-[10px] font-bold text-gray-500 uppercase">DPI</p>
                  <p className="text-sm font-medium">{activeTemplate.designerSpecs.dpi}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border/40">
                <p className="text-xs font-medium text-amber-900">Designer Specs Applied</p>
                <Button size="sm" variant="secondary" disabled={!onAssetGenerated}>
                  Generate Asset
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

interface TemplateCardProps {
  template: Template;
  projectRepo: string;
  onSelect: (template: Template) => void;
  designerSpecs: DesignerSpecs;
  setDesignerSpecs: (specs: DesignerSpecs) => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({ template, projectRepo, onSelect, designerSpecs, setDesignerSpecs }) => {
  return (
    <Card className="glass-card cursor-pointer hover:border-amber-300/50 transition-colors group overflow-hidden" onClick={() => onSelect(template)}>
      <CardHeader className="border-b border-border/60 py-2 px-3 flex-none">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-[10px] font-bold uppercase text-amber-900 tracking-wider">{template.type}</CardTitle>
          <span className="text-[10px] font-bold text-amber-500">{projectRepo}</span>
        </div>
      </CardHeader>
      <CardContent className="p-3 space-y-3">
        <div className="relative aspect-square rounded-lg overflow-hidden border border-border/40 bg-amber-50 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:opacity-60 transition-opacity">
            <Palette className="w-8 h-8 text-amber-300" />
          </div>
          <div className="absolute bottom-1 left-1 bg-white/80 px-1.5 py-0.5 rounded text-[9px] font-bold text-amber-600">
            {template.designerSpecs.dpi} DPI
          </div>
        </div>
        <h3 className="text-sm font-medium text-amber-900 leading-tight">{template.name}</h3>
        <p className="text-[10px] text-muted-foreground line-clamp-2">{template.aiTags.join(', ')}</p>
        
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div className="p-1 bg-amber-50 rounded">
            <p className="text-[10px] text-amber-700 font-medium">{template.designerSpecs.width}</p>
          </div>
          <div className="p-1 bg-amber-50 rounded">
            <p className="text-[10px] text-amber-700 font-medium">{template.designerSpecs.height}</p>
          </div>
        </div>

        <Button size="sm" variant="outline" className="w-full text-[10px] py-1" onClick={(e) => {
          e.stopPropagation();
          onSelect(template);
          setDesignerSpecs(template.designerSpecs);
        }}>
          Use Template
        </Button>
      </CardContent>
    </Card>
  );
};

export default TemplateGallery;
