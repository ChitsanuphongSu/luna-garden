import {Canvas, type CanvasProps} from '@react-three/fiber';
import {createContext, useContext, useLayoutEffect, useState, type ReactNode} from 'react';
import {PCFShadowMap} from 'three';
import {usePreferences} from '../game/preferences';

type SceneProps = Pick<CanvasProps, 'dpr' | 'frameloop' | 'children'>;
const SceneContext = createContext<(scene: SceneProps | null) => void>(() => {});

// Keep one renderer while each room owns its scene, controls and DOM hit targets.
export function SceneSlot(props: SceneProps) {
  const publish = useContext(SceneContext);
  useLayoutEffect(() => {
    publish(props);
    return () => publish(null);
  }, [publish, props]);
  return null;
}

export default function WorldCanvas({children, fail}: {children: ReactNode; fail: () => void}) {
  const [scene, publish] = useState<SceneProps | null>(null);
  const {quality} = usePreferences();
  const low = quality === 'low' || (quality === 'auto' && innerWidth < 600);
  return <SceneContext.Provider value={publish}>
    <Canvas orthographic shadows={{type:PCFShadowMap}} gl={{antialias:!low,powerPreference:'high-performance'}}
      fallback={<button onClick={fail}>เปิดสวนไม่ได้ กดเพื่อดูวิธีแก้</button>}
      frameloop={scene?.frameloop ?? 'demand'} dpr={scene?.dpr ?? 1}>
      {scene?.children}
    </Canvas>
    {children}
  </SceneContext.Provider>;
}
