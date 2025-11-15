import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import AdminLayout from './components/AdminLayout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  ArrowDown,
  ArrowUp,
  Calendar,
  Clock,
  Edit,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Star,
  AlertCircle,
} from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { formatDate, formatTime } from '@/lib/utils';
import { type Event } from '@shared/schema';

const eventFormSchema = z.object({
  title: z.string().min(1, "Il titolo è obbligatorio"),
  description: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  date: z.string().min(1, "La data è obbligatoria"),
  startTime: z.string().min(1, "L'ora di inizio è obbligatoria"),
  endTime: z.string().nullable().optional(),
  order: z.number().default(0),
  isMainEvent: z.boolean().default(false),
  excludeFromList: z.boolean().default(false),
  isSurprise: z.boolean().default(false),
  revealDate: z.string().nullable().optional().transform(val => val === '' ? null : val),
  mainIcon: z.string().nullable().optional().transform(val => val === '' ? null : val),
  mapLink: z.string().nullable().optional().transform(val => val === '' ? null : val),
  photoUrl: z.string().nullable().optional(),
}).refine((data) => {
  // If isSurprise is true, revealDate must be provided
  if (data.isSurprise && !data.revealDate) {
    return false;
  }
  return true;
}, {
  message: "La data di rivelazione è obbligatoria per gli eventi sorpresa",
  path: ["revealDate"],
});

type EventFormValues = z.infer<typeof eventFormSchema>;

export default function EventsPage() {
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ['/api/admin/events'],
  });

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '',
      description: '',
      location: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '12:00',
      endTime: '',
      order: 0,
      isMainEvent: false,
      excludeFromList: false,
      isSurprise: false,
      revealDate: null,
      mainIcon: null,
      mapLink: null,
      photoUrl: null,
    },
  });

  React.useEffect(() => {
    if (editingEvent) {
      const date = new Date(editingEvent.date);
      const formattedDate = date.toISOString().split('T')[0];
      
      form.reset({
        title: editingEvent.title,
        description: editingEvent.description || '',
        location: editingEvent.location || '',
        date: formattedDate,
        startTime: editingEvent.startTime,
        endTime: editingEvent.endTime || '',
        order: editingEvent.order || 0,
        isMainEvent: editingEvent.isMainEvent || false,
        excludeFromList: editingEvent.excludeFromList || false,
        isSurprise: editingEvent.isSurprise || false,
        revealDate: editingEvent.revealDate ? new Date(editingEvent.revealDate).toISOString().split('T')[0] : null,
        mainIcon: editingEvent.mainIcon || null,
        mapLink: editingEvent.mapLink || null,
        photoUrl: editingEvent.photoUrl || null,
      });
    } else {
      form.reset({
        title: '',
        description: '',
        location: '',
        date: new Date().toISOString().split('T')[0],
        startTime: '12:00',
        endTime: '',
        order: events?.length || 0,
        isMainEvent: false,
        excludeFromList: false,
        isSurprise: false,
        revealDate: null,
        mainIcon: null,
        mapLink: null,
        photoUrl: null,
      });
    }
  }, [editingEvent, form, events?.length]);

  const createEventMutation = useMutation({
    mutationFn: async (event: EventFormValues) => {
      const response = await apiRequest('/api/admin/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante la creazione dell\'evento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      toast({
        title: 'Evento creato',
        description: 'L\'evento è stato creato con successo.',
      });
      setEventDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante la creazione dell\'evento',
        variant: 'destructive',
      });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EventFormValues }) => {
      const response = await apiRequest(`/api/admin/events/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'aggiornamento dell\'evento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      toast({
        title: 'Evento aggiornato',
        description: 'L\'evento è stato aggiornato con successo.',
      });
      setEventDialogOpen(false);
      setEditingEvent(null);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante l\'aggiornamento dell\'evento',
        variant: 'destructive',
      });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`/api/admin/events/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante l\'eliminazione dell\'evento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      toast({
        title: 'Evento eliminato',
        description: 'L\'evento è stato eliminato con successo.',
      });
      setDeleteDialogOpen(false);
      setEventToDelete(null);
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante l\'eliminazione dell\'evento',
        variant: 'destructive',
      });
    },
  });

  const reorderEventMutation = useMutation({
    mutationFn: async ({ id, newOrder }: { id: number; newOrder: number }) => {
      const response = await apiRequest(`/api/admin/events/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ order: newOrder }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Errore durante il riordinamento dell\'evento');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
    },
    onError: (error) => {
      toast({
        title: 'Errore',
        description: error instanceof Error ? error.message : 'Errore durante il riordinamento dell\'evento',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: EventFormValues) => {
    if (editingEvent) {
      updateEventMutation.mutate({ id: editingEvent.id, data: values });
    } else {
      createEventMutation.mutate(values);
    }
  };

  const handleMoveUp = (event: Event, index: number) => {
    if (!events || index === 0) return;
    const prevEvent = events[index - 1];
    
    // Swap order values
    reorderEventMutation.mutate({ id: event.id, newOrder: prevEvent.order ?? 0 });
    reorderEventMutation.mutate({ id: prevEvent.id, newOrder: event.order ?? 0 });
  };

  const handleMoveDown = (event: Event, index: number) => {
    if (!events || index === events.length - 1) return;
    const nextEvent = events[index + 1];
    
    // Swap order values
    reorderEventMutation.mutate({ id: event.id, newOrder: nextEvent.order ?? 0 });
    reorderEventMutation.mutate({ id: nextEvent.id, newOrder: event.order ?? 0 });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold">Eventi</h1>
          <div className="mt-2 sm:mt-0">
            <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Aggiungi Evento
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[550px]">
                <DialogHeader>
                  <DialogTitle>{editingEvent ? 'Modifica evento' : 'Aggiungi nuovo evento'}</DialogTitle>
                  <DialogDescription>
                    {editingEvent 
                      ? 'Modifica i dettagli dell\'evento' 
                      : 'Inserisci i dettagli del nuovo evento'}
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)}>
                    <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Titolo*</FormLabel>
                          <FormControl>
                            <Input placeholder="Cerimonia, Ricevimento, ecc." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data*</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          control={form.control}
                          name="startTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Inizio*</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="endTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Fine</FormLabel>
                              <FormControl>
                                <Input 
                                  type="time" 
                                  {...field} 
                                  value={field.value || ''}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Luogo</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Nome della location" 
                              {...field} 
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descrizione</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Descrizione dell'evento" 
                              className="resize-none" 
                              {...field} 
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="order"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ordine</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              data-testid="input-event-order"
                            />
                          </FormControl>
                          <FormDescription>
                            Gli eventi vengono mostrati in ordine crescente
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="isMainEvent"
                      render={({ field }) => {
                        const currentMainEventsCount = events?.filter((e: any) => 
                          e.isMainEvent && (!editingEvent || e.id !== editingEvent.id)
                        ).length || 0;
                        const wouldExceedLimit = !field.value && currentMainEventsCount >= 3;
                        
                        return (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Evento Principale</FormLabel>
                              <FormDescription>
                                Marca questo evento come principale (max 3)
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={(checked) => {
                                  if (checked && wouldExceedLimit) {
                                    toast({
                                      title: 'Limite raggiunto',
                                      description: 'Puoi avere massimo 3 eventi principali. Rimuovine uno prima di aggiungerne un altro.',
                                      variant: 'destructive',
                                    });
                                    return;
                                  }
                                  field.onChange(checked);
                                }}
                                data-testid="switch-is-main-event"
                              />
                            </FormControl>
                          </FormItem>
                        );
                      }}
                    />
                    {(() => {
                      const currentMainEventsCount = events?.filter((e: any) => 
                        e.isMainEvent && (!editingEvent || e.id !== editingEvent.id)
                      ).length || 0;
                      const isMainEvent = form.watch('isMainEvent');
                      
                      if (isMainEvent && currentMainEventsCount >= 3) {
                        return (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Attenzione</AlertTitle>
                            <AlertDescription>
                              Hai già {currentMainEventsCount} eventi principali. Il limite massimo è 3.
                            </AlertDescription>
                          </Alert>
                        );
                      }
                      return null;
                    })()}

                    {/* Campi condizionali per eventi principali */}
                    {form.watch('isMainEvent') && (
                      <div className="space-y-4 rounded-lg border p-4 bg-muted/30">
                        <p className="text-sm font-medium">Opzioni Evento Principale</p>
                        <FormField
                          control={form.control}
                          name="excludeFromList"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between">
                              <div className="space-y-0.5">
                                <FormLabel>Escludi dalla lista eventi</FormLabel>
                                <FormDescription>
                                  Non mostrare questo evento nella sezione "Altri Eventi"
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value || false}
                                  onCheckedChange={field.onChange}
                                  data-testid="switch-exclude-from-list"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="mainIcon"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Icona</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-main-icon">
                                    <SelectValue placeholder="Seleziona icona" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="ceremony">Cerimonia</SelectItem>
                                  <SelectItem value="reception">Ricevimento</SelectItem>
                                  <SelectItem value="party">Festa</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="mapLink"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Link Mappa</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="https://maps.google.com/..." 
                                  {...field} 
                                  value={field.value || ''}
                                  data-testid="input-map-link"
                                />
                              </FormControl>
                              <FormDescription>
                                Link a Google Maps o altra mappa per visualizzare la location
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Campo evento sorpresa */}
                    <FormField
                      control={form.control}
                      name="isSurprise"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Evento Sorpresa</FormLabel>
                            <FormDescription>
                              Nascondi i dettagli fino a una data specifica
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value || false}
                              onCheckedChange={field.onChange}
                              data-testid="switch-is-surprise"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {/* Campo data rivelazione per evento sorpresa */}
                    {form.watch('isSurprise') && (
                      <FormField
                        control={form.control}
                        name="revealDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data Rivelazione*</FormLabel>
                            <FormControl>
                              <Input 
                                type="date" 
                                {...field} 
                                value={field.value || ''}
                                data-testid="input-reveal-date"
                              />
                            </FormControl>
                            <FormDescription>
                              L'evento sarà visibile a partire da questa data
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    </div>

                    <DialogFooter>
                      <Button 
                        type="submit" 
                        disabled={createEventMutation.isPending || updateEventMutation.isPending}
                      >
                        {(createEventMutation.isPending || updateEventMutation.isPending) && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {editingEvent ? 'Aggiorna' : 'Salva'}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista Eventi</CardTitle>
            <CardDescription>
              Gestisci gli eventi del matrimonio, come cerimonia e ricevimento
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : !events || events.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Calendar className="mx-auto h-12 w-12 opacity-20 mb-2" />
                <p>Nessun evento trovato</p>
                <p className="text-sm">Clicca su "Aggiungi Evento" per iniziare</p>
              </div>
            ) : (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-9"></TableHead>
                      <TableHead>Titolo</TableHead>
                      <TableHead>Data e Orario</TableHead>
                      <TableHead>Luogo</TableHead>
                      <TableHead className="text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event: any, index: number) => (
                      <TableRow key={event.id}>
                        <TableCell className="px-2">
                          <div className="flex flex-col gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              disabled={index === 0 || reorderEventMutation.isPending}
                              onClick={() => handleMoveUp(event, index)}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              disabled={index === events.length - 1 || reorderEventMutation.isPending}
                              onClick={() => handleMoveDown(event, index)}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <span>{event.title}</span>
                            {event.isMainEvent && (
                              <Badge variant="default" className="gap-1" data-testid={`badge-main-event-${event.id}`}>
                                <Star className="h-3 w-3" />
                                Principale
                              </Badge>
                            )}
                          </div>
                          {event.description && (
                            <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                              {event.description}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm">
                            <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                            {formatDate(new Date(event.date))}
                          </div>
                          <div className="flex items-center text-sm mt-1">
                            <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                            {formatTime(new Date(`2000-01-01T${event.startTime}`))}{' '}
                            {event.endTime && (
                              <>
                                - {formatTime(new Date(`2000-01-01T${event.endTime}`))}
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {event.location ? (
                            <div className="flex items-center text-sm">
                              <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                              {event.location}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingEvent(event);
                                setEventDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEventToDelete(event.id);
                                setDeleteDialogOpen(true);
                              }}
                              disabled={deleteEventMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
          {events && events.length > 0 && (
            <CardFooter>
              <div className="text-xs text-muted-foreground">
                Totale: {events.length} eventi
              </div>
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Dialog di conferma eliminazione */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
            <AlertDialogDescription>
              Questa azione non può essere annullata. Questo eliminerà permanentemente l'evento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (eventToDelete) {
                  deleteEventMutation.mutate(eventToDelete);
                }
              }}
              disabled={deleteEventMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteEventMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}