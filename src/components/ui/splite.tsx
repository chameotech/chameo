"use client";
import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const Spline = lazy(() => import("@splinetool/react-spline"));

interface SplineSceneProps {
  scene: string;
  className?: string;
}

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function ScenePlaceholder({ unavailable = false }: { unavailable?: boolean }) {
  return (
    <div className="spline-placeholder" role="status">
      <div className="spline-brand-orbit">
        <img src="/logo.png" alt="Chameo" />
      </div>
      <span>
        {unavailable ? "3D preview unavailable" : "Loading interactive scene"}
      </span>
      {!unavailable && <span className="spline-loader" />}
    </div>
  );
}

export function SplineScene({ scene, className }: SplineSceneProps) {
  const [loaded, setLoaded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    setLoaded(false);
    setTimedOut(false);
    const timer = window.setTimeout(() => setTimedOut(true), 18000);
    return () => window.clearTimeout(timer);
  }, [scene]);
  return (
    <SceneBoundary fallback={<ScenePlaceholder unavailable />}>
      <Suspense fallback={<ScenePlaceholder />}>
        <div
          className={`spline-scene ${className || ""}`}
          data-scene-ready={loaded}
        >
          {!loaded && timedOut ? (
            <ScenePlaceholder unavailable />
          ) : (
            <>
              <Spline
                scene={scene}
                className="spline-canvas"
                htmlContentMode="none"
                wasmPath="/spline-wasm"
                onLoad={() => setLoaded(true)}
              />
              {!loaded && <ScenePlaceholder />}
            </>
          )}
        </div>
      </Suspense>
    </SceneBoundary>
  );
}
