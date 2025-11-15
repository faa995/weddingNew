import ScrollAnimator from "./ScrollAnimator";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import type { StorySection } from "@shared/schema";

export default function OurStory() {
  const { data: sections, isLoading } = useQuery<StorySection[]>({
    queryKey: ['/api/story'],
  });

  const meetSection = sections?.find(s => s.slug === 'meet');
  const proposalSection = sections?.find(s => s.slug === 'proposal');

  if (isLoading) {
    return (
      <section id="storia" className="py-20 bg-white">
        <div className="container mx-auto px-4 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </section>
    );
  }

  return (
    <section id="storia" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <ScrollAnimator>
          <div className="text-center mb-16">
            <h2 className="font-cormorant text-4xl md:text-5xl mb-4">
              La Nostra Storia
            </h2>
            <div className="w-20 h-0.5 bg-primary mx-auto"></div>
          </div>
        </ScrollAnimator>

        <div className="max-w-[1600px] mx-auto px-4">
          {meetSection && (
            <div className="grid md:grid-cols-[1.5fr_1fr] items-center mb-16 gap-0">
              <ScrollAnimator>
                <div>
                  <img
                    src={meetSection.imageUrl || "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"}
                    alt={meetSection.imageAlt || "Primo incontro"}
                    className="w-full h-[400px] md:h-[600px] object-cover shadow-lg rounded-lg md:rounded-br-none md:rounded-tr-none"
                  />
                </div>
              </ScrollAnimator>
              <ScrollAnimator>
                <div className="bg-[#f8f5f0] p-8 md:-ml-12 mt-6 md:mt-14 relative z-10 shadow-lg rounded-lg">
                  <h3 className="font-cormorant text-2xl md:text-3xl mb-4">
                    {meetSection.title}
                  </h3>
                  {meetSection.content.split('\n\n').map((paragraph, idx) => (
                    <p key={idx} className="text-gray-700 mb-4 last:mb-0">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </ScrollAnimator>
            </div>
          )}

          {proposalSection && (
            <div className="grid md:grid-cols-[1fr_1.5fr] items-center gap-0">
              <ScrollAnimator>
                <div className="bg-[#f8f5f0] p-8 md:-mr-12 mt-6 md:mt-14 relative z-10 shadow-lg rounded-lg md:order-1">
                  <h3 className="font-cormorant text-2xl md:text-3xl mb-4">{proposalSection.title}</h3>
                  {proposalSection.content.split('\n\n').map((paragraph, idx) => (
                    <p key={idx} className="text-gray-700 mb-4 last:mb-0">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </ScrollAnimator>
              <ScrollAnimator>
                <div className="md:order-2">
                  <img
                    src={proposalSection.imageUrl || "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"}
                    alt={proposalSection.imageAlt || "La proposta"}
                    className="w-full h-[400px] md:h-[600px] object-cover shadow-lg rounded-lg md:rounded-bl-none md:rounded-tl-none"
                  />
                </div>
              </ScrollAnimator>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
