import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import OurStory from "@/components/OurStory";
import EventDetails from "@/components/EventDetails";
import Gallery from "@/components/Gallery";
import TravelInfo from "@/components/TravelInfo";
import Registry from "@/components/Registry";
import RsvpForm from "@/components/RsvpForm";
import Footer from "@/components/Footer";
import BackgroundMusic from "@/components/BackgroundMusic";
import { colors } from "@/lib/utils";
import { useQuery } from '@tanstack/react-query';

export default function Home() {
  const { data: weddingDetailsData, isLoading: isLoadingWedding } = useQuery<any>({
    queryKey: ['/api/wedding-details'],
  });

  const { data: travelData, isLoading: isLoadingTravel } = useQuery<any>({
    queryKey: ['/api/travel'],
  });

  return (
    <div className="bg-[#faf7f2] text-[#333333]">
      <Navbar />
      
      <Hero 
        bridesName={weddingDetailsData?.brideName}
        groomsName={weddingDetailsData?.groomName}
        weddingDate={weddingDetailsData?.weddingDate ? new Date(weddingDetailsData.weddingDate) : undefined}
        venue={travelData?.info?.venueName}
        location={travelData?.info?.venueAddress}
        heroText={weddingDetailsData?.siteTitle}
        heroSubtitle={weddingDetailsData?.welcomeMessage}
      />
      
      <OurStory />
      
      <EventDetails />
      
      <Gallery />
      
      <TravelInfo />
      
      <Registry />
      
      <RsvpForm />
      
      <Footer 
        bridesName={weddingDetailsData?.brideName}
        groomsName={weddingDetailsData?.groomName}
        weddingDate={weddingDetailsData?.weddingDate ? new Date(weddingDetailsData.weddingDate) : undefined}
        footerMessage={weddingDetailsData?.footerMessage}
      />
      
      <BackgroundMusic youtubeUrl={weddingDetailsData?.backgroundMusicUrl} />
    </div>
  );
}
