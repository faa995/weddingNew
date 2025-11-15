import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import type { StorySection } from '@shared/schema';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const storySectionSchema = z.object({
  title: z.string().min(1, "Il titolo è obbligatorio"),
  content: z.string().min(1, "Il contenuto è obbligatorio"),
  imageAlt: z.string().nullable().optional(),
});

type StorySectionFormValues = z.infer<typeof storySectionSchema>;

export function StorySectionEditor({ section }: { section: StorySection }) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<StorySectionFormValues>({
    resolver: zodResolver(storySectionSchema),
    defaultValues: {
      title: section.title || '',
      content: section.content || '',
      imageAlt: section.imageAlt || '',
    },
  });

  useEffect(() => {
    form.reset({
      title: section.title || '',
      content: section.content || '',
      imageAlt: section.imageAlt || '',
    });
  }, [section, form]);

  const updateSectionMutation = useMutation({
    mutationFn: async (data: StorySectionFormValues) => {
      return apiRequest(`/api/admin/story/${section.slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/story'] });
      queryClient.invalidateQueries({ queryKey: ['/api/story'] });
      toast({
        title: "Successo",
        description: "Sezione aggiornata con successo",
      });
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare la sezione",
        variant: "destructive",
      });
      console.error("Error updating section:", error);
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);

      return apiRequest(`/api/admin/story/${section.slug}/image`, {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/story'] });
      queryClient.invalidateQueries({ queryKey: ['/api/story'] });
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      toast({
        title: "Successo",
        description: "Immagine caricata con successo",
      });
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: "Impossibile caricare l'immagine",
        variant: "destructive",
      });
      console.error("Error uploading image:", error);
    },
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "Errore",
        description: "L'immagine deve essere più piccola di 5MB",
        variant: "destructive",
      });
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast({
        title: "Errore",
        description: "Formato non supportato. Usa JPG, PNG o WEBP",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadImage = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      await uploadImageMutation.mutateAsync(file);
    } finally {
      setUploadingImage(false);
    }
  };

  const onSubmit = async (data: StorySectionFormValues) => {
    await updateSectionMutation.mutateAsync(data);
  };

  const sectionTitle = section.slug === 'meet' 
    ? 'Come Ci Siamo Conosciuti' 
    : 'La Proposta';

  return (
    <Card>
      <CardHeader>
        <CardTitle>{sectionTitle}</CardTitle>
        <CardDescription>
          Modifica il contenuto di questa sezione della storia
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Image Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Immagine</h3>
          
          {section.imageUrl && !previewUrl && (
            <div className="relative w-full max-w-md">
              <img
                src={section.imageUrl}
                alt={section.imageAlt || section.title}
                className="w-full h-64 object-cover rounded-lg border"
              />
            </div>
          )}

          {previewUrl && (
            <div className="relative w-full max-w-md">
              <img
                src={previewUrl}
                alt="Anteprima"
                className="w-full h-64 object-cover rounded-lg border"
              />
            </div>
          )}

          <div className="flex items-center gap-4">
            <Input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              onChange={handleImageChange}
              className="max-w-md"
              data-testid={`input-story-image-${section.slug}`}
            />
            {previewUrl && (
              <Button
                onClick={handleUploadImage}
                disabled={uploadingImage}
                data-testid={`button-upload-story-image-${section.slug}`}
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Caricamento...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Carica Immagine
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Text Content Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titolo</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      placeholder="Inserisci il titolo"
                      data-testid={`input-story-title-${section.slug}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contenuto</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Inserisci il testo della sezione"
                      className="min-h-[200px]"
                      data-testid={`input-story-content-${section.slug}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageAlt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrizione Immagine (Alt Text)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value || ''}
                      placeholder="Testo alternativo per l'immagine"
                      data-testid={`input-story-imagealt-${section.slug}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              disabled={updateSectionMutation.isPending}
              data-testid={`button-save-story-${section.slug}`}
            >
              {updateSectionMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvataggio...
                </>
              ) : (
                'Salva Modifiche'
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export function useStorySections() {
  return useQuery<StorySection[]>({
    queryKey: ['/api/admin/story'],
  });
}

export function StoryTabContent() {
  const { data: sections, isLoading } = useStorySections();

  const meetSection = sections?.find(s => s.slug === 'meet');
  const proposalSection = sections?.find(s => s.slug === 'proposal');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {meetSection && <StorySectionEditor key={meetSection.id} section={meetSection} />}
      {proposalSection && <StorySectionEditor key={proposalSection.id} section={proposalSection} />}
    </div>
  );
}
