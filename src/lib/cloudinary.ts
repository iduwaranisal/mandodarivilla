import { v2 as cloudinary } from 'cloudinary';

let configured = false;

function ensureCloudinaryConfigured() {
  if (configured) return;
  const rawUrl = process.env.CLOUDINARY_URL;
  if (!rawUrl) {
    throw new Error('CLOUDINARY_URL is not configured in .env');
  }
  const match = rawUrl.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!match) {
    throw new Error('Invalid CLOUDINARY_URL format');
  }
  const [, api_key, api_secret, cloud_name] = match;
  cloudinary.config({
    cloud_name: cloud_name.trim(),
    api_key: api_key.trim(),
    api_secret: api_secret.trim(),
    secure: true,
  });
  configured = true;
}

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
}

export async function uploadImageBuffer(
  buffer: Buffer,
  subFolder = 'general'
): Promise<UploadedImageResult> {
  ensureCloudinaryConfigured();
  const rootFolder = process.env.CLOUDINARY_FOLDER || 'mandodari-twin-villa';
  const folder = `${rootFolder}/${subFolder}`.replace(/\/+/g, '/');

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        overwrite: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Cloudinary upload failed'));
          return;
        }
        // Serve auto-optimized format & quality URLs for blazing fast page loads
        const optimizedUrl = result.secure_url.includes('/upload/')
          ? result.secure_url.replace('/upload/', '/upload/f_auto,q_auto/')
          : result.secure_url;

        resolve({
          url: optimizedUrl,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryImage(publicId?: string | null): Promise<void> {
  if (!publicId) return;
  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.warn('[Cloudinary] Failed to delete image:', publicId, err);
  }
}
