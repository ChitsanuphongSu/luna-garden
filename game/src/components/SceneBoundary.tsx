import { Component, type ReactNode } from 'react';

export class SceneBoundary extends Component<{children: ReactNode; exit: () => void}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.exit(); }
  render() { return this.state.failed ? null : this.props.children; }
}
