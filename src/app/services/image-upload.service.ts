import { Injectable } from '@angular/core';

const CLOUD_NAME = 'dh4toiegn';
const UPLOAD_PRESET = 'task-tracker';
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

@Injectable({ providedIn: 'root' })
export class ImageUploadService {

  /**
   * Uploads a file to Cloudinary using unsigned upload.
   * Returns the secure download URL.
   */
  upload(
    file: File,
    _path: 'comments' | 'tasks' | 'defects',
    onProgress?: (pct: number) => void,
  ): Promise<string> {
    this.validateFile(file);

    return new Promise<string>((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', UPLOAD_PRESET);

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', e => {
        if (e.lengthComputable) {
          onProgress?.(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          const res = JSON.parse(xhr.responseText);
          resolve(res.secure_url as string);
        } else {
          reject(new Error(`Upload failed: ${xhr.statusText}`));
        }
      });

      xhr.addEventListener('error', () => reject(new Error('Network error during upload.')));
      xhr.addEventListener('abort', () => reject(new Error('Upload cancelled.')));

      xhr.open('POST', UPLOAD_URL);
      xhr.send(formData);
    });
  }

  private validateFile(file: File): void {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      throw new Error('Only JPEG, PNG, GIF and WebP images are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be under 5 MB.');
    }
  }
}
