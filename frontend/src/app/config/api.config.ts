const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = isLocalHost
  ? 'https://joshua-generation-academy.onrender.com](https://joshua-generation-academy.onrender.com'
  : 'https://your-backend-domain.com/api';