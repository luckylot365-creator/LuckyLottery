import React from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";

// Import casino images
import casmiroImage from "@assets/Casmiro - crypto casino dashboard web3_1751991441328_1751991563163.webp";
import metaWinImage from "@assets/MetaWin_1751991356667_1751991563163.webp";
import pokerImage1 from "@assets/Poker - crypto game template_1751991389429_1751991563163.webp";
import pokerImage2 from "@assets/Poker - crypto game template_1751991398163_1751991563163.webp";
import pokerImage3 from "@assets/Poker - crypto game template_1751991402769_1751991563163.webp";
import pokerDashboard1 from "@assets/Poker Gambling Dashboard - Online Casino Telegram_1751991469706_1751991563162.webp";
import pokerDashboard2 from "@assets/Poker Gambling Dashboard - Online Casino Telegram_1751991479894_1751991563163.webp";
import featuredImage from "@assets/image_1753439117098.png";

interface CasinoImageGalleryProps {
  title?: string;
  className?: string;
  showControls?: boolean;
}

const casinoImages = [
  {
    src: featuredImage,
    alt: "Royal Casino Featured",
    title: "Royal Casino Experience"
  },
  {
    src: metaWinImage,
    alt: "MetaWin Casino Interface",
    title: "Professional Gaming"
  },
  {
    src: casmiroImage,
    alt: "Casmiro Crypto Casino",
    title: "Crypto Gaming Dashboard"
  },
  {
    src: pokerImage1,
    alt: "Poker Game Template 1",
    title: "Premium Poker Experience"
  },
  {
    src: pokerImage2,
    alt: "Poker Game Template 2", 
    title: "Advanced Gaming Interface"
  },
  {
    src: pokerImage3,
    alt: "Poker Game Template 3",
    title: "Elite Gaming Platform"
  },
  {
    src: pokerDashboard1,
    alt: "Poker Dashboard Interface",
    title: "Professional Dashboard"
  },
  {
    src: pokerDashboard2,
    alt: "Casino Gaming Dashboard",
    title: "Ultimate Gaming Experience"
  }
];

export function CasinoImageGallery({ 
  title = "Casino Gallery", 
  className = "",
  showControls = true 
}: CasinoImageGalleryProps) {
  return (
    <div className={`w-full ${className}`}>
      {title && (
        <h3 className="text-2xl font-bold text-transparent bg-gradient-to-r from-yellow-400 via-yellow-500 to-amber-600 bg-clip-text mb-6 text-center">
          {title}
        </h3>
      )}
      
      <Carousel
        opts={{
          align: "start",
          loop: true,
        }}
        className="w-full max-w-6xl mx-auto"
      >
        <CarouselContent className="-ml-2 md:-ml-4">
          {casinoImages.map((image, index) => (
            <CarouselItem key={index} className="pl-2 md:pl-4 md:basis-1/2 lg:basis-1/3">
              <Card className="border-yellow-500/20 bg-black/40 backdrop-blur-sm overflow-hidden group hover:border-yellow-500/40 transition-all duration-300">
                <CardContent className="p-0">
                  <div className="relative aspect-video overflow-hidden">
                    <img
                      src={image.src}
                      alt={image.alt}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                      <h4 className="text-white font-semibold text-sm md:text-base truncate">
                        {image.title}
                      </h4>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        
        {showControls && (
          <>
            <CarouselPrevious className="hidden md:flex -left-12 border-yellow-500/30 bg-black/60 hover:bg-yellow-500/20 hover:border-yellow-500 text-yellow-500" />
            <CarouselNext className="hidden md:flex -right-12 border-yellow-500/30 bg-black/60 hover:bg-yellow-500/20 hover:border-yellow-500 text-yellow-500" />
          </>
        )}
      </Carousel>

      {/* Mobile swipe indicator */}
      <div className="flex justify-center mt-4 md:hidden">
        <p className="text-slate-400 text-xs">
          ← Swipe to browse gallery →
        </p>
      </div>
    </div>
  );
}

// Compact version for smaller spaces
export function CompactCasinoGallery({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full ${className}`}>
      <Carousel
        opts={{
          align: "center",
          loop: true,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-1">
          {casinoImages.slice(0, 4).map((image, index) => (
            <CarouselItem key={index} className="pl-1 basis-1/2 md:basis-1/3">
              <div className="relative aspect-video rounded-lg overflow-hidden">
                <img
                  src={image.src}
                  alt={image.alt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  );
}