import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";

// Weather code mappings for Open-Meteo API
const weatherMap = {
  0: { label: "Clear", icon: "☀️" },
  1: { label: "Mainly clear", icon: "🌤️" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Foggy", icon: "🌫️" },
  48: { label: "Foggy", icon: "🌫️" },
  51: { label: "Drizzle", icon: "🌦️" },
  53: { label: "Drizzle", icon: "🌦️" },
  55: { label: "Drizzle", icon: "🌦️" },
  61: { label: "Rain", icon: "🌧️" },
  63: { label: "Rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "🌧️" },
  66: { label: "Freezing rain", icon: "🌧️" },
  67: { label: "Freezing rain", icon: "🌧️" },
  71: { label: "Snow", icon: "🌨️" },
  73: { label: "Snow", icon: "🌨️" },
  75: { label: "Heavy snow", icon: "❄️" },
  77: { label: "Snow grains", icon: "❄️" },
  80: { label: "Showers", icon: "🌦️" },
  81: { label: "Showers", icon: "🌦️" },
  82: { label: "Heavy showers", icon: "🌧️" },
  85: { label: "Snow showers", icon: "❄️" },
  86: { label: "Snow showers", icon: "❄️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm", icon: "⛈️" },
  99: { label: "Thunderstorm", icon: "⛈️" },
};

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

async function getWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather fetch failed");
  return res.json();
}

export default function WeatherTimeCard() {
  const [tempC, setTempC] = useState(null);
  const [code, setCode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const now = useClock();

  useEffect(() => {
    let cancelled = false;

    function load(lat, lon) {
      getWeather(lat, lon)
        .then((data) => {
          if (cancelled) return;
          setTempC(data?.current_weather?.temperature ?? null);
          setCode(data?.current_weather?.weathercode ?? null);
          setLoading(false);
        })
        .catch((e) => {
          if (cancelled) return;
          setError(e.message);
          setLoading(false);
        });
    }

    // Try geolocation; fall back to Kathmandu, Nepal
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => load(pos.coords.latitude, pos.coords.longitude),
        () => load(27.7172, 85.324)
      );
    } else {
      load(27.7172, 85.324);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const weather = useMemo(
    () => (code != null ? weatherMap[code] : null),
    [code]
  );

  return (
    <Card className="w-full max-w-sm bg-gradient-to-br from-blue-500 to-purple-600 text-white border-0">
      <CardHeader className="flex flex-row items-center justify-between  ">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Weather & Time
        </CardTitle>
        <ArrowUpRight className="h-4 w-4 text-white/70" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Weather Section */}
        <div className="flex items-center gap-4">
          <div className="text-4xl">{weather?.icon ?? "⌛"}</div>
          <div className="flex flex-col">
            <div className="text-2xl font-bold">
              {loading ? "--" : tempC != null ? `${Math.round(tempC)}°C` : "--"}
            </div>
            <div className="text-sm text-white/80">
              {loading
                ? "Loading weather…"
                : (weather?.label ?? (error ? "Unavailable" : ""))}
            </div>
          </div>
        </div>

        {/* Time Section */}
        <div className="flex items-center justify-between pt-2 border-t border-white/20">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-white/70" />
            <div className="text-lg font-semibold">
              {now.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
          <div className="text-sm text-white/80">
            {now.toLocaleDateString([], {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
