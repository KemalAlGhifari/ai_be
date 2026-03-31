// file.service.ts
import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FileService {
  private uploadPath = path.join(process.cwd(), 'uploads');

  // ✅ Simpan file (return metadata)
  saveFile(file: Express.Multer.File) {
    return {
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
    };
  }

  // ✅ Ambil path file
  getFilePath(filename: string) {
    return path.join(this.uploadPath, filename);
  }

  // ✅ Check file exists
  fileExists(filename: string): boolean {
    const filePath = this.getFilePath(filename);
    return fs.existsSync(filePath);
  }
}