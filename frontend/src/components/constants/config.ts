const RENDER_URL = 'https://celendin-explore.onrender.com';

export const API_URL: string =
  (process.env.EXPO_PUBLIC_API_URL || RENDER_URL).trim() || RENDER_URL;

export const DEVICE_ID = 'explorador-shilico';
export const MAX_REVIEWS_PER_ITEM = 20;

export const CELENDIN_WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-6.8659&longitude=-78.1449&elevation=2625&models=ecmwf_ifs025&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m&hourly=precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=America%2FLima';

export const CELENDIN_WTTR_BACKUP_URL = 'https://wttr.in/Celendin,Peru?format=j1';
