import { Card } from "@/components/ui/card";
import { MapPin, Car, Bed, Star, Loader2, Church } from "lucide-react";
import ScrollAnimator from "./ScrollAnimator";
import { useQuery } from "@tanstack/react-query";
import type { TravelInfo as TravelInfoType, TravelAccommodation } from "@shared/schema";

interface TravelData {
  info: TravelInfoType;
  accommodations: TravelAccommodation[];
}

export default function TravelInfo() {
  const { data: travelData, isLoading } = useQuery<TravelData>({
    queryKey: ["/api/travel"],
  });

  return (
    <section id="viaggio" className="py-20 bg-secondary">
      <div className="container mx-auto px-4">
        <ScrollAnimator>
          <div className="text-center mb-16">
            <h2 className="font-cormorant text-4xl md:text-5xl mb-4">
              Informazioni di Viaggio
            </h2>
            <div className="w-20 h-0.5 bg-primary mx-auto mb-6"></div>
            <p className="max-w-3xl mx-auto text-gray-700">
              Tutto ciò che c'è da sapere per arrivare e soggiornare per il nostro
              matrimonio.
            </p>
          </div>
        </ScrollAnimator>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !travelData ? (
          <div className="text-center text-gray-500">
            Informazioni di viaggio non disponibili
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          <ScrollAnimator>
            <Card className="bg-white p-8 rounded-lg shadow-lg">
              <h3 className="font-cormorant text-2xl mb-6 flex items-center">
                <MapPin className="text-primary mr-3 h-5 w-5" />
                Sede dell'Evento
              </h3>

              <div className="mb-6">
                <h4 className="font-medium text-lg mb-2">{travelData.info.venueName}</h4>
                <p className="text-gray-700 mb-2">
                  {travelData.info.venueAddress}
                </p>

                <div className="bg-secondary p-4 rounded-md">
                  {travelData.info.latitude && travelData.info.longitude && (
                    <p className="text-gray-700 mb-2">
                      <span className="font-medium">Coordinate GPS:</span> {travelData.info.latitude}, {travelData.info.longitude}
                    </p>
                  )}
                  {travelData.info.mapsUrl && (
                    <a
                      href={travelData.info.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-[#c9a57c] transition-colors inline-flex items-center"
                      data-testid="link-google-maps"
                    >
                      <span>Apri su Google Maps</span>
                      <MapPin className="ml-2 h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>

              {travelData.info.directionsText && (
                <>
                  <h3 className="font-cormorant text-2xl mb-4 flex items-center">
                    <Car className="text-primary mr-3 h-5 w-5" />
                    Come Arrivare
                  </h3>

                  <div className="text-gray-700 whitespace-pre-line mb-6">
                    {travelData.info.directionsText}
                  </div>
                </>
              )}

              {travelData.info.enableChurch && travelData.info.churchName && (
                <>
                  <h3 className="font-cormorant text-2xl mb-4 flex items-center">
                    <Church className="text-primary mr-3 h-5 w-5" />
                    Chiesa della Cerimonia
                  </h3>

                  <div className="mb-6">
                    <h4 className="font-medium text-lg mb-2">{travelData.info.churchName}</h4>
                    {travelData.info.churchAddress && (
                      <p className="text-gray-700 mb-2">
                        {travelData.info.churchAddress}
                      </p>
                    )}
                    {travelData.info.churchMapsUrl && (
                      <div className="bg-secondary p-4 rounded-md">
                        <a
                          href={travelData.info.churchMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:text-[#c9a57c] transition-colors inline-flex items-center"
                          data-testid="link-church-maps"
                        >
                          <span>Apri su Google Maps</span>
                          <MapPin className="ml-2 h-4 w-4" />
                        </a>
                      </div>
                    )}
                  </div>
                </>
              )}
            </Card>
          </ScrollAnimator>

          <ScrollAnimator>
            <Card className="bg-white p-8 rounded-lg shadow-lg">
              <h3 className="font-cormorant text-2xl mb-6 flex items-center">
                <Bed className="text-primary mr-3 h-5 w-5" />
                Alloggi Consigliati
              </h3>

              <div className="space-y-6">
                {travelData.accommodations && travelData.accommodations.length > 0 ? (
                  travelData.accommodations.map((accommodation, index) => (
                    <div key={accommodation.id} className={index < travelData.accommodations.length - 1 ? "pb-4 border-b border-gray-200" : ""}>
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-lg">{accommodation.name}</h4>
                        {accommodation.rating && (
                          <div className="flex items-center text-yellow-500">
                            {Array.from({ length: accommodation.rating }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                        )}
                      </div>
                      {accommodation.description && (
                        <p className="text-gray-600 text-sm mb-2">{accommodation.description}</p>
                      )}
                      {accommodation.distanceFromVenue && (
                        <p className="text-gray-700 text-sm mb-2">
                          <span className="font-medium">Distanza:</span> {accommodation.distanceFromVenue}
                        </p>
                      )}
                      {accommodation.rateText && (
                        <p className="text-gray-700 mb-2">{accommodation.rateText}</p>
                      )}
                      {accommodation.bookingUrl && (
                        <a
                          href={accommodation.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:text-[#c9a57c] transition-colors"
                          data-testid={`link-accommodation-${accommodation.id}`}
                        >
                          Prenota ora
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-700">
                    Per qualsiasi assistenza con la prenotazione degli alloggi, non
                    esitate a contattarci.
                  </p>
                )}
              </div>
            </Card>
          </ScrollAnimator>
        </div>
        )}
      </div>
    </section>
  );
}
