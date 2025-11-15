import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import CountdownTimer from "./CountdownTimer";
import { motion } from "framer-motion";

interface HeroProps {
  bridesName?: string;
  groomsName?: string;
  weddingDate?: Date;
  venue?: string;
  location?: string;
  heroText?: string;
  heroSubtitle?: string;
}

export default function Hero({
  bridesName = "Denise",
  groomsName = "Fabio",
  weddingDate = new Date("2025-12-21T12:00:00"),
  venue = "Tenuta Donna Fausta",
  location = "Roccaromana",
  heroText = "CI SPOSIAMO",
  heroSubtitle = ""
}: HeroProps) {
  const formattedDate = weddingDate.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <section
      id="home"
      className="min-h-screen flex items-center justify-center bg-cover bg-center relative"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80')",
      }}
    >
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>
      <motion.div 
        className="container mx-auto px-4 text-center relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <h1 className="font-great-vibes text-5xl md:text-7xl lg:text-8xl text-white mb-4">
          {groomsName} & {bridesName}
        </h1>
        <p className="font-cormorant text-xl md:text-2xl text-white uppercase tracking-widest mb-6">
          {heroText}
        </p>
        <div className="w-24 h-0.5 bg-white mx-auto mb-6"></div>
        <p className="font-montserrat text-xl text-white mb-10">
          {heroSubtitle}
        </p>

        <div className="flex flex-col md:flex-row justify-center items-center space-y-4 md:space-y-0 md:space-x-6 mb-10">
          <Button
            size="lg"
            className="w-[70%] md:w-auto bg-primary hover:bg-primary/80 text-white border-2 border-primary hover:border-white hover:bg-transparent"
            asChild
          >
            <a href="#rsvp">Conferma Presenza</a>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-[70%] md:w-auto border-2 border-white bg-white text-[#8B6F47] hover:bg-transparent hover:text-white hover:border-white transition-all duration-300"
            asChild
          >
            <a href="#eventi">Dettagli Evento</a>
          </Button>
        </div>

        <CountdownTimer targetDate={weddingDate.toISOString()} />
      </motion.div>

      <a
        href="#storia"
        className="absolute bottom-10 left-1/2 transform -translate-x-1/2 text-white animate-bounce"
      >
        <ChevronDown className="h-6 w-6" />
      </a>
    </section>
  );
}
