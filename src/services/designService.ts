import { db } from '../db/database';
import type { Design, DesignAccessGrant, PilotLocation } from '../types';
import { apiRequest, getAuthToken, uploadFileToServer } from './apiClient';
import { pullSnapshotFromServer } from './syncService';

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

export async function requestDesignAccess(
  designId: string,
  purpose: string
): Promise<DesignAccessGrant> {
  const resp = await apiRequest<{ item: DesignAccessGrant }>(
    `/api/designs/${designId}/access-requests`,
    {
      method: 'POST',
      body: { purpose },
    }
  );
  await db.design_access_grants.put(resp.item);
  await pullSnapshotFromServer();
  return resp.item;
}

export async function decideDesignGrant(
  grantId: string,
  status: 'APPROVED' | 'REJECTED' | 'REVOKED'
): Promise<DesignAccessGrant> {
  const resp = await apiRequest<{ item: DesignAccessGrant }>(`/api/designs/grants/${grantId}`, {
    method: 'PATCH',
    body: { status },
  });
  await db.design_access_grants.put(resp.item);
  await pullSnapshotFromServer();
  return resp.item;
}

export async function logDesignBlueprintAccess(
  designId: string,
  mode: 'VIEW' | 'DOWNLOAD',
  watermarkCode: string
): Promise<void> {
  try {
    await apiRequest(`/api/designs/${designId}/audit-access`, {
      method: 'POST',
      body: { mode, watermark_code: watermarkCode },
    });
    await pullSnapshotFromServer();
  } catch {
    // Allow offline viewing if already cached
  }
}

export async function fetchAuthorizedBlueprintBlob(
  designId: string
): Promise<{ blob: Blob; contentType: string } | null> {
  const token = getAuthToken();
  const res = await fetch(`/api/designs/${designId}/blueprint-file`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || 'application/octet-stream';
  const blob = await res.blob();
  return { blob, contentType };
}
