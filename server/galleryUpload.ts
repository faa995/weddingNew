import { Storage } from "@google-cloud/storage";
import { randomUUID } from "crypto";
import { Response } from "express";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

export class GalleryUploadService {
  private getPublicObjectSearchPaths(): string[] {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = pathsStr
      .split(",")
      .map((path) => path.trim())
      .filter((path) => path.length > 0);
    
    if (paths.length === 0) {
      throw new Error("PUBLIC_OBJECT_SEARCH_PATHS not configured");
    }
    return paths;
  }

  async uploadImage(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string
  ): Promise<string> {
    const publicPaths = this.getPublicObjectSearchPaths();
    const publicPath = publicPaths[0];
    
    const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${folder}-${Date.now()}-${randomUUID()}.${extension}`;
    const fullPath = `${publicPath}/${folder}/${fileName}`;
    
    const { bucketName, objectName } = parseObjectPath(fullPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(buffer, {
      contentType: mimeType,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    return `/public-objects/${folder}/${fileName}`;
  }

  async uploadGalleryImage(
    buffer: Buffer,
    originalName: string,
    mimeType: string
  ): Promise<string> {
    return this.uploadImage(buffer, originalName, mimeType, 'gallery');
  }

  async uploadStoryImage(
    buffer: Buffer,
    originalName: string,
    mimeType: string
  ): Promise<string> {
    return this.uploadImage(buffer, originalName, mimeType, 'story');
  }

  async deleteImage(imageUrl: string): Promise<void> {
    if (!imageUrl.startsWith('/public-objects/')) {
      return;
    }
    
    const publicPaths = this.getPublicObjectSearchPaths();
    const publicPath = publicPaths[0];
    
    const filePath = imageUrl.replace('/public-objects/', '');
    const fullPath = `${publicPath}/${filePath}`;
    
    try {
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      
      const [exists] = await file.exists();
      if (exists) {
        await file.delete();
      }
    } catch (error) {
      console.error('Error deleting image:', error);
    }
  }

  async deleteGalleryImage(imageUrl: string): Promise<void> {
    return this.deleteImage(imageUrl);
  }

  async servePublicImage(filePath: string, res: Response): Promise<void> {
    const publicPaths = this.getPublicObjectSearchPaths();
    
    for (const searchPath of publicPaths) {
      const fullPath = `${searchPath}/${filePath}`;
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      
      const [exists] = await file.exists();
      if (exists) {
        const [metadata] = await file.getMetadata();
        
        res.set({
          "Content-Type": metadata.contentType || "image/jpeg",
          "Content-Length": metadata.size,
          "Cache-Control": "public, max-age=31536000",
        });
        
        const stream = file.createReadStream();
        stream.on("error", (err: Error) => {
          console.error("Stream error:", err);
          if (!res.headersSent) {
            res.status(500).json({ error: "Error streaming file" });
          }
        });
        stream.pipe(res);
        return;
      }
    }
    
    res.status(404).json({ error: "File not found" });
  }
}
