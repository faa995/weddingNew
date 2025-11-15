import { useState } from "react";
import { X, ChevronLeft, ChevronRight, Loader2, ImageIcon } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import ScrollAnimator from "./ScrollAnimator";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import type { Gallery as GalleryType } from "@shared/schema";

export default function Gallery() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { data: galleryItems, isLoading } = useQuery<GalleryType[]>({
    queryKey: ['/api/gallery'],
  });

  const sortedGalleryItems = galleryItems
    ? [...galleryItems].sort((a, b) => (a.order || 0) - (b.order || 0))
    : [];

  const openModal = (index: number) => {
    setCurrentImageIndex(index);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % sortedGalleryItems.length);
  };

  const prevImage = () => {
    setCurrentImageIndex(
      (prev) => (prev - 1 + sortedGalleryItems.length) % sortedGalleryItems.length
    );
  };

  return (
    <section id="gallery" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <ScrollAnimator>
          <div className="text-center mb-16">
            <h2 className="font-cormorant text-4xl md:text-5xl mb-4">
              La Nostra Galleria
            </h2>
            <div className="w-20 h-0.5 bg-primary mx-auto mb-6"></div>
            <p className="max-w-3xl mx-auto text-gray-700">
              I momenti più belli della nostra storia insieme.
            </p>
          </div>
        </ScrollAnimator>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : sortedGalleryItems.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <ImageIcon className="mx-auto h-16 w-16 opacity-20 mb-4" />
            <p className="text-lg">Nessuna foto disponibile al momento.</p>
            <p className="text-sm mt-2">Le foto verranno aggiunte presto!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sortedGalleryItems.map((item, index) => (
              <ScrollAnimator key={item.id}>
                <div
                  className="relative overflow-hidden rounded-lg shadow-md cursor-pointer transition-transform duration-300 hover:scale-[1.02] group"
                  onClick={() => openModal(index)}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title || `Galleria immagine ${index + 1}`}
                    className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {item.title && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end">
                      <p className="text-white font-light text-sm p-4 w-full">
                        {item.title}
                      </p>
                    </div>
                  )}
                </div>
              </ScrollAnimator>
            ))}
          </div>
        )}
      </div>

      {/* Image Modal */}
      {sortedGalleryItems.length > 0 && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-screen-lg p-0 bg-transparent border-none">
            <div className="relative flex items-center justify-center bg-black bg-opacity-90 w-full h-full rounded-lg">
              <button
                onClick={closeModal}
                className="absolute top-4 right-4 text-white hover:text-primary transition-colors z-50"
                aria-label="Close modal"
              >
                <X className="h-8 w-8" />
              </button>

              {sortedGalleryItems.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 text-white hover:text-primary transition-colors z-40"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-10 w-10" />
                  </button>

                  <button
                    onClick={nextImage}
                    className="absolute right-4 text-white hover:text-primary transition-colors z-40"
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-10 w-10" />
                  </button>
                </>
              )}

              <AnimatePresence mode="wait">
                <motion.img
                  key={currentImageIndex}
                  src={sortedGalleryItems[currentImageIndex].imageUrl}
                  alt={sortedGalleryItems[currentImageIndex].title || `Galleria immagine ${currentImageIndex + 1}`}
                  className="max-w-[90%] max-h-[80vh] object-contain"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                />
              </AnimatePresence>

              {sortedGalleryItems.length > 1 && (
                <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {sortedGalleryItems.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        index === currentImageIndex ? "bg-primary" : "bg-gray-400"
                      }`}
                      aria-label={`Go to image ${index + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
