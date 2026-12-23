import {ModelGallery} from './components/ModelGallery';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import {DecorGallery} from './components/GardenGifts';
import { CropGallery } from './components/crops/CropGallery.tsx';
import './index.css';

const isGallery =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('gallery') === '1';

const decorGallery=new URLSearchParams(window.location.search).get('gallery')==='decor';
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('gallery')==='models'?<ModelGallery/>:decorGallery?<DecorGallery/>:isGallery ? <CropGallery /> : <App />);
