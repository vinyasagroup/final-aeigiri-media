import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import dotenv from 'dotenv';
import sharp from 'sharp';

dotenv.config();

const S3_ENDPOINT = process.env.S3_ENDPOINT; // Only for S3-compatible (Supabase, DigitalOcean, etc.)
const S3_REGION = process.env.S3_REGION || 'us-east-1';
const S3_ACCESS_KEY = process.env.S3_ACCESS_KEY;
const S3_SECRET_KEY = process.env.S3_SECRET_KEY;
const S3_BUCKET = process.env.S3_BUCKET || 'newspaper-image';
const S3_PUBLIC_URL = process.env.S3_PUBLIC_URL; // Optional, e.g. CDN or custom domain

if (!S3_ACCESS_KEY || !S3_SECRET_KEY) {
  console.warn('⚠️ AWS S3 credentials not configured. Image uploads will fail.');
} else {
  console.log(`📦 S3 Config: Bucket=[${S3_BUCKET}], Region=[${S3_REGION}], Endpoint=[${S3_ENDPOINT || 'AWS Native'}]`);
}

// Initialize S3 Client
const s3Client = new S3Client({
  region: S3_REGION,
  credentials: {
    accessKeyId: S3_ACCESS_KEY,
    secretAccessKey: S3_SECRET_KEY,
  },
  ...(S3_ENDPOINT ? { endpoint: S3_ENDPOINT, forcePathStyle: true } : {}),
});

/**
 * Extract S3 Key from a full URL
 * @param {string} urlString 
 * @returns {string|null}
 */
export function getS3KeyFromUrl(urlString) {
  try {
    if (!urlString) return null;
    if (typeof urlString !== 'string') return null;
    
    // If it's already just a key (no protocol)
    if (!urlString.includes('://')) {
      let key = urlString;
      if (key.startsWith('/')) key = key.substring(1);
      // Remove bucket name if it's at the start of the key
      if (key.startsWith(`${S3_BUCKET}/`)) {
        key = key.substring(S3_BUCKET.length + 1);
      }
      return key;
    }

    const url = new URL(urlString);
    // decodeURIComponent handles spaces and special chars
    const path = decodeURIComponent(url.pathname);
    const segments = path.split('/').filter(Boolean);
    
    // Find the bucket name in the segments.
    // In Supabase, it could be at /storage/v1/object/public/BUCKET/KEY
    // or /storage/v1/s3/BUCKET/KEY
    const bucketIdx = segments.indexOf(S3_BUCKET);
    if (bucketIdx !== -1) {
      return segments.slice(bucketIdx + 1).join('/');
    }
    
    // Fallback: If it's a standard AWS S3 URL bucket.s3.region.amazonaws.com/key
    if (url.hostname.includes('.s3.') || url.hostname.endsWith('.amazonaws.com')) {
      return segments.join('/');
    }

    // Last resort: return the path segments after the first few common Supabase ones
    if (segments[0] === 'storage' && segments[1] === 'v1') {
       // Skip /storage/v1/object/public or /storage/v1/s3
       return segments.slice(4).join('/');
    }

    return segments.join('/');
  } catch (error) {
    console.error('Error parsing S3 URL:', error);
    return urlString;
  }
}

/**
 * Generate a signed URL for an S3 object
 * @param {string} keyOrUrl - S3 object key or full URL
 * @param {number} expiresIn - Expiration time in seconds (default 1 hour)
 * @returns {Promise<string>}
 */
export async function getSignedDownloadUrl(keyOrUrl, expiresIn = 3600) {
  try {
    if (!keyOrUrl) return '';
    
    // Avoid re-signing if it's already a signed URL with a signature
    if (keyOrUrl.includes('X-Amz-Signature=') || keyOrUrl.includes('?token=')) {
      return keyOrUrl;
    }

    // Extract the clean S3 key
    const key = keyOrUrl.includes('://') ? getS3KeyFromUrl(keyOrUrl) : keyOrUrl;
    
    if (!key) return keyOrUrl;

    const command = new GetObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
    });

    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn });
    return signedUrl;
  } catch (error) {
    console.error('❌ Error generating signed URL:', error.message);
    return keyOrUrl; // Fallback to original
  }
}

/**
 * Get the permanent, unsigned URL for an S3 object
 * @param {string} keyOrUrl - S3 object key or full URL
 * @returns {string}
 */
export function getUnsignedUrl(keyOrUrl) {
  try {
    if (!keyOrUrl) return '';
    
    // If it's not a URL, it's a key. If it is a URL, extract the key.
    const key = keyOrUrl.includes('://') ? getS3KeyFromUrl(keyOrUrl) : keyOrUrl;
    
    if (!key) return keyOrUrl;

    const encodedFileName = key.split('/').map(segment => encodeURIComponent(segment)).join('/');

    if (S3_PUBLIC_URL) {
      return `${S3_PUBLIC_URL.replace(/\/$/, '')}/${encodedFileName}`;
    } else if (S3_ENDPOINT && S3_ENDPOINT.includes('supabase.co')) {
      const baseUrl = S3_ENDPOINT.replace(/\/s3\/?$/, '/object/public');
      return `${baseUrl}/${S3_BUCKET}/${encodedFileName}`;
    } else if (S3_ENDPOINT) {
      return `${S3_ENDPOINT.replace(/\/$/, '')}/${S3_BUCKET}/${encodedFileName}`;
    } else {
      return `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${encodedFileName}`;
    }
  } catch (error) {
    console.error('Error constructing unsigned URL:', error);
    return keyOrUrl;
  }
}

/**
 * Upload image to S3
 * @param {Buffer} fileBuffer - Image file as buffer
 * @param {string} fileName - Filename with extension
 * @param {string} folder - Folder name within the bucket
 * @returns {Promise<string>} - Public URL of uploaded image
 */
export async function uploadImageToS3(fileBuffer, fileName, folder = 'article-images') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 10);
  const cleanFileName = (fileName || 'image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueFileName = `${folder}/${timestamp}-${random}-${cleanFileName}`;

  // Try uploading to S3 if credentials exist
  if (S3_ACCESS_KEY && S3_SECRET_KEY) {
    try {
      await s3Client.send(new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: uniqueFileName,
        Body: fileBuffer,
        ContentType: getContentType(fileName),
        CacheControl: 'max-age=31536000',
      }));

      let publicUrl = '';
      const encodedFileName = uniqueFileName.split('/').map(segment => encodeURIComponent(segment)).join('/');

      if (S3_PUBLIC_URL) {
        publicUrl = `${S3_PUBLIC_URL.replace(/\/$/, '')}/${encodedFileName}`;
      } else if (S3_ENDPOINT && S3_ENDPOINT.includes('supabase.co')) {
        const baseUrl = S3_ENDPOINT.replace(/\/s3\/?$/, '/object/public');
        publicUrl = `${baseUrl}/${S3_BUCKET}/${encodedFileName}`;
      } else if (S3_ENDPOINT) {
        publicUrl = `${S3_ENDPOINT.replace(/\/$/, '')}/${S3_BUCKET}/${encodedFileName}`;
      } else {
        publicUrl = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${encodedFileName}`;
      }

      console.log(`✅ Image uploaded to S3 (${folder}):`, publicUrl);
      return publicUrl;
    } catch (error) {
      console.warn('⚠️ S3 Upload failed, switching to local disk storage fallback:', error.message);
    }
  }

  // Local storage fallback
  try {
    const fs = await import('fs');
    const path = await import('path');
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const localFileName = `${timestamp}-${random}-${cleanFileName}`;
    const filePath = path.join(uploadDir, localFileName);
    fs.writeFileSync(filePath, fileBuffer);

    const port = process.env.PORT || 5000;
    const localUrl = `http://localhost:${port}/uploads/${folder}/${localFileName}`;
    console.log(`✅ Image saved to local disk storage (${folder}):`, localUrl);
    return localUrl;
  } catch (localError) {
    console.error('❌ Local Storage upload error:', localError.message);
    throw localError;
  }
}

/**
 * Generate a thumbnail and upload it to S3 or local storage
 * @param {Buffer} fileBuffer - Original image buffer
 * @param {string} fileName - Original filename
 * @param {string} folder - Folder name
 * @returns {Promise<string>} - Public URL of uploaded thumbnail
 */
export async function generateAndUploadThumbnail(fileBuffer, fileName, folder = 'article-images') {
  try {
    const baseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const thumbFileName = `${baseName}-thumb.webp`;

    const thumbnailBuffer = await sharp(fileBuffer)
      .resize(1200, null, { 
        withoutEnlargement: true,
        fit: 'inside'
      })
      .webp({ quality: 80 })
      .toBuffer();

    return await uploadImageToS3(thumbnailBuffer, thumbFileName, folder);
  } catch (error) {
    console.warn('⚠️ Thumbnail processing warning, using main image upload:', error.message);
    return await uploadImageToS3(fileBuffer, fileName, folder);
  }
}

/**
 * Delete image from S3
 * @param {string} imageUrl - Full URL of image to delete
 */
export async function deleteImageFromS3(imageUrl) {
  try {
    if (!imageUrl) return;

    const key = getS3KeyFromUrl(imageUrl);
    
    if (!key) {
      console.warn('⚠️ Could not extract S3 key from URL:', imageUrl);
      return;
    }

    await s3Client.send(new DeleteObjectCommand({
      Bucket: S3_BUCKET,
      Key: key
    }));

    console.log('✅ Image deleted from S3:', key);
  } catch (error) {
    console.error('❌ S3 Delete error:', error.message);
  }
}

export const STORAGE_FOLDERS = {
  image: 'article-images',
  video: 'article-videos',
  ad: 'ads-images',
};

/**
 * Get content type based on file extension
 */
function getContentType(fileName) {
  const ext = fileName.split('.').pop().toLowerCase();
  const mimeTypes = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    mp4: 'video/mp4',
    webm: 'video/webm',
    ogg: 'video/ogg',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

export default s3Client;
