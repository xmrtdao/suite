import { supabase } from '@/integrations/supabase/client';

export interface ProcessedAsset {
  id: string;
  originalFile: File;
  projectRepo: string;
  assetType: 'image' | 'video' | 'audio' | 'document' | 'zip';
  aiTags: string[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  generatedAssets?: GeneratedAsset[];
  error?: string;
}

export interface GeneratedAsset {
  id: string;
  type: 'print-ready' | 'video' | 'social-clip' | 'one-pager' | 'template';
  name: string;
  url?: string;
  preview?: string;
  specs?: {
    width?: number;
    height?: number;
    dpi?: number;
    format?: string;
  };
}

export interface AssetGroup {
  projectRepo: string;
  assets: ProcessedAsset[];
  templates: Template[];
}

export interface Template {
  id: string;
  name: string;
  type: 'one-pager' | 'photo-booth' | 'social-media' | 'print-poster';
  previewUrl: string;
  designerSpecs: {
    width: number;
    height: number;
    dpi?: number;
    colorSpace: string;
    bleed?: number;
  };
  aiTags: string[];
}

class AssetProcessingService {
  private assets: Map<string, ProcessedAsset> = new Map();
  private groups: Map<string, AssetGroup> = new Map();

  async processAsset(file: File): Promise<ProcessedAsset> {
    const id = crypto.randomUUID();
    const asset: ProcessedAsset = {
      id,
      originalFile: file,
      projectRepo: 'uncategorized',
      assetType: this.detectAssetType(file),
      aiTags: [],
      status: 'pending',
    };
    this.assets.set(id, asset);

    try {
      asset.status = 'processing';
      this.notifyUpdate(id);

      // Step 1: AI Analysis - get tags and categorize project repo
      const aiAnalysis = await this.analyzeAsset(file);
      asset.aiTags = aiAnalysis.tags;
      asset.projectRepo = aiAnalysis.projectRepo || 'default-repo';

      // Step 2: Group with similar assets by project repo
      await this.groupAssetsByRepo();

      // Step 3: Generate derived assets using OpenFilm, MOSS TTS, etc.
      await this.generateDerivedAssets(id);

      asset.status = 'completed';
      this.notifyUpdate(id);
      return asset;
    } catch (error) {
      asset.status = 'failed';
      asset.error = error instanceof Error ? error.message : 'Unknown error';
      this.notifyUpdate(id);
      throw error;
    }
  }

  private async analyzeAsset(file: File): Promise<{ tags: string[]; projectRepo?: string }> {
    // Use relay tool to call AI analysis via available services
    // Send raw file body like DocDropzone does
    const response = await fetch('/api/relay-tool/analyze-asset', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'Authorization': 'Bearer ' + localStorage.getItem('token'),
      },
      body: file,
    });

    if (!response.ok) {
      // Fallback: simple tagging based on filename
      const nameLower = file.name.toLowerCase();
      const tags = [];
      if (nameLower.includes('pfp') || nameLower.includes('photo') || nameLower.includes('booth')) tags.push('pfp', 'photo-booth');
      if (nameLower.includes('poster') || nameLower.includes('print')) tags.push('print', 'poster');
      if (nameLower.includes('social') || nameLower.includes('clip')) tags.push('social', 'clip');
      if (file.type.startsWith('image/')) tags.push('image');
      if (file.type.startsWith('video/')) tags.push('video');
      if (file.type.includes('pdf')) tags.push('document');
      if (tags.length === 0) tags.push('asset', 'uncategorized');
      return { tags, projectRepo: 'default-repo' };
    }

    const result = await response.json();
    return result || { tags: [], projectRepo: undefined };
  }

  private async groupAssetsByRepo(): Promise<void> {
    const groups = new Map<string, AssetGroup>();

    for (const asset of this.assets.values()) {
      if (!groups.has(asset.projectRepo)) {
        groups.set(asset.projectRepo, {
          projectRepo: asset.projectRepo,
          assets: [],
          templates: [],
        });
      }
      groups.get(asset.projectRepo)!.assets.push(asset);
    }

    // Generate templates for each group
    for (const [repo, group] of groups.entries()) {
      group.templates = await this.generateTemplates(group);
    }

    this.groups = groups;
  }

  private async generateTemplates(group: AssetGroup): Promise<Template[]> {
    const templates: Template[] = [];

    // Check if this is a photo booth project (pfp)
    const groupTags = group.assets.flatMap(a => a.aiTags || []);
    if (groupTags.some(t => t.toLowerCase().includes('pfp') || t.toLowerCase().includes('photo booth'))) {
      templates.push({
        id: `pfp-one-pager-${group.projectRepo}`,
        name: 'Photo Booth One-Pager',
        type: 'one-pager',
        previewUrl: '/templates/pfp-one-pager-preview.svg',
        designerSpecs: {
          width: 850,
          height: 2000,
          dpi: 300,
          colorSpace: 'CMYK',
          bleed: 0.125,
        },
        aiTags: ['pfp', 'photo-booth', 'one-pager'],
      });
    }

    // Social media templates
    templates.push({
      id: `social-one-pager-${group.projectRepo}`,
      name: 'Social Media One-Pager',
      type: 'social-media',
      previewUrl: '/templates/social-one-pager-preview.svg',
      designerSpecs: {
        width: 1080,
        height: 1080,
        dpi: 72,
        colorSpace: 'sRGB',
      },
      aiTags: ['social', 'marketing'],
    });

    // Print poster templates
    templates.push({
      id: `print-poster-${group.projectRepo}`,
      name: 'Print Poster',
      type: 'print-poster',
      previewUrl: '/templates/print-poster-preview.svg',
      designerSpecs: {
        width: 2480,
        height: 3508,
        dpi: 300,
        colorSpace: 'CMYK',
      },
      aiTags: ['print', 'poster'],
    });

    return templates;
  }

  private async generateDerivedAssets(assetId: string): Promise<void> {
    const asset = this.assets.get(assetId);
    if (!asset) return;

    const generated: GeneratedAsset[] = [];

    // Generate print-ready version for images
    if (asset.assetType === 'image') {
      generated.push({
        id: `${assetId}-print-ready`,
        type: 'print-ready',
        name: `${asset.originalFile.name.replace(/\.[^/.]+$/, '')}_print_ready`,
        specs: { width: 2480, height: 3508, dpi: 300, format: 'PDF' },
      });
    }

    // Generate video from image sequences
    if (asset.assetType === 'image') {
      generated.push({
        id: `${assetId}-social-clip`,
        type: 'social-clip',
        name: `${asset.originalFile.name.replace(/\.[^/.]+$/, '')}_social_clip`,
        specs: { width: 1080, height: 1350, format: 'MP4' },
      });
    }

    // Generate one-pager for each project group
    const group = Array.from(this.groups.values()).find(g => g.assets.some(a => a.id === assetId));
    if (group && group.templates.length > 0) {
      generated.push({
        id: `${assetId}-one-pager`,
        type: 'one-pager',
        name: `${group.projectRepo}_one_pager`,
        specs: { ...group.templates[0].designerSpecs },
      });
    }

    // Update asset with generated assets
    this.assets.set(assetId, { ...asset, generatedAssets: generated });
  }

  private detectAssetType(file: File): AssetFile['assetType'] {
    const type = file.type;
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'video';
    if (type.startsWith('audio/')) return 'audio';
    if (type.includes('pdf') || type.includes('json')) return 'document';
    if (type.includes('zip')) return 'zip';
    return 'document';
  }

  private notifyUpdate(id: string): void {
    // Notify any subscribers about asset status changes
    const event = new CustomEvent('asset-processed', { detail: { assetId: id, asset: this.assets.get(id) } });
    window.dispatchEvent(event);
  }

  getAssets(): ProcessedAsset[] {
    return Array.from(this.assets.values());
  }

  getGroups(): AssetGroup[] {
    return Array.from(this.groups.values());
  }

  getAsset(id: string): ProcessedAsset | undefined {
    return this.assets.get(id);
  }

  clear(): void {
    this.assets.clear();
    this.groups.clear();
  }
}

export const assetProcessingService = new AssetProcessingService();
