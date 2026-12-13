import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

export interface DocumentUploadResponse {
  documentId: string;
  fileName: string;
  chunksIndexed: number;
}

export interface DocumentSource {
  fileName: string;
  chunkIndex: number;
  score: number;
  text: string;
}

export interface DocumentQuestionResponse {
  answer: string;
  sources: DocumentSource[];
}

@Injectable({ providedIn: 'root' })
export class DocumentRagService {
  private readonly endpoint = 'https://localhost:7100/api/documents';

  constructor(private readonly http: HttpClient) {}

  upload(file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<DocumentUploadResponse>(`${this.endpoint}/upload`, form);
  }

  ask(question: string) {
    return this.http.post<DocumentQuestionResponse>(`${this.endpoint}/ask`, { question });
  }
}