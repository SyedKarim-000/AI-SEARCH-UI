import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DocumentQuestionResponse, DocumentRagService } from '../services/document-rag';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-document-rag',
  styleUrls: ['./document-rag.css'],
  templateUrl: './document-rag.html',
})
export class DocumentRag {
  readonly acceptedTypes = '.pdf,.docx';
  readonly uploading = signal(false);
  readonly asking = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly document = signal<{ fileName: string; chunksIndexed: number } | null>(null);
  readonly result = signal<DocumentQuestionResponse | null>(null);
  question = '';

  constructor(private readonly documentRagService: DocumentRagService) {}

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.error.set('');
    this.notice.set('');
    this.result.set(null);

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !['pdf', 'docx'].includes(extension)) {
      this.error.set('Choose a searchable PDF or DOCX document.');
      return;
    }
    if (file.size === 0) {
      this.error.set('This file is empty. Choose a document with content.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.error.set('The maximum supported upload size is 25 MB.');
      return;
    }

    this.uploading.set(true);
    this.documentRagService.upload(file).subscribe({
      next: response => {
        this.document.set({ fileName: response.fileName, chunksIndexed: response.chunksIndexed });
        this.notice.set('Document indexed and ready for questions.');
        this.uploading.set(false);
      },
      error: error => {
        this.error.set(this.getErrorMessage(error, 'Unable to index this document.'));
        this.uploading.set(false);
      },
    });
  }

  ask(): void {
    const question = this.question.trim();
    if (!question || question.length > 4000 || this.asking()) return;

    this.error.set('');
    this.notice.set('');
    this.asking.set(true);
    this.result.set(null);
    this.documentRagService.ask(question).subscribe({
      next: response => {
        this.result.set(response);
        this.asking.set(false);
      },
      error: error => {
        this.error.set(this.getErrorMessage(error, 'Unable to answer this question.'));
        this.asking.set(false);
      },
    });
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    const body = (error as { error?: unknown })?.error;
    if (typeof body === 'string') return body;
    if (body && typeof body === 'object') {
      if ('title' in body) return String((body as { title: unknown }).title);
      if ('detail' in body) return String((body as { detail: unknown }).detail);
    }
    return fallback;
  }
}