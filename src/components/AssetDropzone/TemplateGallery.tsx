import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Download, Image, Video, FileText, Palette, PaletteIcon, Film, Layers, Bot, Globe, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  const [dropzoneOpen, setDropzoneOpen] = useState(false);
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

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const processPromises = acceptedFiles.map(file => assetProcessingService.processAsset(file));
    const processedAssets = await Promise.all(processPromises);
    setGroups(assetProcessingService.getGroups());
    processedAssets.forEach(asset => {
      if (onAssetGenerated) onAssetGenerated(asset);
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ['image/*', 'application/pdf', 'video/*', 'application/json', 'application/zip'],
    multiple: true,
    onDrop,
  });

  const handleGenerate = async (template: Template) => {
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
          <Button size="sm" onClick={() => setDropzoneOpen(true)} className="ml-2">
            Browse
          </Button>
        </div>

        <div className="border-2 border-dashed border-amber-200/50 rounded-lg p-8 text-center cursor-pointer hover:border-amber-300/60 transition-colors" {...getRootProps()}>
          <div className="flex flex-col items-center justify-center gap-4 p-4 bg-amber-50/30 rounded-lg" {...getInputProps()}>
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-amber-100 border-2 border-dashed border-amber-400">
                <Cloud className="w-6 h-6 text-amber-500" />
              </div>
              <p className="text-sm font-medium text-amber-900">Drop media assets here</p>
              <p className="text-xs text-amber-600/70">AI will group by project repo, generate templates & print-ready outputs</p>
            </div>
            
            <Button variant="outline" size="sm" onClick={() => setDropzoneOpen(true)}>
              Click to browse files
            </Button>
            
            <input type="file" className="hidden" {...getInputProps()} />
          </div>

          {isDragActive && (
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
                <PaletteIcon className="w-4 h-4 text-amber-500" /> Template Preview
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
        
        <div className="grid grid-cols-2 gap-1 mt-2">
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
