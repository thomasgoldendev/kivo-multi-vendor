import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Request } from 'express';

const ALLOWED_MIME = (
  process.env.ALLOWED_UPLOAD_MIME_TYPES ??
  'image/jpeg,image/png,image/webp,image/gif'
).split(',');
const MAX_FILE_SIZE =
  (Number(process.env.MAX_UPLOAD_FILE_SIZE_MB) || 5) * 1024 * 1024;

function imageFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    return cb(
      new BadRequestException(
        'Only jpeg, png, webp and gif images are allowed',
      ),
      false,
    );
  }
  cb(null, true);
}

function filename(
  _req: Request,
  file: Express.Multer.File,
  cb: (error: Error | null, filename: string) => void,
) {
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  cb(null, `${unique}${extname(file.originalname).toLowerCase()}`);
}

export function multerStorage(destination: string) {
  return {
    storage: diskStorage({ destination, filename }),
    fileFilter: imageFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  };
}

const ALLOWED_DOCUMENT_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

function documentFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) {
  if (!ALLOWED_DOCUMENT_MIME.includes(file.mimetype)) {
    return cb(
      new BadRequestException(
        'Only jpeg, png, webp or pdf files are allowed for documents',
      ),
      false,
    );
  }
  cb(null, true);
}

export function multerDocumentStorage(destination: string) {
  return {
    storage: diskStorage({ destination, filename }),
    fileFilter: documentFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  };
}
