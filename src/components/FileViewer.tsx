import { useMemo, useState } from 'react';
import { X, FileText, Image, Presentation, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { MaterialFile } from '@/types';
import { cn } from '@/lib/utils';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface FileViewerProps {
  file: MaterialFile;
  onClose: () => void;
}

export function FileViewer({ file, onClose }: FileViewerProps) {
  const hasPreviewUrl = Boolean(file.fileUrl && file.fileUrl !== '#');
  const [pdfPages, setPdfPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);

  const isUploadedPdf = file.fileType === 'pdf' && hasPreviewUrl;
  const pdfKey = useMemo(() => `${file.id}-${file.fileUrl}`, [file.id, file.fileUrl]);

  // Programmatic download function
  const handleDownload = async () => {
    if (!hasPreviewUrl) return;

    setIsDownloading(true);
    try {
      const response = await fetch(file.fileUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Create filename with proper extension
      const extension = file.fileType === 'pdf' ? 'pdf' :
                       file.fileType === 'ppt' ? 'pptx' :
                       file.fileType === 'image' ? 'jpg' : 'bin';
      const filename = `${file.title}.${extension}`;

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
      // Fallback: open in new tab
      window.open(file.fileUrl, '_blank');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative mx-4 max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-card shadow-2xl animate-fade-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {file.fileType === 'pdf' && <FileText className="h-5 w-5 flex-shrink-0 text-destructive" />}
            {file.fileType === 'image' && <Image className="h-5 w-5 flex-shrink-0 text-accent" />}
            {file.fileType === 'ppt' && <Presentation className="h-5 w-5 flex-shrink-0 text-secondary" />}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-foreground">{file.title}</h2>
              <p className="text-xs text-muted-foreground">{file.category} • {file.size}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!hasPreviewUrl || isDownloading}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-colors',
                hasPreviewUrl && !isDownloading ? 'text-foreground hover:bg-muted/80' : 'pointer-events-none text-muted-foreground/50'
              )}
              title={isDownloading ? 'Downloading...' : 'Download file'}
            >
              <Download className={cn('h-4 w-4', isDownloading && 'animate-pulse')} />
            </button>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80">
              <X className="h-4 w-4 text-foreground" />
            </button>
          </div>
        </div>

        <div className="max-h-[calc(90vh-60px)] overflow-auto p-6">
          {file.fileType === 'image' && (
            hasPreviewUrl ? (
              <img src={file.fileUrl} alt={file.title} className="max-h-[70vh] w-full rounded-lg object-contain" />
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl bg-muted p-8 text-center">
                <Image className="mb-4 h-20 w-20 text-accent/40" />
                <p className="text-sm text-muted-foreground">Preview gambar belum tersedia.</p>
              </div>
            )
          )}

          {file.fileType === 'pdf' && (
            isUploadedPdf ? (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-border bg-background p-3 md:p-4">
                  <Document
                    key={pdfKey}
                    file={file.fileUrl}
                    loading={<div className="py-16 text-center text-sm text-muted-foreground">Memuat PDF...</div>}
                    error={<div className="py-16 text-center text-sm text-destructive">PDF tidak bisa ditampilkan. Silakan unduh file dari tombol di atas.</div>}
                    onLoadSuccess={({ numPages }) => {
                      setPdfPages(numPages);
                      setCurrentPage(1);
                    }}
                  >
                    <div className="flex flex-col items-center gap-4">
                      <Page
                        key={currentPage}
                        pageNumber={currentPage}
                        width={Math.min(window.innerWidth - 120, 820)}
                        className="max-w-full overflow-hidden rounded-lg border border-border bg-card shadow-sm"
                        renderTextLayer
                        renderAnnotationLayer
                      />
                    </div>
                  </Document>
                  {pdfPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80 disabled:opacity-50"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="text-sm text-muted-foreground">
                        Halaman {currentPage} dari {pdfPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(pdfPages, prev + 1))}
                        disabled={currentPage === pdfPages}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80 disabled:opacity-50"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-center text-xs text-muted-foreground">
                  Preview PDF ditampilkan langsung di aplikasi tanpa viewer Chrome.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl bg-muted p-8">
                  <FileText className="mb-4 h-20 w-20 text-destructive/40" />
                  <h3 className="mb-1 text-lg font-semibold text-foreground">{file.title}</h3>
                  <p className="mb-4 text-sm text-muted-foreground">Dokumen PDF • {file.size}</p>
                  <div className="w-full max-w-md rounded-lg border border-border bg-card p-6">
                    <div className="space-y-2">
                      {[...Array(8)].map((_, index) => (
                        <div key={index} className="h-3 rounded bg-muted" style={{ width: `${60 + Math.random() * 40}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {file.fileType === 'ppt' && (
            hasPreviewUrl ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-border bg-muted/40 p-8 text-center">
                <Presentation className="mb-4 h-16 w-16 text-secondary" />
                <h3 className="mb-2 text-lg font-semibold text-foreground">{file.title}</h3>
                <p className="max-w-lg text-sm text-muted-foreground">
                  File PowerPoint berhasil diunggah. Preview slide langsung belum tersedia, tetapi file sudah bisa diunduh dari tombol di atas.
                </p>
                <a
                  href={file.fileUrl}
                  download
                  className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Unduh PowerPoint
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map(slide => (
                    <div
                      key={slide}
                      className={cn(
                        'flex aspect-video flex-col items-center justify-center rounded-xl border p-4 transition-colors',
                        activeSlide === slide ? 'border-primary bg-primary/5' : 'border-border bg-muted'
                      )}
                    >
                      <Presentation className="mb-2 h-8 w-8 text-secondary/50" />
                      <span className="text-xs font-medium text-muted-foreground">Slide {slide}</span>
                      <div className="mt-2 w-full space-y-1.5">
                        {[...Array(3)].map((_, index) => (
                          <div key={index} className="h-2 rounded bg-card" style={{ width: `${50 + Math.random() * 50}%` }} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => setActiveSlide(prev => Math.max(1, prev - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80"
                  >
                    <ChevronLeft className="h-4 w-4 text-foreground" />
                  </button>
                  <span className="text-sm font-medium text-muted-foreground">Slide {activeSlide} / 4</span>
                  <button
                    onClick={() => setActiveSlide(prev => Math.min(4, prev + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80"
                  >
                    <ChevronRight className="h-4 w-4 text-foreground" />
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
