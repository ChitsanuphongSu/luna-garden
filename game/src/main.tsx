import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { CropGallery } from './components/crops/CropGallery.tsx';
import { preloadCoverImage } from './game/assets.ts';
import './index.css';

const isGallery =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('gallery') === '1';

if (!isGallery) {
  preloadCoverImage();
}

createRoot(document.getElementById('root')!).render(isGallery ? <CropGallery /> : <App />);
