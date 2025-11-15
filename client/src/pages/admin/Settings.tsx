import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import AdminLayout from './components/AdminLayout';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Loader2, 
  MapPin,
  Gift,
  Phone,
  Plus,
  Edit,
  Trash2,
  CreditCard,
  Calendar,
  BookHeart,
  Heart,
} from 'lucide-react';
import { StoryTabContent } from './components/StoryTabContent';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  updateTravelInfoSchema,
  updateGiftRegistrySettingsSchema,
  updateBankDetailsSchema,
  updateContactInfoSchema,
  updateWeddingDetailsSchema,
  type TravelInfo,
  type TravelAccommodation,
  type GiftRegistrySettings,
  type BankDetails,
  type ContactInfo,
  type WeddingDetails,
  type StorySection,
} from '@shared/schema';

// Form schemas
const travelInfoFormSchema = updateTravelInfoSchema.extend({
  venueName: z.string().min(1, "Il nome della location è obbligatorio"),
  venueAddress: z.string().min(1, "L'indirizzo è obbligatorio"),
  enableChurch: z.boolean().default(false),
  churchName: z.string().optional().nullable().or(z.literal("")),
  churchAddress: z.string().optional().nullable().or(z.literal("")),
  churchMapsUrl: z.string().url("URL mappa non valido").optional().nullable().or(z.literal("")),
});

const accommodationFormSchema = z.object({
  name: z.string().min(1, "Il nome è obbligatorio"),
  description: z.string().optional().nullable().or(z.literal("")),
  distanceFromVenue: z.string().optional().nullable().or(z.literal("")),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  rateText: z.string().optional().nullable().or(z.literal("")),
  bookingUrl: z.string().url("URL non valido").optional().nullable().or(z.literal("")),
  order: z.number().default(0),
});

const weddingDetailsFormSchema = updateWeddingDetailsSchema.extend({
  brideName: z.string().min(1, "Il nome della sposa è obbligatorio"),
  groomName: z.string().min(1, "Il nome dello sposo è obbligatorio"),
  weddingDate: z.string().min(1, "La data del matrimonio è obbligatoria"),
  coupleInitials: z.string().min(1, "Le iniziali della coppia sono obbligatorie"),
  siteTitle: z.string().min(1, "Il titolo del sito è obbligatorio"),
  welcomeMessage: z.string().min(1, "Il messaggio di benvenuto è obbligatorio"),
  footerMessage: z.string().optional().or(z.literal("")),
  backgroundMusicUrl: z.string().url("URL YouTube non valido").optional().or(z.literal("")),
});

const giftRegistryFormSchema = updateGiftRegistrySettingsSchema;

const bankDetailsFormSchema = updateBankDetailsSchema;
const contactInfoFormSchema = updateContactInfoSchema.extend({
  email: z.string().email("Email non valida").min(1, "L'email è obbligatoria"),
});

const rsvpConfigFormSchema = z.object({
  rsvpEmail: z.string().email("Email non valida").min(1, "L'email RSVP è obbligatoria"),
  rsvpDeadlineDate: z.string().min(1, "La data di scadenza RSVP è obbligatoria"),
  smtpHost: z.string().min(1, "L'host SMTP è obbligatorio"),
  smtpPort: z.string().min(1, "La porta SMTP è obbligatoria"),
  smtpUser: z.string().min(1, "L'utente SMTP è obbligatorio"),
  // Password is optional - only required if changing it
  smtpPassword: z.string().optional().or(z.literal("")),
});

type WeddingDetailsFormValues = z.infer<typeof weddingDetailsFormSchema>;
type RsvpConfigFormValues = z.infer<typeof rsvpConfigFormSchema>;
type TravelInfoFormValues = z.infer<typeof travelInfoFormSchema>;
type AccommodationFormValues = z.infer<typeof accommodationFormSchema>;
type GiftRegistryFormValues = z.infer<typeof giftRegistryFormSchema>;
type BankDetailsFormValues = z.infer<typeof bankDetailsFormSchema>;
type ContactInfoFormValues = z.infer<typeof contactInfoFormSchema>;

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("wedding-details");
  const [accommodationDialogOpen, setAccommodationDialogOpen] = useState(false);
  const [editingAccommodation, setEditingAccommodation] = useState<TravelAccommodation | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [accommodationToDelete, setAccommodationToDelete] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch data
  const { data: weddingDetails, isLoading: weddingLoading } = useQuery<WeddingDetails>({
    queryKey: ['/api/admin/wedding-details'],
  });

  const { data: travelData, isLoading: travelLoading } = useQuery<TravelInfo & { accommodations: TravelAccommodation[] }>({
    queryKey: ['/api/travel'],
  });

  const { data: giftRegistry, isLoading: giftLoading } = useQuery<GiftRegistrySettings>({
    queryKey: ['/api/gift-registry'],
  });

  const { data: bankDetails, isLoading: bankLoading } = useQuery<BankDetails>({
    queryKey: ['/api/bank-details'],
  });

  const { data: contactInfo, isLoading: contactLoading } = useQuery<ContactInfo>({
    queryKey: ['/api/contact'],
  });

  const { data: rsvpConfig, isLoading: rsvpConfigLoading } = useQuery<Record<string, string>>({
    queryKey: ['/api/admin/rsvp-config'],
  });

  // Travel Info Form
  const travelInfoForm = useForm<TravelInfoFormValues>({
    resolver: zodResolver(travelInfoFormSchema),
    defaultValues: {
      venueName: '',
      venueAddress: '',
      mapsUrl: '',
      latitude: '',
      longitude: '',
      directionsText: '',
      enableChurch: false,
      churchName: '',
      churchAddress: '',
      churchMapsUrl: '',
    },
  });

  // Accommodation Form
  const accommodationForm = useForm<AccommodationFormValues>({
    resolver: zodResolver(accommodationFormSchema),
    defaultValues: {
      name: '',
      description: '',
      distanceFromVenue: '',
      rating: undefined,
      rateText: '',
      bookingUrl: '',
      order: 0,
    },
  });

  // Gift Registry Form
  const giftRegistryForm = useForm<GiftRegistryFormValues>({
    resolver: zodResolver(giftRegistryFormSchema),
    defaultValues: {
      giftListDescription: '',
      honeymoonDescription: '',
      enableGiftList: true,
      enableHoneymoon: true,
      giftListUrl: '',
      honeymoonUrl: '',
    },
  });

  // Bank Details Form
  const bankDetailsForm = useForm<BankDetailsFormValues>({
    resolver: zodResolver(bankDetailsFormSchema),
    defaultValues: {
      enabled: false,
      bankName: '',
      accountName: '',
      iban: '',
      bic: '',
      notes: '',
    },
  });

  // Contact Info Form
  const contactInfoForm = useForm<ContactInfoFormValues>({
    resolver: zodResolver(contactInfoFormSchema),
    defaultValues: {
      email: '',
      phonePrimaryLabel: '',
      phonePrimaryNumber: '',
      phoneSecondaryLabel: '',
      phoneSecondaryNumber: '',
    },
  });

  // Wedding Details Form
  const weddingDetailsForm = useForm<WeddingDetailsFormValues>({
    resolver: zodResolver(weddingDetailsFormSchema),
    defaultValues: {
      brideName: '',
      groomName: '',
      weddingDate: '',
      coupleInitials: '',
      siteTitle: '',
      welcomeMessage: '',
      footerMessage: '',
      backgroundMusicUrl: '',
    },
  });

  // RSVP Config Form
  const rsvpConfigForm = useForm<RsvpConfigFormValues>({
    resolver: zodResolver(rsvpConfigFormSchema),
    defaultValues: {
      rsvpEmail: '',
      rsvpDeadlineDate: '',
      smtpHost: '',
      smtpPort: '',
      smtpUser: '',
      smtpPassword: '',
    },
  });

  // Update forms when data is loaded
  useEffect(() => {
    if (travelData) {
      travelInfoForm.reset({
        venueName: travelData.venueName || '',
        venueAddress: travelData.venueAddress || '',
        mapsUrl: travelData.mapsUrl || '',
        latitude: travelData.latitude || '',
        longitude: travelData.longitude || '',
        directionsText: travelData.directionsText || '',
        enableChurch: travelData.enableChurch ?? false,
        churchName: travelData.churchName || '',
        churchAddress: travelData.churchAddress || '',
        churchMapsUrl: travelData.churchMapsUrl || '',
      });
    }
  }, [travelData, travelInfoForm]);

  useEffect(() => {
    if (giftRegistry) {
      giftRegistryForm.reset({
        giftListDescription: giftRegistry.giftListDescription || '',
        honeymoonDescription: giftRegistry.honeymoonDescription || '',
        enableGiftList: giftRegistry.enableGiftList ?? true,
        enableHoneymoon: giftRegistry.enableHoneymoon ?? true,
        giftListUrl: giftRegistry.giftListUrl || '',
        honeymoonUrl: giftRegistry.honeymoonUrl || '',
      });
    }
  }, [giftRegistry, giftRegistryForm]);

  useEffect(() => {
    if (bankDetails) {
      bankDetailsForm.reset({
        enabled: bankDetails.enabled ?? false,
        bankName: bankDetails.bankName || '',
        accountName: bankDetails.accountName || '',
        iban: bankDetails.iban || '',
        bic: bankDetails.bic || '',
        notes: bankDetails.notes || '',
      });
    }
  }, [bankDetails, bankDetailsForm]);

  useEffect(() => {
    if (contactInfo) {
      contactInfoForm.reset({
        email: contactInfo.email || '',
        phonePrimaryLabel: contactInfo.phonePrimaryLabel || '',
        phonePrimaryNumber: contactInfo.phonePrimaryNumber || '',
        phoneSecondaryLabel: contactInfo.phoneSecondaryLabel || '',
        phoneSecondaryNumber: contactInfo.phoneSecondaryNumber || '',
      });
    }
  }, [contactInfo, contactInfoForm]);

  useEffect(() => {
    if (weddingDetails) {
      weddingDetailsForm.reset({
        brideName: weddingDetails.brideName || '',
        groomName: weddingDetails.groomName || '',
        weddingDate: weddingDetails.weddingDate || '',
        coupleInitials: weddingDetails.coupleInitials || '',
        siteTitle: weddingDetails.siteTitle || '',
        welcomeMessage: weddingDetails.welcomeMessage || '',
        footerMessage: weddingDetails.footerMessage || '',
        backgroundMusicUrl: weddingDetails.backgroundMusicUrl || '',
      });
    }
  }, [weddingDetails, weddingDetailsForm]);

  useEffect(() => {
    if (editingAccommodation) {
      accommodationForm.reset({
        name: editingAccommodation.name,
        description: editingAccommodation.description || '',
        distanceFromVenue: editingAccommodation.distanceFromVenue || '',
        rating: editingAccommodation.rating || undefined,
        rateText: editingAccommodation.rateText || '',
        bookingUrl: editingAccommodation.bookingUrl || '',
        order: editingAccommodation.order || 0,
      });
    } else {
      accommodationForm.reset({
        name: '',
        description: '',
        distanceFromVenue: '',
        rating: undefined,
        rateText: '',
        bookingUrl: '',
        order: travelData?.accommodations?.length || 0,
      });
    }
  }, [editingAccommodation, travelData?.accommodations?.length, accommodationForm]);

  useEffect(() => {
    if (rsvpConfig) {
      rsvpConfigForm.reset({
        rsvpEmail: rsvpConfig.rsvpEmail || '',
        rsvpDeadlineDate: rsvpConfig.rsvpDeadlineDate || '',
        smtpHost: rsvpConfig.smtpHost || '',
        smtpPort: rsvpConfig.smtpPort || '',
        smtpUser: rsvpConfig.smtpUser || '',
        // Password is always empty from server for security - user must re-enter to change
        smtpPassword: '',
      });
    }
  }, [rsvpConfig, rsvpConfigForm]);

  // Mutations
  const updateTravelInfoMutation = useMutation({
    mutationFn: async (data: TravelInfoFormValues) => {
      const response = await apiRequest('/api/admin/travel', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/travel'] });
      toast({
        title: 'Informazioni salvate',
        description: 'Le informazioni di viaggio sono state aggiornate.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  const createAccommodationMutation = useMutation({
    mutationFn: async (data: AccommodationFormValues) => {
      const payload = {
        ...data,
        travelInfoId: travelData?.id || 1,
        description: data.description || null,
        distanceFromVenue: data.distanceFromVenue || null,
        rating: data.rating || null,
        bookingUrl: data.bookingUrl || null,
        rateText: data.rateText || null,
      };
      const response = await apiRequest('/api/admin/travel/accommodations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante la creazione');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/travel'] });
      toast({
        title: 'Sistemazione aggiunta',
        description: 'La sistemazione è stata aggiunta con successo.',
      });
      setAccommodationDialogOpen(false);
      setEditingAccommodation(null);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante la creazione',
        variant: 'destructive',
      });
    },
  });

  const updateAccommodationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: AccommodationFormValues }) => {
      const payload = {
        ...data,
        description: data.description || null,
        distanceFromVenue: data.distanceFromVenue || null,
        rating: data.rating || null,
        bookingUrl: data.bookingUrl || null,
        rateText: data.rateText || null,
      };
      const response = await apiRequest(`/api/admin/travel/accommodations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/travel'] });
      toast({
        title: 'Sistemazione aggiornata',
        description: 'La sistemazione è stata aggiornata con successo.',
      });
      setAccommodationDialogOpen(false);
      setEditingAccommodation(null);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante l\'aggiornamento',
        variant: 'destructive',
      });
    },
  });

  const deleteAccommodationMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`/api/admin/travel/accommodations/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'eliminazione');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/travel'] });
      toast({
        title: 'Sistemazione eliminata',
        description: 'La sistemazione è stata eliminata con successo.',
      });
      setDeleteDialogOpen(false);
      setAccommodationToDelete(null);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante l\'eliminazione',
        variant: 'destructive',
      });
    },
  });

  const updateGiftRegistryMutation = useMutation({
    mutationFn: async (data: GiftRegistryFormValues) => {
      const payload = {
        ...data,
        giftListUrl: data.giftListUrl || null,
        honeymoonUrl: data.honeymoonUrl || null,
      };
      const response = await apiRequest('/api/admin/gift-registry', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gift-registry'] });
      toast({
        title: 'Impostazioni salvate',
        description: 'Le impostazioni della lista nozze sono state aggiornate.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  const updateBankDetailsMutation = useMutation({
    mutationFn: async (data: BankDetailsFormValues) => {
      const payload = {
        ...data,
        bankName: data.bankName || null,
        accountName: data.accountName || null,
        iban: data.iban || null,
        bic: data.bic || null,
        notes: data.notes || null,
      };
      const response = await apiRequest('/api/admin/bank-details', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bank-details'] });
      toast({
        title: 'Coordinate bancarie salvate',
        description: 'Le coordinate bancarie sono state aggiornate.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  const updateContactInfoMutation = useMutation({
    mutationFn: async (data: ContactInfoFormValues) => {
      const payload = {
        ...data,
        phonePrimaryLabel: data.phonePrimaryLabel || null,
        phonePrimaryNumber: data.phonePrimaryNumber || null,
        phoneSecondaryLabel: data.phoneSecondaryLabel || null,
        phoneSecondaryNumber: data.phoneSecondaryNumber || null,
      };
      const response = await apiRequest('/api/admin/contact-info', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/contact'] });
      toast({
        title: 'Contatti salvati',
        description: 'Le informazioni di contatto sono state aggiornate.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  // Form handlers
  const onTravelInfoSubmit = (values: TravelInfoFormValues) => {
    updateTravelInfoMutation.mutate(values);
  };

  const onAccommodationSubmit = (values: AccommodationFormValues) => {
    if (editingAccommodation) {
      updateAccommodationMutation.mutate({ id: editingAccommodation.id, data: values });
    } else {
      createAccommodationMutation.mutate(values);
    }
  };

  const onGiftRegistrySubmit = (values: GiftRegistryFormValues) => {
    updateGiftRegistryMutation.mutate(values);
  };

  const onBankDetailsSubmit = (values: BankDetailsFormValues) => {
    updateBankDetailsMutation.mutate(values);
  };

  const onContactInfoSubmit = (values: ContactInfoFormValues) => {
    updateContactInfoMutation.mutate(values);
  };

  const handleEditAccommodation = (accommodation: TravelAccommodation) => {
    setEditingAccommodation(accommodation);
    setAccommodationDialogOpen(true);
  };

  const handleDeleteAccommodation = (id: number) => {
    setAccommodationToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (accommodationToDelete) {
      deleteAccommodationMutation.mutate(accommodationToDelete);
    }
  };

  const updateWeddingDetailsMutation = useMutation({
    mutationFn: async (data: WeddingDetailsFormValues) => {
      return apiRequest('/api/admin/wedding-details', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/wedding-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wedding-details'] });
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
      toast({
        title: 'Dettagli salvati',
        description: 'I dettagli del matrimonio sono stati aggiornati.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  const onWeddingDetailsSubmit = (values: WeddingDetailsFormValues) => {
    updateWeddingDetailsMutation.mutate(values);
  };

  const updateRsvpConfigMutation = useMutation({
    mutationFn: async (data: RsvpConfigFormValues) => {
      return apiRequest('/api/admin/rsvp-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rsvp-config'] });
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
      toast({
        title: 'Impostazioni RSVP salvate',
        description: 'Le impostazioni RSVP sono state aggiornate.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il salvataggio',
        variant: 'destructive',
      });
    },
  });

  const onRsvpConfigSubmit = (values: RsvpConfigFormValues) => {
    updateRsvpConfigMutation.mutate(values);
  };

  const testSmtpMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/admin/test-smtp', {
        method: 'POST',
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: 'Test SMTP riuscito',
        description: data.message || 'La connessione SMTP funziona correttamente.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Test SMTP fallito',
        description: error?.message || 'Impossibile connettersi al server SMTP. Verifica le credenziali.',
        variant: 'destructive',
      });
    },
  });

  const handleTestSmtp = () => {
    testSmtpMutation.mutate();
  };

  const isLoading = weddingLoading || travelLoading || giftLoading || bankLoading || contactLoading || rsvpConfigLoading;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold">Impostazioni</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-6 mb-4">
            <TabsTrigger value="wedding-details" className="flex items-center gap-2" data-testid="tab-wedding-details">
              <Calendar className="h-4 w-4" />
              <span className="hidden md:inline">Dettagli</span>
            </TabsTrigger>
            <TabsTrigger value="story" className="flex items-center gap-2" data-testid="tab-story">
              <Heart className="h-4 w-4" />
              <span className="hidden md:inline">Storia</span>
            </TabsTrigger>
            <TabsTrigger value="travel" className="flex items-center gap-2" data-testid="tab-travel">
              <MapPin className="h-4 w-4" />
              <span className="hidden md:inline">Viaggio</span>
            </TabsTrigger>
            <TabsTrigger value="gift-registry" className="flex items-center gap-2" data-testid="tab-gift-registry">
              <Gift className="h-4 w-4" />
              <span className="hidden md:inline">Lista</span>
            </TabsTrigger>
            <TabsTrigger value="contacts" className="flex items-center gap-2" data-testid="tab-contacts">
              <Phone className="h-4 w-4" />
              <span className="hidden md:inline">Contatti</span>
            </TabsTrigger>
            <TabsTrigger value="rsvp-config" className="flex items-center gap-2" data-testid="tab-rsvp-config">
              <CreditCard className="h-4 w-4" />
              <span className="hidden md:inline">RSVP</span>
            </TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Wedding Details Tab */}
              <TabsContent value="wedding-details">
                <Card>
                  <CardHeader>
                    <CardTitle>Dettagli Matrimonio</CardTitle>
                    <CardDescription>
                      Configura i dettagli principali del matrimonio
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...weddingDetailsForm}>
                      <form onSubmit={weddingDetailsForm.handleSubmit(onWeddingDetailsSubmit)} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <FormField
                            control={weddingDetailsForm.control}
                            name="brideName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nome Sposa*</FormLabel>
                                <FormControl>
                                  <Input placeholder="Nome Sposa" {...field} data-testid="input-bride-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={weddingDetailsForm.control}
                            name="groomName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nome Sposo*</FormLabel>
                                <FormControl>
                                  <Input placeholder="Nome Sposo" {...field} data-testid="input-groom-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={weddingDetailsForm.control}
                          name="weddingDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Data Matrimonio*</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} data-testid="input-wedding-date" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid gap-4 md:grid-cols-2">
                          <FormField
                            control={weddingDetailsForm.control}
                            name="coupleInitials"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Iniziali Coppia*</FormLabel>
                                <FormControl>
                                  <Input placeholder="F & D" {...field} value={field.value || ''} data-testid="input-couple-initials" />
                                </FormControl>
                                <FormDescription>
                                  Le iniziali della coppia da mostrare nel logo
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={weddingDetailsForm.control}
                            name="siteTitle"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Titolo Sito*</FormLabel>
                                <FormControl>
                                  <Input placeholder="Il nostro matrimonio" {...field} value={field.value || ''} data-testid="input-site-title" />
                                </FormControl>
                                <FormDescription>
                                  Il titolo del sito mostrato nel tab del browser
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={weddingDetailsForm.control}
                          name="welcomeMessage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Messaggio di Benvenuto*</FormLabel>
                              <FormControl>
                                <Input placeholder="Benvenuti al nostro matrimonio" {...field} value={field.value || ''} data-testid="input-welcome-message" />
                              </FormControl>
                              <FormDescription>
                                Il messaggio di benvenuto mostrato nella home page
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={weddingDetailsForm.control}
                          name="footerMessage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Messaggio Footer</FormLabel>
                              <FormControl>
                                <Input placeholder="© 2025 - Il nostro matrimonio" {...field} value={field.value || ''} data-testid="input-footer-message" />
                              </FormControl>
                              <FormDescription>
                                Messaggio opzionale da mostrare nel footer del sito
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={weddingDetailsForm.control}
                          name="backgroundMusicUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URL Musica di Sottofondo</FormLabel>
                              <FormControl>
                                <Input placeholder="https://www.youtube.com/watch?v=..." {...field} value={field.value || ''} data-testid="input-background-music-url" />
                              </FormControl>
                              <FormDescription>
                                URL YouTube da cui riprodurre l'audio di sottofondo (solo audio, nessun video)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" disabled={updateWeddingDetailsMutation.isPending} data-testid="button-save-wedding-details">
                          {updateWeddingDetailsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Salva Dettagli
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Story Tab */}
              <TabsContent value="story">
                <StoryTabContent />
              </TabsContent>

              {/* Travel Tab */}
              <TabsContent value="travel">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Informazioni Viaggio</CardTitle>
                      <CardDescription>
                        Configura le informazioni sulla location del matrimonio
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...travelInfoForm}>
                        <form onSubmit={travelInfoForm.handleSubmit(onTravelInfoSubmit)} className="space-y-4">
                          <FormField
                            control={travelInfoForm.control}
                            name="venueName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nome Location*</FormLabel>
                                <FormControl>
                                  <Input placeholder="Villa delle Rose" {...field} value={field.value || ''} data-testid="input-venue-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={travelInfoForm.control}
                            name="venueAddress"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Indirizzo*</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Via Example 123, 00100 Roma" {...field} value={field.value || ''} data-testid="input-venue-address" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={travelInfoForm.control}
                              name="latitude"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Latitudine</FormLabel>
                                  <FormControl>
                                    <Input placeholder="41.9028" {...field} value={field.value || ''} data-testid="input-latitude" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={travelInfoForm.control}
                              name="longitude"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Longitudine</FormLabel>
                                  <FormControl>
                                    <Input placeholder="12.4964" {...field} value={field.value || ''} data-testid="input-longitude" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={travelInfoForm.control}
                            name="mapsUrl"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>URL Google Maps</FormLabel>
                                <FormControl>
                                  <Input placeholder="https://maps.google.com/..." {...field} value={field.value || ''} data-testid="input-maps-url" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={travelInfoForm.control}
                            name="directionsText"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Indicazioni Stradali</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Istruzioni per raggiungere la location..." {...field} value={field.value || ''} data-testid="input-directions-text" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <div className="border-t pt-4">
                            <FormField
                              control={travelInfoForm.control}
                              name="enableChurch"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                  <div className="space-y-0.5">
                                    <FormLabel className="text-base">Mostra Chiesa</FormLabel>
                                    <FormDescription>
                                      Abilita per mostrare le informazioni sulla chiesa della cerimonia
                                    </FormDescription>
                                  </div>
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                      data-testid="switch-enable-church"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            
                            {travelInfoForm.watch('enableChurch') && (
                              <div className="mt-4 space-y-4 pl-4 border-l-2 border-primary/20">
                                <FormField
                                  control={travelInfoForm.control}
                                  name="churchName"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Nome Chiesa</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Chiesa di San Pietro" {...field} value={field.value || ''} data-testid="input-church-name" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={travelInfoForm.control}
                                  name="churchAddress"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Indirizzo Chiesa</FormLabel>
                                      <FormControl>
                                        <Textarea placeholder="Piazza San Pietro, 00120 Città del Vaticano" {...field} value={field.value || ''} data-testid="input-church-address" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={travelInfoForm.control}
                                  name="churchMapsUrl"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>URL Google Maps Chiesa</FormLabel>
                                      <FormControl>
                                        <Input placeholder="https://maps.google.com/..." {...field} value={field.value || ''} data-testid="input-church-maps-url" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            )}
                          </div>
                          
                          <Button type="submit" disabled={updateTravelInfoMutation.isPending} data-testid="button-save-travel-info">
                            {updateTravelInfoMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salva Informazioni
                          </Button>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>Sistemazioni</CardTitle>
                          <CardDescription>
                            Gestisci le sistemazioni consigliate per gli ospiti
                          </CardDescription>
                        </div>
                        <Dialog open={accommodationDialogOpen} onOpenChange={(open) => {
                          setAccommodationDialogOpen(open);
                          if (!open) setEditingAccommodation(null);
                        }}>
                          <DialogTrigger asChild>
                            <Button data-testid="button-add-accommodation">
                              <Plus className="mr-2 h-4 w-4" />
                              Aggiungi Sistemazione
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>
                                {editingAccommodation ? 'Modifica Sistemazione' : 'Aggiungi Sistemazione'}
                              </DialogTitle>
                              <DialogDescription>
                                {editingAccommodation 
                                  ? 'Modifica i dettagli della sistemazione' 
                                  : 'Aggiungi una nuova sistemazione consigliata'}
                              </DialogDescription>
                            </DialogHeader>
                            <Form {...accommodationForm}>
                              <form onSubmit={accommodationForm.handleSubmit(onAccommodationSubmit)} className="space-y-4">
                                <FormField
                                  control={accommodationForm.control}
                                  name="name"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Nome*</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Hotel Example" {...field} data-testid="input-accommodation-name" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={accommodationForm.control}
                                  name="description"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Descrizione</FormLabel>
                                      <FormControl>
                                        <Textarea placeholder="Hotel moderno nel centro storico con vista panoramica..." {...field} value={field.value || ''} data-testid="input-accommodation-description" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <div className="grid gap-4 md:grid-cols-2">
                                  <FormField
                                    control={accommodationForm.control}
                                    name="distanceFromVenue"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Distanza dalla Location</FormLabel>
                                        <FormControl>
                                          <Input placeholder="5 km, 10 minuti" {...field} value={field.value || ''} data-testid="input-accommodation-distance" />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={accommodationForm.control}
                                    name="rating"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Rating (1-5)</FormLabel>
                                        <FormControl>
                                          <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                            value={field.value || ''}
                                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                                            data-testid="select-accommodation-rating"
                                          >
                                            <option value="">Nessun rating</option>
                                            <option value="1">⭐ 1 stella</option>
                                            <option value="2">⭐⭐ 2 stelle</option>
                                            <option value="3">⭐⭐⭐ 3 stelle</option>
                                            <option value="4">⭐⭐⭐⭐ 4 stelle</option>
                                            <option value="5">⭐⭐⭐⭐⭐ 5 stelle</option>
                                          </select>
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                                <FormField
                                  control={accommodationForm.control}
                                  name="rateText"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Tariffa</FormLabel>
                                      <FormControl>
                                        <Input placeholder="€100/notte" {...field} value={field.value || ''} data-testid="input-accommodation-rate" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={accommodationForm.control}
                                  name="bookingUrl"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>URL Prenotazione</FormLabel>
                                      <FormControl>
                                        <Input placeholder="https://..." {...field} value={field.value || ''} data-testid="input-accommodation-url" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={accommodationForm.control}
                                  name="order"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Ordine</FormLabel>
                                      <FormControl>
                                        <Input 
                                          type="number" 
                                          {...field} 
                                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                          data-testid="input-accommodation-order"
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <DialogFooter>
                                  <Button 
                                    type="submit" 
                                    disabled={createAccommodationMutation.isPending || updateAccommodationMutation.isPending}
                                    data-testid="button-save-accommodation"
                                  >
                                    {(createAccommodationMutation.isPending || updateAccommodationMutation.isPending) && (
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    {editingAccommodation ? 'Aggiorna' : 'Aggiungi'}
                                  </Button>
                                </DialogFooter>
                              </form>
                            </Form>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {!travelData?.accommodations || travelData.accommodations.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">
                          <MapPin className="mx-auto h-12 w-12 opacity-20 mb-2" />
                          <p>Nessuna sistemazione trovata</p>
                          <p className="text-sm">Clicca su "Aggiungi Sistemazione" per iniziare</p>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Nome</TableHead>
                              <TableHead>Tariffa</TableHead>
                              <TableHead>Link Prenotazione</TableHead>
                              <TableHead className="text-right">Azioni</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {travelData.accommodations.map((accommodation) => (
                              <TableRow key={accommodation.id} data-testid={`accommodation-row-${accommodation.id}`}>
                                <TableCell className="font-medium">{accommodation.name}</TableCell>
                                <TableCell>{accommodation.rateText || '-'}</TableCell>
                                <TableCell>
                                  {accommodation.bookingUrl ? (
                                    <a 
                                      href={accommodation.bookingUrl} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-primary hover:underline"
                                    >
                                      Prenota
                                    </a>
                                  ) : '-'}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleEditAccommodation(accommodation)}
                                      data-testid={`button-edit-accommodation-${accommodation.id}`}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteAccommodation(accommodation.id)}
                                      data-testid={`button-delete-accommodation-${accommodation.id}`}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Gift Registry Tab */}
              <TabsContent value="gift-registry">
                <Card>
                  <CardHeader>
                    <CardTitle>Impostazioni Lista Nozze</CardTitle>
                    <CardDescription>
                      Configura le opzioni per la lista nozze e le donazioni
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...giftRegistryForm}>
                      <form onSubmit={giftRegistryForm.handleSubmit(onGiftRegistrySubmit)} className="space-y-6">
                        <div className="space-y-4">
                          <FormField
                            control={giftRegistryForm.control}
                            name="enableGiftList"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Abilita Lista Nozze</FormLabel>
                                  <FormDescription>
                                    Mostra la sezione lista nozze agli invitati
                                  </FormDescription>
                                </div>
                                <FormControl>
                                  <Switch
                                    checked={field.value ?? true}
                                    onCheckedChange={field.onChange}
                                    data-testid="switch-enable-gift-list"
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={giftRegistryForm.control}
                            name="enableHoneymoon"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Abilita Viaggio di Nozze</FormLabel>
                                  <FormDescription>
                                    Mostra l'opzione per contribuire al viaggio di nozze
                                  </FormDescription>
                                </div>
                                <FormControl>
                                  <Switch
                                    checked={field.value ?? true}
                                    onCheckedChange={field.onChange}
                                    data-testid="switch-enable-honeymoon"
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={giftRegistryForm.control}
                          name="giftListDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descrizione Lista Nozze</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Visita la nostra lista nozze online per scegliere tra vari oggetti..."
                                  className="min-h-[100px]"
                                  {...field}
                                  value={field.value || ''}
                                  data-testid="input-gift-list-description"
                                />
                              </FormControl>
                              <FormDescription>
                                Testo mostrato nella card della Lista Nozze
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={giftRegistryForm.control}
                          name="honeymoonDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descrizione Luna di Miele</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Contribuisci al nostro viaggio di nozze, regalandoci un'esperienza..."
                                  className="min-h-[100px]"
                                  {...field}
                                  value={field.value || ''}
                                  data-testid="input-honeymoon-description"
                                />
                              </FormControl>
                              <FormDescription>
                                Testo mostrato nella card della Luna di Miele
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={giftRegistryForm.control}
                          name="giftListUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URL Lista Nozze</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="https://lista-nozze.example.com"
                                  {...field}
                                  value={field.value || ''}
                                  data-testid="input-gift-list-url"
                                />
                              </FormControl>
                              <FormDescription>
                                Link esterno alla lista nozze
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={giftRegistryForm.control}
                          name="honeymoonUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URL Luna di Miele</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="https://luna-di-miele.example.com"
                                  {...field}
                                  value={field.value || ''}
                                  data-testid="input-honeymoon-url"
                                />
                              </FormControl>
                              <FormDescription>
                                Link esterno per contribuire alla luna di miele
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" disabled={updateGiftRegistryMutation.isPending} data-testid="button-save-gift-registry">
                          {updateGiftRegistryMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Salva Impostazioni
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Contacts Tab */}
              <TabsContent value="contacts">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Coordinate Bancarie</CardTitle>
                      <CardDescription>
                        Configura le coordinate bancarie per ricevere donazioni
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...bankDetailsForm}>
                        <form onSubmit={bankDetailsForm.handleSubmit(onBankDetailsSubmit)} className="space-y-6">
                          <FormField
                            control={bankDetailsForm.control}
                            name="enabled"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">Abilita Coordinate Bancarie</FormLabel>
                                  <FormDescription>
                                    Mostra le coordinate bancarie agli invitati
                                  </FormDescription>
                                </div>
                                <FormControl>
                                  <Switch
                                    checked={field.value ?? false}
                                    onCheckedChange={field.onChange}
                                    data-testid="switch-enable-bank-details"
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={bankDetailsForm.control}
                            name="bankName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nome Banca</FormLabel>
                                <FormControl>
                                  <Input placeholder="Banca Example" {...field} value={field.value || ''} data-testid="input-bank-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={bankDetailsForm.control}
                            name="accountName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Intestatario Conto</FormLabel>
                                <FormControl>
                                  <Input placeholder="Mario Rossi" {...field} value={field.value || ''} data-testid="input-account-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={bankDetailsForm.control}
                            name="iban"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>IBAN</FormLabel>
                                <FormControl>
                                  <Input placeholder="IT00 X000 0000 0000 0000 0000 000" {...field} value={field.value || ''} data-testid="input-iban" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={bankDetailsForm.control}
                            name="bic"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>BIC/SWIFT</FormLabel>
                                <FormControl>
                                  <Input placeholder="EXAMPLEXX" {...field} value={field.value || ''} data-testid="input-bic" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={bankDetailsForm.control}
                            name="notes"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Note</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Note aggiuntive..." {...field} value={field.value || ''} data-testid="input-bank-notes" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="submit" disabled={updateBankDetailsMutation.isPending} data-testid="button-save-bank-details">
                            {updateBankDetailsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salva Coordinate Bancarie
                          </Button>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Informazioni di Contatto</CardTitle>
                      <CardDescription>
                        Configura le informazioni di contatto per gli ospiti
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...contactInfoForm}>
                        <form onSubmit={contactInfoForm.handleSubmit(onContactInfoSubmit)} className="space-y-6">
                          <FormField
                            control={contactInfoForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email*</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="contatto@example.com" {...field} data-testid="input-contact-email" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={contactInfoForm.control}
                              name="phonePrimaryLabel"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Etichetta Telefono Principale</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Sposo" {...field} value={field.value || ''} data-testid="input-phone-primary-label" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={contactInfoForm.control}
                              name="phonePrimaryNumber"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Numero Telefono Principale</FormLabel>
                                  <FormControl>
                                    <Input placeholder="+39 123 456 7890" {...field} value={field.value || ''} data-testid="input-phone-primary-number" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={contactInfoForm.control}
                              name="phoneSecondaryLabel"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Etichetta Telefono Secondario</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Sposa" {...field} value={field.value || ''} data-testid="input-phone-secondary-label" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={contactInfoForm.control}
                              name="phoneSecondaryNumber"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Numero Telefono Secondario</FormLabel>
                                  <FormControl>
                                    <Input placeholder="+39 098 765 4321" {...field} value={field.value || ''} data-testid="input-phone-secondary-number" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <Button type="submit" disabled={updateContactInfoMutation.isPending} data-testid="button-save-contact-info">
                            {updateContactInfoMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salva Contatti
                          </Button>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* RSVP Config Tab */}
              <TabsContent value="rsvp-config">
                <Card>
                  <CardHeader>
                    <CardTitle>Impostazioni RSVP</CardTitle>
                    <CardDescription>
                      Configura le impostazioni per la conferma di presenza e le notifiche email
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...rsvpConfigForm}>
                      <form onSubmit={rsvpConfigForm.handleSubmit(onRsvpConfigSubmit)} className="space-y-6">
                        <FormField
                          control={rsvpConfigForm.control}
                          name="rsvpEmail"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email RSVP*</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="rsvp@example.com" {...field} data-testid="input-rsvp-email" />
                              </FormControl>
                              <FormDescription>
                                Email dove ricevere le conferme di presenza
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={rsvpConfigForm.control}
                          name="rsvpDeadlineDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Data Scadenza RSVP*</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} data-testid="input-rsvp-deadline" />
                              </FormControl>
                              <FormDescription>
                                Data limite per confermare la presenza
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <div className="border-t pt-6 mt-6">
                          <h3 className="text-lg font-medium mb-4">Configurazione SMTP</h3>
                          <div className="space-y-4">
                            <FormField
                              control={rsvpConfigForm.control}
                              name="smtpHost"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Host SMTP*</FormLabel>
                                  <FormControl>
                                    <Input placeholder="smtp.gmail.com" {...field} data-testid="input-smtp-host" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={rsvpConfigForm.control}
                              name="smtpPort"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Porta SMTP*</FormLabel>
                                  <FormControl>
                                    <Input placeholder="587" {...field} data-testid="input-smtp-port" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={rsvpConfigForm.control}
                              name="smtpUser"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Utente SMTP*</FormLabel>
                                  <FormControl>
                                    <Input placeholder="user@example.com" {...field} data-testid="input-smtp-user" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={rsvpConfigForm.control}
                              name="smtpPassword"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Password SMTP</FormLabel>
                                  <FormControl>
                                    <Input type="password" placeholder="Lascia vuoto per non modificare" {...field} value={field.value || ''} data-testid="input-smtp-password" />
                                  </FormControl>
                                  <FormDescription>
                                    Lascia vuoto se non vuoi modificare la password esistente
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                          <Button type="submit" disabled={updateRsvpConfigMutation.isPending} data-testid="button-save-rsvp-config">
                            {updateRsvpConfigMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salva Impostazioni RSVP
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={handleTestSmtp}
                            disabled={testSmtpMutation.isPending}
                            data-testid="button-test-smtp"
                          >
                            {testSmtpMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Test Connessione SMTP
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </TabsContent>
            </>
          )}
        </Tabs>

        {/* Delete Accommodation Alert Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
              <AlertDialogDescription>
                Questa azione non può essere annullata. La sistemazione verrà eliminata permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Annulla</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete} data-testid="button-confirm-delete">
                Elimina
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
