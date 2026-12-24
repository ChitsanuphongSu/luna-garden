import {ModelGallery} from './components/ModelGallery';
import { createRoot } from 'react-dom/client';
import { Component, type ReactNode } from 'react';
import { SaveSession, downloadSave } from './game/storage';
import App from './App.tsx';
import {DecorGallery} from './components/GardenGifts';
import { CropGallery } from './components/crops/CropGallery.tsx';
import './index.css';

const isGallery =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('gallery') === '1';

const decorGallery=new URLSearchParams(window.location.search).get('gallery')==='decor';
class RootBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    const raw = session.exportRaw();
    return <main role="alert" className="grid h-dvh place-content-center gap-4 bg-amber-50 px-6 text-center text-amber-950">
      <h1 className="font-bold">เกมเกิดข้อผิดพลาด</h1>
      <p>ส่งออกเซฟก่อนรีเซ็ตเพื่อกลับไปเริ่มใหม่ที่หน้าปก</p>
      <button disabled={!raw} onClick={() => raw && downloadSave(raw)}>ส่งออกเซฟ</button>
      <button onClick={() => {
        if (!window.confirm('กลับหน้าปกเพื่อเริ่มสวนใหม่? ข้อมูลชั่วคราวจะหายไป')) return;
        session.reset();
        this.setState({ failed: false });
      }}>รีเซ็ต</button>
    </main>;
  }
}

const session = new SaveSession();
createRoot(document.getElementById('root')!).render(
  <RootBoundary>
    {new URLSearchParams(location.search).get('gallery') === 'models' ? <ModelGallery/> :
      decorGallery ? <DecorGallery/> : isGallery ? <CropGallery/> : <App session={session}/>}
  </RootBoundary>
);
