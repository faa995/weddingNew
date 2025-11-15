import { Mail, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { ContactInfo } from "@shared/schema";

interface FooterProps {
  bridesName?: string;
  groomsName?: string;
  weddingDate?: Date;
  footerMessage?: string;
}

export default function Footer({
  bridesName = "Denise",
  groomsName = "Fabio",
  weddingDate = new Date("2025-12-21"),
  footerMessage = ""
}: FooterProps) {
  const { data: contactInfo } = useQuery<ContactInfo>({
    queryKey: ["/api/contact"],
  });

  const formattedDate = weddingDate.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <footer className="py-10 bg-white">
      <div className="container mx-auto px-4 text-center">
        <div className="mb-6">
          <h2 className="font-great-vibes text-[#c9a57c] text-3xl mb-2">
            {groomsName} & {bridesName}
          </h2>
          <p className="text-gray-700">{formattedDate}</p>
        </div>

        <div className="w-32 h-0.5 bg-[#c9a57c] opacity-30 mx-auto mb-6"></div>

        {contactInfo && (
          <div className="mb-6">
            <p className="text-gray-700 mb-2">Per qualsiasi domanda, contattaci:</p>
            <div className="flex flex-col items-center gap-2">
              {contactInfo.email && (
                <a
                  href={`mailto:${contactInfo.email}`}
                  className="text-primary hover:text-[#c9a57c] transition-colors inline-flex items-center"
                  data-testid="link-email"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  <span>{contactInfo.email}</span>
                </a>
              )}
              {contactInfo.phonePrimaryNumber && (
                <a
                  href={`tel:${contactInfo.phonePrimaryNumber}`}
                  className="text-primary hover:text-[#c9a57c] transition-colors inline-flex items-center"
                  data-testid="link-phone-primary"
                >
                  <Phone className="mr-2 h-4 w-4" />
                  <span>
                    {contactInfo.phonePrimaryLabel ? `${contactInfo.phonePrimaryLabel}: ` : ''}
                    {contactInfo.phonePrimaryNumber}
                  </span>
                </a>
              )}
              {contactInfo.phoneSecondaryNumber && (
                <a
                  href={`tel:${contactInfo.phoneSecondaryNumber}`}
                  className="text-primary hover:text-[#c9a57c] transition-colors inline-flex items-center"
                  data-testid="link-phone-secondary"
                >
                  <Phone className="mr-2 h-4 w-4" />
                  <span>
                    {contactInfo.phoneSecondaryLabel ? `${contactInfo.phoneSecondaryLabel}: ` : ''}
                    {contactInfo.phoneSecondaryNumber}
                  </span>
                </a>
              )}
            </div>
          </div>
        )}

        <p className="text-gray-500 text-sm">
          {footerMessage || `© ${new Date().getFullYear()} ${groomsName} & ${bridesName} - Il Nostro Matrimonio`}
        </p>
      </div>
    </footer>
  );
}
