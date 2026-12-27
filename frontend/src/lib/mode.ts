export const isFirebaseMode = Boolean(
  import.meta.env.VITE_BACKEND_MODE === 'firebase' &&
    import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID
);
