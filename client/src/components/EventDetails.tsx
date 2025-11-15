import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Church, GlassWater, Music2, MapPin, Loader2, PartyPopper, ExternalLink, Sparkles } from "lucide-react";
import ScrollAnimator from "./ScrollAnimator";
import { useQuery } from "@tanstack/react-query";
import type { Event } from "@shared/schema";
import { useMemo } from "react";

// Helper: Check if event is revealed based on reveal date
const isEventRevealed = (event: Event): boolean => {
  if (!event.isSurprise || !event.revealDate) return true;
  
  // Create date string in local timezone to avoid timezone skew
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  
  const revealStr = event.revealDate; // Already in YYYY-MM-DD format from database
  
  return todayStr >= revealStr;
};

// Helper: Map icon string to lucide component
const getMainEventIcon = (iconString: string | null) => {
  switch (iconString) {
    case 'ceremony':
      return Church;
    case 'reception':
      return GlassWater;
    case 'party':
      return PartyPopper;
    default:
      return Church;
  }
};

// Helper: Format reveal date in Italian (timezone-safe)
const formatRevealDate = (dateString: string): string => {
  // Parse YYYY-MM-DD string manually to avoid timezone issues
  const [year, month, day] = dateString.split('-').map(Number);
  
  // Create date in local timezone
  const date = new Date(year, month - 1, day);
  
  return date.toLocaleDateString('it-IT', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });
};

export default function EventDetails() {
  const { data: allEvents, isLoading } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  // Categorize events
  const { mainEvents, timelineEvents } = useMemo(() => {
    if (!allEvents) return { mainEvents: [], timelineEvents: [] };

    const main: Event[] = [];
    const timeline: Event[] = [];

    allEvents.forEach(event => {
      const revealed = isEventRevealed(event);
      
      // Main events go to main section (even if surprise and not revealed)
      if (event.isMainEvent) {
        main.push(event);
      }
      // Timeline events: non-main events (revealed or surprise unrevealed, but not excluded)
      else if (!event.excludeFromList) {
        // Include both revealed events and unrevealed surprise events
        if (revealed || event.isSurprise) {
          timeline.push(event);
        }
      }
    });

    return { 
      mainEvents: main.slice(0, 3), 
      timelineEvents: timeline 
    };
  }, [allEvents]);

  return (
    <section id="eventi" className="py-20 bg-secondary">
      <div className="container mx-auto px-4">
        <ScrollAnimator>
          <div className="text-center mb-16">
            <h2 className="font-cormorant text-4xl md:text-5xl mb-4">
              Dettagli Evento
            </h2>
            <div className="w-20 h-0.5 bg-primary mx-auto mb-6"></div>
            <p className="max-w-3xl mx-auto text-gray-700">
              Siamo entusiasti di celebrare il nostro amore con amici e
              familiari. Ecco tutti i dettagli per il nostro grande giorno.
            </p>
          </div>
        </ScrollAnimator>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Main Events Section */}
            {mainEvents.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto mb-16">
                {mainEvents.map((event) => {
                  const IconComponent = getMainEventIcon(event.mainIcon);
                  const revealed = isEventRevealed(event);
                  const isSurprise = event.isSurprise && !revealed;
                  
                  return (
                    <ScrollAnimator key={event.id}>
                      {isSurprise ? (
                        <Card 
                          className="relative overflow-hidden bg-gradient-to-br from-white/80 via-primary/5 to-primary/10 backdrop-blur-sm border-2 border-primary/20 p-6 shadow-xl text-center"
                          data-testid={`card-main-event-${event.id}`}
                        >
                          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
                          <div className="relative z-10">
                            <Sparkles className="w-10 h-10 text-primary mx-auto mb-3 animate-pulse" />
                            <h3 className="font-cormorant text-xl mb-2 text-gray-800">
                              Evento Sorpresa
                            </h3>
                            <p className="text-gray-600 mb-1 italic text-sm">
                              Scopri l'evento a partire da
                            </p>
                            <p className="font-semibold text-base text-primary">
                              {event.revealDate && formatRevealDate(event.revealDate)}
                            </p>
                          </div>
                        </Card>
                      ) : (
                        <Card className="bg-white p-8 shadow-lg rounded-lg text-center" data-testid={`card-main-event-${event.id}`}>
                          <div className="w-16 h-16 rounded-full gold-gradient flex items-center justify-center mx-auto mb-4">
                            <IconComponent className="text-white text-xl" />
                          </div>
                          <h3 className="font-cormorant text-2xl mb-3">{event.title}</h3>
                          <p className="text-gray-700 mb-2">{event.startTime}</p>
                          {event.location && (
                            <p className="text-gray-700 mb-4">
                              {event.location.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < event.location!.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </p>
                          )}
                          {event.description && (
                            <p className="text-gray-600 italic mb-4">{event.description}</p>
                          )}
                          {event.mapLink && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              asChild
                              className="mt-2"
                              data-testid={`button-map-${event.id}`}
                            >
                              <a href={event.mapLink} target="_blank" rel="noopener noreferrer">
                                <MapPin className="mr-2 h-4 w-4" />
                                Visualizza Mappa
                                <ExternalLink className="ml-2 h-3 w-3" />
                              </a>
                            </Button>
                          )}
                        </Card>
                      )}
                    </ScrollAnimator>
                  );
                })}
              </div>
            )}

            {/* Timeline Events */}
            {timelineEvents.length > 0 && (
              <div className="max-w-3xl mx-auto mt-20">
                <ScrollAnimator>
                  <h3 className="font-cormorant text-2xl text-center mb-10">
                    Programma della Giornata
                  </h3>
                </ScrollAnimator>

                <div className="pl-10 md:ml-10 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#c9a57c] opacity-30"></div>

                  <div className="space-y-12">
                    {timelineEvents.map((event) => {
                      const revealed = isEventRevealed(event);
                      const isSurprise = event.isSurprise && !revealed;

                      return (
                        <ScrollAnimator key={event.id}>
                          <div className="timeline-item relative" data-testid={`timeline-event-${event.id}`}>
                            <div className="timeline-dot"></div>
                            {isSurprise ? (
                              <div className="md:ml-6 relative overflow-hidden bg-gradient-to-br from-white/80 via-primary/5 to-primary/10 backdrop-blur-sm border-2 border-primary/20 p-6 rounded-lg shadow-xl">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
                                <div className="relative z-10 text-center">
                                  <Sparkles className="w-10 h-10 text-primary mx-auto mb-3 animate-pulse" />
                                  <h4 className="font-cormorant text-xl mb-2 text-gray-800">
                                    Evento Sorpresa
                                  </h4>
                                  <p className="text-gray-600 mb-2 italic text-sm">
                                    Scopri l'evento a partire da
                                  </p>
                                  <p className="font-semibold text-base text-primary">
                                    {event.revealDate && formatRevealDate(event.revealDate)}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white p-6 rounded-lg shadow-sm md:ml-6">
                                {event.photoUrl && (
                                  <img 
                                    src={event.photoUrl} 
                                    alt={event.title}
                                    className="w-full h-48 object-cover rounded-lg mb-4"
                                    data-testid={`img-event-${event.id}`}
                                  />
                                )}
                                <h4 className="font-cormorant text-xl mb-1">
                                  {event.startTime} - {event.title}
                                </h4>
                                {event.location && (
                                  <p className="text-gray-600 text-sm mb-2">
                                    <MapPin className="inline h-3 w-3 mr-1" />
                                    {event.location}
                                  </p>
                                )}
                                {event.description && (
                                  <p className="text-gray-700">{event.description}</p>
                                )}
                              </div>
                            )}
                          </div>
                        </ScrollAnimator>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
