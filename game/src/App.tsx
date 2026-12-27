import {Conflict} from './components/Account';
import {useCloud} from './game/useCloud';
import {useReducedMotion} from './game/preferences';
import {Discovery} from './components/Discovery';
import {CROP_MAP} from './game/data';
import {skyFor,type Preview} from './game/sky';
import {SkyControls} from './components/SkyControls';
import {gathering} from './game/village';
import {lookup} from './game/stories';
import {GardenLights} from './components/GardenClub';
import {nextGardenGoal} from './game/goals';
import {tip,current} from './game/lessons';
import {VillageUI,type Panel} from './components/VillageUI';
import {findResident,type Destination,type Location} from './game/village';
import type {Stop} from './world/Town';
const Town=lazy(()=>import('./world/Town'));
import { lazy, Suspense, useEffect, useLayoutEffect, useCallback, useState } from 'react';
import { ActionDock } from './components/ActionDock';
import { MochiTutorialBubble } from './components/MochiTutorialBubble';
import { SleepConfirmModal } from './components/SleepConfirmModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';

import type {Door} from './game/village';
import { useGameActions } from './game/useGameActions';

import type {Avatar} from './game/avatar';
import {starter} from './game/avatar';
import {Wardrobe} from './components/Wardrobe';
const WorldCanvas = lazy(() => import('./world/WorldCanvas'));
const Rewards = lazy(() => import('./components/GardenGifts').then(m => ({default:m.Rewards})));
const Layout = lazy(() => import('./components/GardenGifts').then(m => ({default:m.Layout})));
const Creek = lazy(() => import('./components/Creek').then(m => ({default:m.Creek})));
const Memories = lazy(() => import('./components/Stories').then(m => ({default:m.Memories})));
const StoryScene = lazy(() => import('./components/Stories').then(m => ({default:m.StoryScene})));
const AlmanacModal = lazy(() => import('./components/AlmanacModal').then(m => ({default:m.AlmanacModal})));
const OrdersModal = lazy(() => import('./components/OrdersModal').then(m => ({default:m.OrdersModal})));
const HybridModal = lazy(() => import('./components/HybridModal').then(m => ({default:m.HybridModal})));
const ShopModal = lazy(() => import('./components/ShopModal').then(m => ({default:m.ShopModal})));
const SettingsModal = lazy(() => import('./components/SettingsModal').then(m => ({default:m.SettingsModal})));
const DaySummaryModal = lazy(() => import('./components/DaySummaryModal').then(m => ({default:m.DaySummaryModal})));
const Garden3D = lazy(() => import('./world/Garden3D'));

import { SceneBoundary, watchWebGL } from './components/SceneBoundary';
import { downloadSave, serialize, type SaveSession } from './game/storage';
export default function App({ session }: { session: SaveSession }) {
  const {
    state,
    savedSnapshot, library, replaceGarden, saveError, retry, tabWarning, dismissTabWarning,
    shopInitialTab,
    hoveredPlotIndex,
    setHoveredPlotIndex,
    feedbacks,
    actionEffects,
    sleepConfirmInfo,discoveries,finishDiscovery,
    actions,
  } = useGameActions(session);
  const cloud = useCloud(session, replaceGarden, savedSnapshot, state.screen);


  const [failed,setFailed]=useState(false);
  const fallback=useCallback(()=>setFailed(true),[]);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced);
    return () => document.documentElement.classList.remove('reduce-motion');
  }, [reduced]);
  useLayoutEffect(() => watchWebGL(document, fallback), [fallback]);
  const [menu,onMenu]=useState(false);
  const [editor,setEditor]=useState<'new'|'edit'|null>(null);
  const [panel,show]=useState<Panel>();
  const [destination,guide]=useState<Destination>();
  const [preview,setPreview]=useState<Preview>({});
  const [skyOpen,setSkyOpen]=useState(false);
  const [version,reset]=useState(0);
  const sky=skyFor(state,preview);
  const {night}=sky;
  const garden=state.locationId==='garden';
  const [book,memories]=useState(false);
  const discovery=discoveries[0];
  const revealing=discovery&&CROP_MAP[discovery].isHybrid;
  const blocked=!!revealing||menu || !!panel || state.activeModal!=='NONE' || !!sleepConfirmInfo || state.screen!=='PLAYING';
  const chapter=!blocked&&!book&&!editor&&!destination&&state.avatar?lookup(state.journal.pending[0]):undefined;
  const paused=blocked||book||!!chapter;
  function travel(to:Location,entry='entrance'){
    setHoveredPlotIndex(null);onMenu(false);show(undefined);guide(undefined);
    actions.travel(to,entry);
    reset(v=>v+1);
  }
  const [initialDish,setDish]=useState<import('./game/business').Recipe>('soup');
  const creek=state.locationId==='creek';
  function open(tab:Parameters<typeof actions.handleOpenModal>[0]){
    if(tab==='CREEK'&&!creek&&state.business.plots.length)travel('creek');
    else actions.handleOpenModal(tab);
  }
  function useStop(s:Stop){
    if(s.task==='festival'){memories(true);return}
    if(s.task==='enterKitchen'){travel('kitchen');return}
    if(s.dish){setDish(s.dish);actions.handleOpenModal('CREEK');return}
    if(s.tile!==undefined){actions.creekTile(s.tile);return}
    if(s.task==='market')actions.openMarket();
    else if(s.task==='basket')actions.job('basket','find',current(state,'basket')?.start??0);
    else if(s.door)travel(s.door);
    else if(s.npc){actions.greet(s.npc);show(s.npc)}
    else if(s.task==='exit')travel(state.locationId==='kitchen'?'creek':'plaza',state.locationId);
    else if(s.task==='sleep')actions.requestSleep();
    else if(s.task==='closet')setEditor('edit');
    else if(s.task==='note')show('note');
    else if(s.task)open(s.task);
  }
  useEffect(()=>{setPreview({})},[state.day,state.screen==='TITLE_MENU']);
  useEffect(()=>{setSkyOpen(false)},[state.locationId,paused]);
  useEffect(() => {
    if (state.screen !== 'TITLE_MENU' || editor) return;
    const preload = () => {
      void Promise.allSettled([import('./world/FittingRoom'), import('./world/StoryStage'), import('./world/Garden3D')]);
    };
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(preload, {timeout: 2500});
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(preload, 1200);
    return () => clearTimeout(id);
  }, [state.screen, editor]);
  if (failed) {
    const raw = session.exportRaw();
    return <main role="alert" className="grid min-h-dvh place-content-center gap-4 bg-amber-50 px-6 text-center text-amber-950">
      <h1 className="text-xl font-bold">เปิดสวน 3D ไม่สำเร็จ</h1>
      <p>เกมต้องใช้ WebGL 2 โปรดเปิดการเร่งกราฟิกในเบราว์เซอร์ หรือลองใช้อุปกรณ์ที่รองรับ</p>
      <p>{raw ? 'ส่งออกเซฟก่อนโหลดใหม่ แล้วนำเข้าไฟล์ได้จากหน้าปก' : 'ยังไม่มีเซฟให้ส่งออก'}</p>
      <button className="min-h-11 rounded-xl bg-emerald-800 text-white disabled:opacity-50"
        disabled={!raw} onClick={() => raw && downloadSave(raw)}>ส่งออกเซฟ</button>
      <button className="min-h-11 underline" onClick={() => location.reload()}>โหลดใหม่</button>
    </main>;
  }
  const legacy=!editor && state.screen==='PLAYING' && !state.avatar;
  if(editor || legacy) return <Wardrobe night={night} season={state.season} mode={editor??'legacy'}
    initial={editor==='new'?starter:state.avatar??starter}
    back={()=>setEditor(null)}
    confirm={(avatar:Avatar)=>{
      const error=editor==='new'?actions.handleStartNew(avatar):replaceGarden({...state,avatar,activeModal:'NONE'},false);
      if(error) window.alert('ยังไม่ได้เปลี่ยนสวน • '+error);
      else setEditor(null);
    }}/>;

  const warning = tabWarning && !saveError && (
    <div role="alert" className="fixed z-[9999] top-1 left-1/2 -translate-x-1/2 rounded-xl bg-[#752e20] px-3 py-2 text-white text-sm shadow-lg w-max max-w-[96vw]">
      {tabWarning}
      {state.screen !== 'TITLE_MENU' && <button className="underline px-2" onClick={() => downloadSave(serialize(state))}>ส่งออกเซฟ</button>}
      <button className="underline px-2" onClick={dismissTabWarning}>ปิด</button>
    </div>
  );
  if (state.screen === 'TITLE_MENU') {
    return (
      <>{warning}<Conflict cloud={cloud}/><TitleScreen cloud={cloud} onSceneError={fallback}
        library={library}
        restore={replaceGarden}
        hasSave={Boolean(savedSnapshot)}
        savedState={savedSnapshot}
        soundEnabled={state.soundEnabled}
        onToggleSound={actions.handleToggleSound}
        onStartContinue={savedSnapshot?actions.handleStartContinue:()=>setEditor('new')}
        onStartNew={()=>setEditor('new')}
      /></>
    );
  }

  const lessonTip=tip(state);
  const learning=state.lesson.status==='active';
  const tutorialHighlightTool=learning?lessonTip.tool??null:null;
  const tutorialHighlightSleep=learning && lessonTip.step==='sleep';
  function visit(d?:Door|'market',quick=false){
    show(undefined);
    if(quick&&d&&d!=='market'&&state.visited.includes(d))travel(d);
    else if(!d)travel('plaza');
    else{
      if(state.locationId!=='plaza')travel('plaza',state.locationId);
      guide(d);
    }
  }

  return (
    <div data-sky={sky.phase} data-weather={sky.weather} className="relative h-dvh w-full overflow-hidden bg-[#ede6d6]">
      <div className="absolute inset-0">
        <SceneBoundary exit={fallback}>
          <Suspense fallback={<div className="scene-loading" role="status">กำลังเดินทาง…</div>}>
            <WorldCanvas fail={fallback}>
              {!garden ?
                <Town tool={actions.handleSelectTool} seed={actions.handleSelectSeed} effects={actionEffects} message={feedbacks.at(-1)?.text} revision={version} state={state} night={night} weather={sky.weather} paused={paused} destination={destination} arrive={()=>guide(undefined)} use={useStop}/> :
                <Garden3D sky={sky} actionEffects={actionEffects} state={state} feedbacks={feedbacks} onClickPlot={actions.handleClickPlot}
                  onHoverPlot={setHoveredPlotIndex}
                  onVillage={()=>travel('plaza','garden')} onPet={actions.handlePetClick}
                  expand={actions.handleClickExpandSign}
                  paused={paused}/>}
            </WorldCanvas>
          </Suspense>
        </SceneBoundary>
      </div>

      {!paused&&skyOpen&&<div data-keyboard-overlay className="absolute right-2 top-[128px] md:top-[76px] [@media(max-height:520px)]:top-[58px] z-[36] max-w-[96vw]">
        <SkyControls value={preview} change={setPreview}/>
        <button onClick={()=>setSkyOpen(false)} className="block ml-auto mt-1 rounded-xl bg-[#392f48ed] px-3 py-2 text-white text-xs">จำลองเฉพาะภาพและเสียง · ปิดแถบ ×</button>
      </div>}
      {garden&&!paused&&<GardenLights id={state.rewards.club.active}/>}
      {discovery&&<Discovery key={discovery} id={discovery} finish={finishDiscovery}/>}
      {library.status === 'blocked' && !paused && (
        <div role="alert" className="temporary-save fixed z-[31] bottom-24 left-1/2 -translate-x-1/2 rounded-xl bg-[#752e20] px-3 text-white text-sm w-max max-w-[96vw]">
          เล่นชั่วคราว • ข้อมูลจะหายเมื่อปิดหรือโหลดใหม่
          <button className="underline px-2 min-h-11" onClick={() => downloadSave(serialize(state))}>ส่งออกเซฟ</button>
        </div>
      )}
      {warning}
      <Conflict cloud={cloud}/>
      {saveError && (
        <div role="alert" className="fixed z-[9999] top-1 left-1/2 -translate-x-1/2 rounded-xl bg-[#752e20] px-3 py-2 text-white text-sm shadow-lg w-max max-w-[96vw]">
          ยังไม่ได้บันทึก • {saveError}
          <button className="underline px-2 min-h-11" onClick={retry}>ลองอีกครั้ง</button>
          <button className="underline px-2 min-h-11" onClick={() => downloadSave(serialize(state))}>ส่งออก</button>
        </div>
      )}
      {/* Translucent Floating Top HUD */}
      <TopHud sky={sky} toggleSky={()=>setSkyOpen(v=>!v)} skyOpen={skyOpen} openGifts={()=>actions.handleOpenModal('REWARDS')}
        state={state}
        highlightSleep={tutorialHighlightSleep}
        onRequestSleep={actions.requestSleep}
        onToggleSound={actions.handleToggleSound}
        onOpenSettings={() => actions.handleOpenModal('SETTINGS')}
        onBackToTitle={()=>{show(undefined);onMenu(false);actions.handleBackToTitle()}}
      />

      {state.screen==='PLAYING' && <VillageUI memories={()=>memories(true)} business={open} state={state} night={night} toggleSky={()=>setSkyOpen(v=>!v)}
        show={show} panel={panel} give={actions.greet} reset={()=>travel('plaza')}
        locate={npc=>{
          const {location,target}=findResident(npc,state.timePhase,state.locationId,!!gathering(state));
          show(undefined);
          if(state.locationId!==location && state.locationId!=='plaza')travel('plaza',state.locationId);
          guide(target);
        }}
        visit={visit} job={actions.job}/>}
      {!paused && !editor && (learning || state.lesson.step==='friends' && state.lesson.status==='completed') &&
        <MochiTutorialBubble world state={state} info={lessonTip} onSkip={actions.handleSkipTutorial}
          onFriends={()=>show('book')} onAlmanac={()=>actions.handleOpenModal('ALMANAC')}
          onGo={()=>{
            const {place,tool,seed}=lessonTip;
            if(state.locationId!==place){visit(place);return}
            if(tool){
              if(seed)actions.handleSelectSeed(seed);
              actions.handleSelectTool(tool);
            }else if(place==='home')actions.requestSleep();
            else actions.handleOpenModal(place==='glass'?'HYBRID':place==='hall'?'ORDERS':'SHOP');
          }}/>}
      {/* Floating Bottom Action Dock */}
      {garden && <ActionDock onMenu={onMenu}
        state={state}
        hoveredPlotIndex={hoveredPlotIndex}
        highlightTool={tutorialHighlightTool}
        onSelectTool={actions.handleSelectTool}
        onSelectSeed={actions.handleSelectSeed}
        onOpenModal={open}
      />}

      <Suspense fallback={<div role="status" className="scene-loading z-50">กำลังเปิด…</div>}>
        {['CREEK','STALL','COMMUNITY'].includes(state.activeModal)&&
          <Creek initial={state.locationId==='kitchen'?initialDish:undefined} watch={()=>travel('plaza','stall')} kitchen={creek||state.locationId==='kitchen'} state={state} close={actions.handleCloseModal} act={a=>actions.operate(a,true)} tile={actions.creekTile}
            tool={actions.handleSelectTool} seed={actions.handleSelectSeed} message={feedbacks.at(-1)?.text}/>}
        {book&&<Memories night={night} world state={state} act={actions.story} close={()=>memories(false)}/>}
        {chapter&&<StoryScene night={night} key={chapter.storyId} world chapter={chapter} state={state} act={actions.story}/>}
        {/* Active Feature Modals */}
        {state.activeModal==='REWARDS'&&<Rewards state={state} close={actions.handleCloseModal} claim={actions.claim} shop={actions.handleOpenDecorShop}/>}
        {state.activeModal==='LAYOUT'&&<Layout state={state} close={actions.handleCloseModal} save={actions.saveLayout} shop={actions.handleOpenDecorShop}/>}
        {state.layoutNotice&&!paused&&<button className="absolute top-1/3 left-3 z-30 coach-inline" onClick={()=>actions.handleOpenModal('LAYOUT')}>{state.layoutNotice} · ตรวจผัง</button>}
        {state.activeModal === 'SHOP' && (
          <ShopModal night={night} stall={()=>actions.handleOpenModal('STALL')} claim={actions.claim} edit={()=>actions.handleOpenModal('LAYOUT')}
            state={state}
            trade={actions.trade} initialTab={shopInitialTab}
            onClose={actions.handleCloseModal}
            onBuySeed={actions.handleBuySeed}
            onBuyFertilizer={actions.handleBuyFertilizer}
            onSellCrop={actions.handleSellCrop}
            onSellAllCrops={actions.handleSellAllCrops}
            onUpgradeTool={actions.handleUpgradeTool}
            onUnlockZone={actions.handleUnlockZone}
            onAdoptPet={actions.handleAdoptPet}
          />
        )}

        {state.activeModal === 'ORDERS' && (
          <OrdersModal job={actions.job}
            state={state}
            onClose={actions.handleCloseModal}
            onDeliverOrder={actions.handleDeliverOrder}
            onRefreshOrder={actions.handleRefreshOrder}
          />
        )}

        {state.activeModal === 'HYBRID' && (
          <HybridModal reveal={actions.revealPair}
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
          <SettingsModal cloud={cloud}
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
          <DaySummaryModal nextGoal={learning?lessonTip.message:nextGardenGoal(state)}
            summary={state.lastDaySummary}
            onWakeUp={actions.handleWakeUp}
          />
        )}
      </Suspense>
    </div>
  );
}
