// file.controller.ts
import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Get,
  Param,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { FileService } from './file.service';
import { diskStorage } from 'multer';

@Controller('file')
export class FileController {
  constructor(private readonly fileService: FileService) {}

  // ✅ UPLOAD
  @Post('upload')
 @UseInterceptors(
  FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const ext = file.originalname.split('.').pop(); // ambil extension
        const fileName = `${Date.now()}.${ext}`; // kasih extension

        cb(null, fileName);
      },
    }),
  }),
)
  upload(@UploadedFile() file: Express.Multer.File) {
    return this.fileService.saveFile(file);
  }

  // ✅ DOWNLOAD
  @Get(':filename')
  download(@Param('filename') filename: string, @Res() res: Response) {
    const exists = this.fileService.fileExists(filename);

    if (!exists) {
      throw new NotFoundException('File not found');
    }

    const filePath = this.fileService.getFilePath(filename);
    return res.download(filePath);
  }
}