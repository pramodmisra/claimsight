import { useState } from 'react';
import type { CapturedImage } from '../types';

interface ImageGalleryProps {
  images: CapturedImage[];
}

export default function ImageGallery({ images }: ImageGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<CapturedImage | null>(null);

  if (images.length === 0) {
    return (
      <div className="px-4 py-3">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide">
            Captured Images
          </h3>
        </div>
        <div className="text-center py-6 text-text-muted text-xs">
          <p>No images captured yet.</p>
          <p className="mt-1">Images will appear as the agent processes your claim.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-2 mb-3">
        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide">
          Captured Images
        </h3>
        <span className="ml-auto text-xs text-text-muted">{images.length}</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {images.map((img) => (
          <div
            key={img.id}
            className="relative group cursor-pointer rounded-lg overflow-hidden border border-border shadow-sm hover:shadow-md transition-shadow fade-in-up"
            onClick={() => setSelectedImage(img)}
          >
            <img
              src={img.src}
              alt={img.label || 'Captured'}
              className="w-full h-24 object-cover"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-1.5">
              <span className="text-white text-[10px] font-medium">{img.label}</span>
            </div>
            {/* Type badge */}
            <div className="absolute top-1 right-1">
              <span
                className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${
                  img.type === 'annotated'
                    ? 'bg-orange-500 text-white'
                    : img.type === 'estimate' || img.type === 'infographic'
                      ? 'bg-green-500 text-white'
                      : img.type === 'repair'
                        ? 'bg-purple-500 text-white'
                        : 'bg-blue-500 text-white'
                }`}
              >
                {img.type === 'annotated' ? 'AI' : img.type === 'estimate' || img.type === 'infographic' ? '$' : img.type === 'repair' ? 'VIZ' : 'RAW'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-2xl max-h-[80vh] bg-white rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedImage.src}
              alt={selectedImage.label || 'Captured'}
              className="w-full h-auto max-h-[70vh] object-contain"
            />
            <div className="p-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-text">{selectedImage.label}</p>
                <p className="text-xs text-text-muted">
                  {new Date(selectedImage.timestamp).toLocaleTimeString()}
                </p>
              </div>
              <span
                className={`text-xs font-medium px-2 py-1 rounded-full ${
                  selectedImage.type === 'annotated'
                    ? 'bg-orange-100 text-orange-700'
                    : selectedImage.type === 'estimate' || selectedImage.type === 'infographic'
                      ? 'bg-green-100 text-green-700'
                      : selectedImage.type === 'repair'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-blue-100 text-blue-700'
                }`}
              >
                {selectedImage.type === 'annotated'
                  ? 'AI Annotated'
                  : selectedImage.type === 'estimate' || selectedImage.type === 'infographic'
                    ? 'Cost Estimate'
                    : selectedImage.type === 'repair'
                      ? 'Repair Preview'
                      : 'Raw Capture'}
              </span>
            </div>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-2 right-2 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
