import {gathering} from './game/village';
import {Memories,StoryScene} from './components/Stories';
import {lookup} from './game/stories';
import {Creek} from './components/Creek';
import {GardenLights} from './components/GardenClub';
import {nextGardenGoal} from './game/goals';
import {Rewards,Layout} from './components/GardenGifts';
import {tip,current} from './game/lessons';
import {VillageUI,type Panel} from './components/VillageUI';
import {findResident,type Destination,type Location} from './game/village';
import type {Stop} from './world/Town';
const Town=lazy(()=>import('./world/Town'));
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

import type {Door} from './game/village';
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


  const [failed,setFailed]=useState(false);
  const fallback=useCallback(()=>setFailed(true),[]);
  const [menu,onMenu]=useState(false);
  const [editor,setEditor]=useState<'new'|'edit'|null>(null);
  const [panel,show]=useState<Panel>();
  const [destination,guide]=useState<Destination>();
  const [light,setLight]=useState<boolean>();
  const [version,reset]=useState(0);
  const night=light??state.timePhase==='NIGHT';
  const garden=state.locationId==='garden';
  const [book,memories]=useState(false);
  const blocked=menu || !!panel || state.activeModal!=='NONE' || !!sleepConfirmInfo || state.screen!=='PLAYING';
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
  useEffect(()=>{setLight(undefined)},[state.day,state.timePhase]);
  if(failed)return <main className="grid h-dvh place-content-center gap-4 bg-amber-50 px-6 text-center text-amber-950">
    <h1 className="font-bold">เปิดสวน 3D ไม่สำเร็จ</h1>
    <p>ตรวจสอบการเชื่อมต่อและการรองรับ WebGL 2 ของเบราว์เซอร์ แล้วลองอีกครั้ง</p>
    <button onClick={()=>location.reload()}>โหลดใหม่</button>
    <button onClick={()=>downloadSave(serialize(state.screen==='TITLE_MENU'&&savedSnapshot?savedSnapshot:state))}>สำรองข้อมูลสวน</button>
  </main>;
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
      <SceneBoundary exit={fallback}><TitleScreen
        library={library}
        restore={replaceGarden}
        hasSave={Boolean(savedSnapshot)}
        savedState={savedSnapshot}
        soundEnabled={state.soundEnabled}
        onToggleSound={actions.handleToggleSound}
        onStartContinue={savedSnapshot?actions.handleStartContinue:()=>setEditor('new')}
        onStartNew={()=>setEditor('new')}
      /></SceneBoundary>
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
    <div className="relative h-dvh w-full overflow-hidden bg-[#ede6d6]">
      <div className="absolute inset-0">
        {!garden ? <SceneBoundary exit={fallback}>
          <Suspense fallback={<div className="grid h-full place-items-center">กำลังเดินทาง…</div>}>
            <Town tool={actions.handleSelectTool} seed={actions.handleSelectSeed} effects={actionEffects} message={feedbacks.at(-1)?.text} fail={fallback} revision={version} state={state} night={night} paused={paused} destination={destination} arrive={()=>guide(undefined)} use={useStop}/>
          </Suspense>
        </SceneBoundary> : <SceneBoundary exit={fallback}>
          <Suspense fallback={<div className="grid h-full place-items-center">กำลังเปิดสวน 3D…</div>}>
            <Garden3D actionEffects={actionEffects} state={state} feedbacks={feedbacks} onClickPlot={actions.handleClickPlot}
              onHoverPlot={setHoveredPlotIndex} exit={fallback} fail={fallback}
              onVillage={()=>travel('plaza','garden')} onPet={actions.handlePetClick}
              expand={actions.handleClickExpandSign}
              paused={paused}/>
          </Suspense>
        </SceneBoundary>}
      </div>

      {garden&&!paused&&<GardenLights id={state.rewards.club.active}/>}
      {saveError && (
        <div role="alert" className="fixed z-[9999] top-1 left-1/2 -translate-x-1/2 rounded-xl bg-[#752e20] px-3 py-2 text-white text-sm shadow-lg w-max max-w-[96vw]">
          ยังไม่ได้บันทึก • {saveError}
          <button className="underline px-2 min-h-11" onClick={retry}>ลองอีกครั้ง</button>
          <button className="underline px-2 min-h-11" onClick={() => downloadSave(serialize(state))}>ส่งออก</button>
        </div>
      )}
      {/* Translucent Floating Top HUD */}
      <TopHud openGifts={()=>actions.handleOpenModal('REWARDS')}
        state={state}
        highlightSleep={tutorialHighlightSleep}
        onRequestSleep={actions.requestSleep}
        onToggleSound={actions.handleToggleSound}
        onOpenSettings={() => actions.handleOpenModal('SETTINGS')}
        onBackToTitle={()=>{show(undefined);onMenu(false);setLight(undefined);actions.handleBackToTitle()}}
      />

      {state.screen==='PLAYING' && <VillageUI memories={()=>memories(true)} business={open} state={state} night={night} light={()=>setLight(!night)}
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

      {['CREEK','STALL','COMMUNITY'].includes(state.activeModal)&&
        <Creek initial={state.locationId==='kitchen'?initialDish:undefined} watch={()=>travel('plaza','stall')} kitchen={creek||state.locationId==='kitchen'} state={state} close={actions.handleCloseModal} act={a=>actions.operate(a,true)} tile={actions.creekTile}
          tool={actions.handleSelectTool} seed={actions.handleSelectSeed} message={feedbacks.at(-1)?.text}/>}
      {book&&<Memories world state={state} act={actions.story} close={()=>memories(false)}/>}
      {chapter&&<StoryScene key={chapter.storyId} world chapter={chapter} state={state} act={actions.story}/>}
      {/* Active Feature Modals */}
      {state.activeModal==='REWARDS'&&<Rewards state={state} close={actions.handleCloseModal} claim={actions.claim} shop={actions.handleOpenDecorShop}/>}
      {state.activeModal==='LAYOUT'&&<Layout state={state} close={actions.handleCloseModal} save={actions.saveLayout} shop={actions.handleOpenDecorShop}/>}
      {state.layoutNotice&&!paused&&<button className="absolute top-1/3 left-3 z-30 coach-inline" onClick={()=>actions.handleOpenModal('LAYOUT')}>{state.layoutNotice} · ตรวจผัง</button>}
      {state.activeModal === 'SHOP' && (
        <ShopModal stall={()=>actions.handleOpenModal('STALL')} claim={actions.claim} edit={()=>actions.handleOpenModal('LAYOUT')}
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
        <DaySummaryModal nextGoal={learning?lessonTip.message:nextGardenGoal(state)}
          summary={state.lastDaySummary}
          onWakeUp={actions.handleWakeUp}
        />
      )}
    </div>
  );
}
