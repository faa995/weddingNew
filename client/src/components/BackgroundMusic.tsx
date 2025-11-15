import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from './ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';

interface BackgroundMusicProps {
  youtubeUrl?: string;
}

export default function BackgroundMusic({ youtubeUrl }: BackgroundMusicProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [cachedVideoId, setCachedVideoId] = useState<string | null>(null);
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);

  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/,
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
    return null;
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!youtubeUrl) {
      setCachedVideoId(null);
      setIsReady(false);
      return;
    }

    const videoId = extractVideoId(youtubeUrl);
    setCachedVideoId(videoId);
  }, [youtubeUrl]);

  useEffect(() => {
    setIsReady(false);
    setIsMuted(false);
    
    if (!cachedVideoId) {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      return;
    }

    const loadYouTubeAPI = () => {
      if (window.YT && window.YT.Player) {
        initPlayer();
        return;
      }

      if (!document.getElementById('youtube-iframe-api')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      }

      window.onYouTubeIframeAPIReady = () => {
        initPlayer();
      };
    };

    const initPlayer = () => {
      if (!isMountedRef.current || !cachedVideoId) return;
      
      const container = document.getElementById(`youtube-player-${cachedVideoId}`);
      if (!container) return;
      
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }

      playerRef.current = new window.YT.Player(`youtube-player-${cachedVideoId}`, {
        height: '0',
        width: '0',
        videoId: cachedVideoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          showinfo: 0,
        },
        events: {
          onReady: () => {
            if (playerRef.current) {
              playerRef.current.unMute();
              playerRef.current.playVideo();
              setTimeout(() => {
                if (playerRef.current) {
                  const playerState = playerRef.current.getPlayerState();
                  const actuallyMuted = playerRef.current.isMuted();
                  if (playerState !== window.YT.PlayerState.PLAYING || actuallyMuted) {
                    setIsMuted(true);
                  } else {
                    setIsMuted(false);
                  }
                }
              }, 200);
              setIsReady(true);
            }
          },
          onStateChange: (event: any) => {
            if (event.data === window.YT.PlayerState.ENDED) {
              playerRef.current?.playVideo();
            }
          },
        },
      });
    };

    loadYouTubeAPI();

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [cachedVideoId]);

  const toggleMute = () => {
    if (!playerRef.current || !isReady) return;

    playerRef.current.playVideo();
    
    if (isMuted) {
      playerRef.current.unMute();
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
  };

  if (!youtubeUrl) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50" ref={containerRef}>
      {cachedVideoId && <div id={`youtube-player-${cachedVideoId}`} className="hidden" />}
      
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={toggleMute}
              disabled={!isReady}
              size="lg"
              className="rounded-full shadow-lg bg-[#d4b78f] hover:bg-[#c4a77f] text-white w-14 h-14 p-0"
              aria-label={isMuted ? "Attiva audio" : "Disattiva audio"}
              data-testid={isMuted ? "button-unmute-music" : "button-mute-music"}
            >
              {isMuted ? (
                <VolumeX className="h-6 w-6" />
              ) : (
                <Volume2 className="h-6 w-6" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>{isMuted ? "Clicca per attivare la musica" : "Clicca per disattivare la musica"}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}
