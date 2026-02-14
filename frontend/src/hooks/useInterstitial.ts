import { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { interstitialSlides } from "../content/gamesCatalog";

const STORAGE_KEY = "ks_interstitial_history";
const HISTORY_LENGTH = 3;

export function useInterstitial() {
  const navigate = useNavigate();
  const [showInterstitial, setShowInterstitial] = useState(false);
  const [selectedSlide, setSelectedSlide] = useState<typeof interstitialSlides[0] | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  const getHistory = useCallback((): string[] => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }, []);

  const addToHistory = useCallback((slideIndex: number) => {
    try {
      const history = getHistory();
      const newHistory = [...history, slideIndex.toString()].slice(-HISTORY_LENGTH);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
    } catch {
      // Ignore storage errors
    }
  }, [getHistory]);

  const selectRandomSlide = useCallback((excludeGameKey?: string) => {
    const history = getHistory();
    
    // Filter slides: exclude target game promos and recently shown slides
    const availableSlides = interstitialSlides
      .map((slide, index) => ({ slide, index }))
      .filter(({ slide, index }) => {
        // Don't show promo for the game we're navigating to
        if (excludeGameKey && slide.gameKey === excludeGameKey) return false;
        // Don't show recently shown slides
        if (history.includes(index.toString())) return false;
        return true;
      });

    if (availableSlides.length === 0) {
      // If all slides filtered out, pick any non-excluded slide
      const fallbackSlides = interstitialSlides
        .map((slide, index) => ({ slide, index }))
        .filter(({ slide }) => !(excludeGameKey && slide.gameKey === excludeGameKey));
      
      if (fallbackSlides.length > 0) {
        const randomPick = fallbackSlides[Math.floor(Math.random() * fallbackSlides.length)];
        return randomPick;
      }
      // Ultimate fallback - pick any slide
      const randomIndex = Math.floor(Math.random() * interstitialSlides.length);
      return { slide: interstitialSlides[randomIndex], index: randomIndex };
    }

    const randomPick = availableSlides[Math.floor(Math.random() * availableSlides.length)];
    return randomPick;
  }, [getHistory]);

  const navigateWithTransition = useCallback((path: string, gameKey?: string) => {
    const { slide, index } = selectRandomSlide(gameKey);
    setSelectedSlide(slide);
    setPendingNavigation(path);
    setShowInterstitial(true);
    addToHistory(index);
  }, [selectRandomSlide, addToHistory]);

  const handleComplete = useCallback(() => {
    setShowInterstitial(false);
    if (pendingNavigation) {
      navigate(pendingNavigation);
    }
    setPendingNavigation(null);
    setSelectedSlide(null);
  }, [navigate, pendingNavigation]);

  const interstitialProps = useMemo(() => ({
    onComplete: handleComplete,
    slide: selectedSlide,
  }), [handleComplete, selectedSlide]);

  return {
    showInterstitial,
    navigateWithTransition,
    interstitialProps,
  };
}
