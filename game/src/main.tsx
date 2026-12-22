import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import {DecorGallery} from './components/GardenGifts';
import { CropGallery } from './components/crops/CropGallery.tsx';
import { preloadCoverImage } from './game/assets.ts';
import './index.css';

const isGallery =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('gallery') === '1';

const decorGallery=new URLSearchParams(window.location.search).get('gallery')==='decor';
if (!isGallery&&!decorGallery) {
  preloadCoverImage();
}

createRoot(document.getElementById('root')!).render(decorGallery?<DecorGallery/>:isGallery ? <CropGallery /> : <App />);
