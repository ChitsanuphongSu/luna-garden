import { Component, lazy, Suspense, useEffect, useCallback, useState, type ReactNode } from 'react';
import { ActionDock } from './components/ActionDock';
import { AlmanacModal } from './components/AlmanacModal';
import { DaySummaryModal } from './components/DaySummaryModal';
import { HybridModal } from './components/HybridModal';
import { MochiTutorialBubble } from './components/MochiTutorialBubble';
import { OrdersModal } from './components/OrdersModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { SleepConfirmModal } from './components/SleepConfirmModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { GardenScene } from './components/scene/GardenScene';
import { ToolId } from './game/types';
import { useGameActions } from './game/useGameActions';

import type {Avatar} from './game/avatar';
import {starter} from './game/avatar';
import {Wardrobe} from './components/Wardrobe';
const Garden3D = lazy(() => import('./world/Garden3D'));

class SceneBoundary extends Component<{children: ReactNode; exit: () => void}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.exit(); }
  render() { return this.state.failed ? null : this.props.children; }
}

import { downloadSave, serialize } from './game/storage';
export default function App() {
  const {
    state,
    savedSnapshot, library, replaceGarden, saveError, retry,
    shopInitialTab,
    hoveredPlotIndex,
    setHoveredPlotIndex,
    feedbacks,
    actionEffects,
    mochiWateringBurst,
    sleepConfirmInfo,
    actions,
  } = useGameActions();

  const [world, setWorld] = useState(() => new URLSearchParams(location.search).get('world') === '3d');
  const exit = useCallback(() => {
    const url = new URL(location.href);
    url.searchParams.delete('world');
    history.replaceState(null,'',url);
    setWorld(false);
    setHoveredPlotIndex(null);
  },[setHoveredPlotIndex]);

  useEffect(() => {
    if (!world) return;
    try {
      const test = document.createElement('canvas').getContext('webgl2');
      if (test) test.getExtension('WEBGL_lose_context')?.loseContext();
      else exit();
    } catch { exit(); }
  }, [world, exit]);

  const [menu,onMenu]=useState(false);
  const [editor,setEditor]=useState<'new'|'edit'|null>(null);
  const legacy=!editor && state.screen==='PLAYING' && !state.avatar;
  if(editor || legacy) return <Wardrobe mode={editor??'legacy'}
    initial={editor==='new'?starter:state.avatar??starter}
    back={()=>setEditor(null)}
    confirm={(avatar:Avatar)=>{
      const error=editor==='new'?actions.handleStartNew(avatar):replaceGarden({...state,avatar,activeModal:'NONE'},false);
      if(error) window.alert('ยังไม่ได้เปลี่ยนสวน • '+error);
      else setEditor(null);
    }}/>;

  if (state.screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        library={library}
        restore={replaceGarden}
        hasSave={Boolean(savedSnapshot)}
        savedState={savedSnapshot}
        soundEnabled={state.soundEnabled}
        onToggleSound={actions.handleToggleSound}
        onStartContinue={savedSnapshot?actions.handleStartContinue:()=>setEditor('new')}
        onStartNew={()=>setEditor('new')}
      />
    );
  }

  const tutorialHighlightTool: ToolId | null =
    state.screen === 'PLAYING' && state.activeModal === 'NONE' && !sleepConfirmInfo
      ? state.tutorialStep === 0
        ? 'HARVEST'
        : state.tutorialStep === 1
        ? 'HOE'
        : state.tutorialStep === 2
        ? 'SEED'
        : state.tutorialStep === 3
        ? 'WATER'
        : null
      : null;

  const tutorialHighlightSleep =
    state.screen === 'PLAYING' &&
    state.activeModal === 'NONE' &&
    !sleepConfirmInfo &&
    state.tutorialStep === 4;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#ede6d6]">
      {/* Full-Viewport Multi-Layer Living Storybook GardenScene */}
      <div className="absolute inset-0">
        {world ? <SceneBoundary exit={exit}>
          <Suspense fallback={<div className="grid h-full place-items-center">กำลังเปิดสวน 3D…</div>}>
            <Garden3D actionEffects={actionEffects} state={state} feedbacks={feedbacks} onClickPlot={actions.handleClickPlot}
              onHoverPlot={setHoveredPlotIndex} exit={exit}
              onShop={()=>actions.handleOpenModal('SHOP')} onPet={actions.handlePetClick}
              paused={menu || state.activeModal !== 'NONE' || !!sleepConfirmInfo || state.screen !== 'PLAYING'}/>
          </Suspense>
        </SceneBoundary> : <GardenScene
          state={state}
          hoveredPlotIndex={hoveredPlotIndex}
          feedbacks={feedbacks}
          actionEffects={actionEffects}
          mochiWateringBurst={mochiWateringBurst}
          onClickPlot={actions.handleClickPlot}
          onClickExpandSign={actions.handleClickExpandSign}
          onHoverPlot={setHoveredPlotIndex}
          onPetClick={actions.handlePetClick}
          onAssignDecorToSlot={actions.handleAssignDecorToSlot}
          onOpenDecorShop={actions.handleOpenDecorShop}
          onOpenModal={actions.handleOpenModal}
          onRequestSleep={actions.requestSleep}
        />}
      </div>

      {saveError && (
        <div role="alert" className="fixed z-[9999] top-1 left-1/2 -translate-x-1/2 rounded-xl bg-[#752e20] px-3 py-2 text-white text-sm shadow-lg w-max max-w-[96vw]">
          ยังไม่ได้บันทึก • {saveError}
          <button className="underline px-2 min-h-11" onClick={retry}>ลองอีกครั้ง</button>
          <button className="underline px-2 min-h-11" onClick={() => downloadSave(serialize(state))}>ส่งออก</button>
        </div>
      )}
      {/* Translucent Floating Top HUD */}
      <TopHud
        state={state}
        highlightSleep={tutorialHighlightSleep}
        onRequestSleep={actions.requestSleep}
        onToggleSound={actions.handleToggleSound}
        onOpenSettings={() => actions.handleOpenModal('SETTINGS')}
        onBackToTitle={actions.handleBackToTitle}
      />

      {/* C-7: Floating Day-1 Mochi Tutorial Bubble */}
      {!world && state.screen === 'PLAYING' &&
        state.activeModal === 'NONE' &&
        !sleepConfirmInfo &&
        state.tutorialStep !== null && (
          <MochiTutorialBubble
            step={state.tutorialStep}
            onSkip={actions.handleSkipTutorial}
          />
        )}

      {/* Floating Bottom Action Dock */}
      <ActionDock onMenu={onMenu}
        state={state}
        hoveredPlotIndex={hoveredPlotIndex}
        highlightTool={tutorialHighlightTool}
        onSelectTool={actions.handleSelectTool}
        onSelectSeed={actions.handleSelectSeed}
        onOpenModal={actions.handleOpenModal}
      />

      {/* Active Feature Modals */}
      {state.activeModal === 'SHOP' && (
        <ShopModal
          state={state}
          initialTab={shopInitialTab}
          onClose={actions.handleCloseModal}
          onBuySeed={actions.handleBuySeed}
          onBuyFertilizer={actions.handleBuyFertilizer}
          onSellCrop={actions.handleSellCrop}
          onSellAllCrops={actions.handleSellAllCrops}
          onUpgradeTool={actions.handleUpgradeTool}
          onUnlockZone={actions.handleUnlockZone}
          onBuyOrToggleDecor={actions.handleBuyOrToggleDecor}
          onAdoptPet={actions.handleAdoptPet}
        />
      )}

      {state.activeModal === 'ORDERS' && (
        <OrdersModal
          state={state}
          onClose={actions.handleCloseModal}
          onDeliverOrder={actions.handleDeliverOrder}
          onRefreshOrder={actions.handleRefreshOrder}
        />
      )}

      {state.activeModal === 'HYBRID' && (
        <HybridModal
          state={state}
          onClose={actions.handleCloseModal}
          onBreed={actions.handleBreed}
          onDismissBanner={actions.handleDismissHybridBanner}
        />
      )}

      {state.activeModal === 'ALMANAC' && (
        <AlmanacModal
          state={state}
          onClose={actions.handleCloseModal}
          onClaimMilestone={actions.handleClaimMilestone}
        />
      )}

      {state.activeModal === 'SETTINGS' && (
        <SettingsModal
          soundEnabled={state.soundEnabled}
          onToggleSound={actions.handleToggleSound}
          onReplayTutorial={actions.handleReplayTutorial}
          onExport={() => downloadSave(serialize(state))}
          onWardrobe={()=>setEditor('edit')}
          onResetGame={()=>setEditor('new')}
          onClose={actions.handleCloseModal}
        />
      )}

      {/* C-5: Sleep Confirmation Dialog */}
      {sleepConfirmInfo && (
        <SleepConfirmModal
          info={sleepConfirmInfo}
          energy={state.energy}
          maxEnergy={state.maxEnergy}
          onCancel={actions.handleDismissSleepConfirm}
          onConfirmSleep={actions.executeSleep}
        />
      )}

      {state.screen === 'DAY_SUMMARY' && state.lastDaySummary && (
        <DaySummaryModal
          summary={state.lastDaySummary}
          onWakeUp={actions.handleWakeUp}
        />
      )}
    </div>
  );
}
