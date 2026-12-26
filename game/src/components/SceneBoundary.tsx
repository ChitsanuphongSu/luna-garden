import { Component, type ReactNode } from 'react';

export class SceneBoundary extends Component<{children: ReactNode; exit: () => void}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.exit(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Context events do not bubble. Capture them across scene changes, including the cover.
export function watchWebGL(target: EventTarget, onFailure: () => void) {
  const options = { capture: true };
  target.addEventListener('webglcontextcreationerror', onFailure, options);
  target.addEventListener('webglcontextlost', onFailure, options);
  return () => {
    target.removeEventListener('webglcontextcreationerror', onFailure, options);
    target.removeEventListener('webglcontextlost', onFailure, options);
  };
}
