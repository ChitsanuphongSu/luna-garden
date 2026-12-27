import { createRoot } from 'react-dom/client';
import { lazy, Suspense, Component, type ReactNode } from 'react';
import { SaveSession, downloadSave } from './game/storage';
import App from './App.tsx';
import { UpdateBanner } from './components/PwaControls';
import '@fontsource/mali/500.css';
import '@fontsource/mali/600.css';
import '@fontsource/mali/700.css';
import '@fontsource/prompt/400.css';
import '@fontsource/prompt/500.css';
import '@fontsource/prompt/600.css';
import '@fontsource/prompt/700.css';
import './index.css';

const ModelGallery = lazy(() => import('./components/ModelGallery').then(m => ({default:m.ModelGallery})));
const DecorGallery = lazy(() => import('./components/DecorGallery').then(m => ({default:m.DecorGallery})));
const CropGallery = lazy(() => import('./components/crops/CropGallery').then(m => ({default:m.CropGallery})));
const gallery = new URLSearchParams(location.search).get('gallery');

class RootBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    const raw = session.exportRaw();
    return <main role="alert" className="grid h-dvh place-content-center gap-4 bg-amber-50 px-6 text-center text-amber-950">
      <h1 className="font-bold">เกมเกิดข้อผิดพลาด</h1>
      <p>ส่งออกเซฟก่อนรีเซ็ตเพื่อกลับไปเริ่มใหม่ที่หน้าปก</p>
      <button className="min-h-11 rounded-xl bg-emerald-800 text-white disabled:opacity-50" disabled={!raw} onClick={() => raw && downloadSave(raw)}>ส่งออกเซฟ</button>
      <button className="min-h-11 rounded-xl border border-amber-800" onClick={() => {
        if (!window.confirm('กลับหน้าปกเพื่อเริ่มสวนใหม่? ข้อมูลชั่วคราวจะหายไป')) return;
        session.reset();
        this.setState({ failed: false });
      }}>รีเซ็ต</button>
    </main>;
  }
}

const session = new SaveSession();
createRoot(document.getElementById('root')!).render(
  <RootBoundary><Suspense fallback={<div className="scene-loading">กำลังเปิด…</div>}>
    {gallery === 'models' ? <ModelGallery/> :
      gallery === 'decor' ? <DecorGallery/> : gallery === '1' ? <CropGallery/> : <><App session={session}/><UpdateBanner session={session}/></>}
  </Suspense></RootBoundary>
);
