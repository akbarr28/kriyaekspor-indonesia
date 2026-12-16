import { db } from '../db/database';
import type { Design, PilotLocation } from '../types';
import { apiRequest, uploadFileToServer } from './apiClient';

export interface DesignFormInput {
  title: string;
  category: Design['category'];
  location_origin: PilotLocation;
  public_summary: string;
  dimensions_public: string;
  access_level: 'RESTRICTED' | 'OPEN';
  thumbnailFile?: File | null;
  blueprintFile?: File | null;
  thumbnail_url?: string;
  blueprint_url?: string;
  blueprint_specs: Design['blueprint_specs'];
}

export async function createDesignRecord(input: DesignFormInput): Promise<Design> {
  let thumbnail_url = input.thumbnail_url;
  let blueprint_url = input.blueprint_url;
  let cad_filename = input.blueprint_specs.cad_filename;

  if (input.thumbnailFile) {
    const up = await uploadFileToServer(input.thumbnailFile, 'thumbnails');
    thumbnail_url = up.url;
  }
  if (input.blueprintFile) {
    const up = await uploadFileToServer(input.blueprintFile, 'blueprints');
    blueprint_url = up.url;
    cad_filename = up.filename;
  }

  const resp = await apiRequest<{ item: Design }>('/api/designs', {
    method: 'POST',
    body: {
      title: input.title,
      category: input.category,
      location_origin: input.location_origin,
      public_summary: input.public_summary,
      dimensions_public: input.dimensions_public,
      access_level: input.access_level,
      thumbnail_url,
      blueprint_url,
      blueprint_specs: {
        ...input.blueprint_specs,
        cad_filename,
      },
    },
  });

  await db.designs.put(resp.item);
  return resp.item;
}

export async function updateDesignRecord(
  designId: string,
  input: DesignFormInput
): Promise<Design> {
  let thumbnail_url = input.thumbnail_url;
  let blueprint_url = input.blueprint_url;
  let cad_filename = input.blueprint_specs.cad_filename;

  if (input.thumbnailFile) {
    const up = await uploadFileToServer(input.thumbnailFile, 'thumbnails');
    thumbnail_url = up.url;
  }
  if (input.blueprintFile) {
    const up = await uploadFileToServer(input.blueprintFile, 'blueprints');
    blueprint_url = up.url;
    cad_filename = up.filename;
  }

  const resp = await apiRequest<{ item: Design }>(`/api/designs/${designId}`, {
    method: 'PATCH',
    body: {
      title: input.title,
      category: input.category,
      location_origin: input.location_origin,
      public_summary: input.public_summary,
      dimensions_public: input.dimensions_public,
      access_level: input.access_level,
      thumbnail_url,
      blueprint_url,
      blueprint_specs: {
        ...input.blueprint_specs,
        cad_filename,
      },
    },
  });

  await db.designs.put(resp.item);
  return resp.item;
}
