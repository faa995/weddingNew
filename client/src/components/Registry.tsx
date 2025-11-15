import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Gift, PlaneTakeoff, Loader2 } from "lucide-react";
import ScrollAnimator from "./ScrollAnimator";
import { useQuery } from "@tanstack/react-query";
import type { GiftRegistrySettings, BankDetails } from "@shared/schema";

export default function Registry() {
  const { data: settings, isLoading: settingsLoading } = useQuery<GiftRegistrySettings>({
    queryKey: ["/api/gift-registry"],
  });

  const { data: bankDetails, isLoading: bankLoading } = useQuery<BankDetails>({
    queryKey: ["/api/bank-details"],
  });

  const isLoading = settingsLoading || bankLoading;

  return (
    <section id="regali" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <ScrollAnimator>
          <div className="text-center mb-16">
            <h2 className="font-cormorant text-4xl md:text-5xl mb-4">
              Lista Nozze
            </h2>
            <div className="w-20 h-0.5 bg-primary mx-auto mb-6"></div>
            <p className="max-w-3xl mx-auto text-gray-700">
              La vostra presenza è il regalo più prezioso, ma se desiderate farci un
              dono, ecco alcune idee.
            </p>
          </div>
        </ScrollAnimator>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !settings ? (
          <div className="text-center text-gray-500">
            Informazioni registro regali non disponibili
          </div>
        ) : (
          <ScrollAnimator>
            <Card className="max-w-3xl mx-auto bg-[#f8f5f0] p-8 rounded-lg shadow-md">
              {(settings.enableGiftList || settings.enableHoneymoon) && (
                <div className={`grid grid-cols-1 ${settings.enableGiftList && settings.enableHoneymoon ? 'md:grid-cols-2' : ''} gap-8 mb-10`}>
                  {settings.enableGiftList && (
                    <Card className="bg-white p-6 rounded-lg shadow-sm text-center">
                      <div className="w-16 h-16 rounded-full gold-gradient flex items-center justify-center mx-auto mb-4">
                        <Gift className="text-white" />
                      </div>
                      <h3 className="font-cormorant text-xl mb-3">Lista Nozze</h3>
                      <p className="text-gray-700 mb-4">
                        {settings.giftListDescription || "Visita la nostra lista nozze online per scegliere tra vari oggetti per la nostra nuova casa."}
                      </p>
                      {settings.giftListUrl && (
                        <Button
                          variant="outline"
                          className="border-2 border-primary text-primary hover:bg-primary hover:text-white"
                          asChild
                        >
                          <a 
                            href={settings.giftListUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="button-gift-list"
                          >
                            Visualizza Lista
                          </a>
                        </Button>
                      )}
                    </Card>
                  )}

                  {settings.enableHoneymoon && (
                    <Card className="bg-white p-6 rounded-lg shadow-sm text-center">
                      <div className="w-16 h-16 rounded-full gold-gradient flex items-center justify-center mx-auto mb-4">
                        <PlaneTakeoff className="text-white" />
                      </div>
                      <h3 className="font-cormorant text-xl mb-3">Luna di Miele</h3>
                      <p className="text-gray-700 mb-4">
                        {settings.honeymoonDescription || "Contribuisci al nostro viaggio di nozze, regalandoci un'esperienza indimenticabile."}
                      </p>
                      {settings.honeymoonUrl && (
                        <Button
                          variant="outline"
                          className="border-2 border-primary text-primary hover:bg-primary hover:text-white"
                          asChild
                        >
                          <a 
                            href={settings.honeymoonUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="button-honeymoon"
                          >
                            Contribuisci
                          </a>
                        </Button>
                      )}
                    </Card>
                  )}
                </div>
              )}

              {bankDetails && bankDetails.enabled && (
                <div className="text-center">
                  <h3 className="font-cormorant text-xl mb-4">Informazioni Bancarie</h3>
                  <div className="bg-white p-4 rounded-lg inline-block mx-auto">
                    {bankDetails.bankName && (
                      <p className="text-gray-700 mb-1">
                        <span className="font-medium">Banca:</span> {bankDetails.bankName}
                      </p>
                    )}
                    {bankDetails.accountName && (
                      <p className="text-gray-700 mb-1">
                        <span className="font-medium">Intestatari:</span> {bankDetails.accountName}
                      </p>
                    )}
                    {bankDetails.iban && (
                      <p className="text-gray-700 mb-1">
                        <span className="font-medium">IBAN:</span> {bankDetails.iban}
                      </p>
                    )}
                    {bankDetails.bic && (
                      <p className="text-gray-700 mb-1">
                        <span className="font-medium">BIC:</span> {bankDetails.bic}
                      </p>
                    )}
                    {bankDetails.notes && (
                      <p className="text-gray-700 mt-2">
                        {bankDetails.notes}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </ScrollAnimator>
        )}
      </div>
    </section>
  );
}
