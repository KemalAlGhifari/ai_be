import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { randomUUID } from 'crypto';

import * as fs from 'fs';
const pdfParse = require('pdf-parse');
const xlsx = require('xlsx');

@Injectable()
export class OpenAIService {
  private client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  private sessions = new Map<string, OpenAI.Chat.Completions.ChatCompletionMessageParam[]>();

  private readonly systemPrompt = 'Kamu adalah asisten pajak Indonesia.';

  private getOrCreateSession(sessionId?: string) {
    const activeSessionId = sessionId?.trim() || randomUUID();

    if (!this.sessions.has(activeSessionId)) {
      this.sessions.set(activeSessionId, [
        {
          role: 'system',
          content: this.systemPrompt,
        },
      ]);
    }

    return activeSessionId;
  }

  private trimSessionHistory(sessionId: string, maxMessages = 21) {
    const history = this.sessions.get(sessionId);
    if (!history || history.length <= maxMessages) {
      return;
    }

    const [systemMessage, ...rest] = history;
    const trimmed = [systemMessage, ...rest.slice(-(maxMessages - 1))];
    this.sessions.set(sessionId, trimmed);
  }

  async chat(message: string, fileName?: string, sessionId?: string) {
    let fileText = '';
    let fileError = '';
    const activeSessionId = this.getOrCreateSession(sessionId);


    if (fileName) {
      const filePath = `./uploads/${fileName}`;
      try {
        if (fs.existsSync(filePath)) {
          const ext = fileName.split('.').pop()?.toLowerCase();
          const buffer = fs.readFileSync(filePath);

          if (ext === 'pdf') {
            const data = await pdfParse(buffer);
            fileText = data.text;
          } else if (ext === 'txt') {
            fileText = buffer.toString('utf-8');
          } else if (ext === 'xlsx' || ext === 'xls') {
            const workbook = xlsx.read(buffer, { type: 'buffer' });
            let textArr: string[] = [];
            workbook.SheetNames.forEach((sheetName: string) => {
              const sheet = workbook.Sheets[sheetName];
              const sheetData = xlsx.utils.sheet_to_csv(sheet);
              textArr.push(sheetData);
            });
            fileText = textArr.join('\n');
          } else {
            fileError = `[Format file .${ext} belum didukung]`;
          }
        } else {
          fileError = '[File tidak ditemukan di server]';
        }
      } catch (err) {
        fileError = `[Gagal membaca file: ${err instanceof Error ? err.message : err}]`;
      }
    }

    if (!fileText && fileError) {
      // Jika file gagal dibaca, kirim pesan error ke user
      return {
        reply: fileError,
        sessionId: activeSessionId,
      };
    }

    const history = this.sessions.get(activeSessionId) || [];
    const userPrompt = `${message || 'Tolong analisis file ini'}\n\n${fileText}`;
    history.push({
      role: 'user',
      content: userPrompt,
    });

    const response = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: history,
    });

    const reply = response.choices[0].message.content || '';
    history.push({
      role: 'assistant',
      content: reply,
    });

    this.sessions.set(activeSessionId, history);
    this.trimSessionHistory(activeSessionId);

    return {
      reply,
      sessionId: activeSessionId,
    };
  }
}