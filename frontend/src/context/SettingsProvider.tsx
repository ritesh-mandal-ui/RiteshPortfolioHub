"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "@/lib/api";

type Theme = "dark" | "light";
type Currency = "INR" | "USD";

type SettingsContextType = {
  theme: Theme;
  currency: Currency;
  rate: number;
  rateDate: string | null;
  isRateFallback: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  formatPrice: (inrAmount: number, starting?: boolean) => string;
};

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [currency, setCurrencyState] = useState<Currency>("INR");
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  const [rate, setRate] = useState(1 / 90);
  const [rateDate, setRateDate] = useState<string | null>(null);
  const [isRateFallback, setIsRateFallback] = useState(true);

  // Restore saved preferences after the initial render.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedTheme = localStorage.getItem("portfolio-theme");
        const savedCurrency = localStorage.getItem("portfolio-currency");

        if (savedTheme === "dark" || savedTheme === "light") {
          setThemeState(savedTheme);
        }

        if (savedCurrency === "INR" || savedCurrency === "USD") {
          setCurrencyState(savedCurrency);
        }
      } catch {
        // Continue with default preferences.
      }

      setPreferencesLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Apply and persist the selected theme after preferences are restored.
  useEffect(() => {
    if (!preferencesLoaded) return;

    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {
      // Theme remains active for the current session.
    }
  }, [theme, preferencesLoaded]);

  // Persist the selected currency after preferences are restored.
  useEffect(() => {
    if (!preferencesLoaded) return;

    try {
      localStorage.setItem("portfolio-currency", currency);
    } catch {
      // Currency remains active for the current session.
    }
  }, [currency, preferencesLoaded]);

  // Fetch the latest available daily reference exchange rate.
  useEffect(() => {
    let active = true;

    async function loadRate() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/currency/rate`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Exchange rate request failed.");
        }

        const data = await response.json();

        if (active && typeof data.rate === "number" && data.rate > 0) {
          setRate(data.rate);
          setRateDate(data.date || null);
          setIsRateFallback(Boolean(data.is_fallback || data.stale));
        }
      } catch {
        if (active) {
          setIsRateFallback(true);
        }
      }
    }

    loadRate();

    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => current === "dark" ? "light" : "dark");
  }, []);

  const setCurrency = useCallback((nextCurrency: Currency) => {
    setCurrencyState(nextCurrency);
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((current) => current === "INR" ? "USD" : "INR");
  }, []);

  const formatPrice = useCallback(
    (inrAmount: number, starting = false) => {
      const amount = currency === "USD" ? inrAmount * rate : inrAmount;

      const formatted = new Intl.NumberFormat(
        currency === "INR" ? "en-IN" : "en-US",
        {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }
      ).format(amount);

      return `${formatted}${starting ? "+" : ""}`;
    },
    [currency, rate]
  );

  const value = useMemo(
    () => ({
      theme,
      currency,
      rate,
      rateDate,
      isRateFallback,
      setTheme,
      toggleTheme,
      setCurrency,
      toggleCurrency,
      formatPrice,
    }),
    [
      theme,
      currency,
      rate,
      rateDate,
      isRateFallback,
      setTheme,
      toggleTheme,
      setCurrency,
      toggleCurrency,
      formatPrice,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider.");
  }

  return context;
}
