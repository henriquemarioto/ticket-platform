"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Flashlight, SwitchCamera } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A lanterna ainda não faz parte dos tipos padrão do DOM. */
type TorchConstraint = MediaTrackConstraintSet & { torch?: boolean };

interface GatekeeperScannerProps {
  onScan: (payload: string) => void;
  onSwitchToManual: () => void;
  isProcessing: boolean;
}

export function GatekeeperScanner({ onScan, onSwitchToManual, isProcessing }: GatekeeperScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [torchOn, setTorchOn] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  const lastScannedData = useRef<string | null>(null);
  const lastScannedTime = useRef<number>(0);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isMounted = true;

    async function setupCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasPermission(false);
        return;
      }

      try {
        if (activeStream) {
          activeStream.getTracks().forEach((track) => track.stop());
        }

        const newStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });

        if (!isMounted) {
          newStream.getTracks().forEach((t) => t.stop());
          return;
        }

        activeStream = newStream;
        setStream(newStream);
        setHasPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.play();
        }
      } catch (err) {
        console.error("Camera access error:", err);
        if (isMounted) setHasPermission(false);
      }
    }

    setupCamera();

    return () => {
      isMounted = false;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    function tick() {
      if (!video || !canvas || !ctx) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA && !isProcessing) {
        canvas.height = video.videoHeight;
        canvas.width = video.videoWidth;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = ctx!.getImageData(0, 0, canvas!.width, canvas!.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });

        if (code && code.data) {
          const now = Date.now();
          if (code.data === lastScannedData.current && now - lastScannedTime.current < 3000) {
            // Debounce
          } else {
            lastScannedData.current = code.data;
            lastScannedTime.current = now;
            onScan(code.data);
          }
        }
      }
      requestRef.current = requestAnimationFrame(tick);
    }

    requestRef.current = requestAnimationFrame(tick);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isProcessing, onScan]);

  const toggleTorch = async () => {
    if (!stream) return;
    const track = stream.getVideoTracks()[0];
    const capabilities: MediaTrackCapabilities & { torch?: boolean } = track.getCapabilities?.() ?? {};

    if (capabilities.torch) {
      try {
        const torch: TorchConstraint = { torch: !torchOn };
        await track.applyConstraints({ advanced: [torch] });
        setTorchOn(!torchOn);
      } catch (err) {
        console.error("Error toggling torch:", err);
      }
    }
  };

  if (hasPermission === false) {
    return (
      <div className="space-y-5 rounded-block bg-ink-raised p-6" role="alert">
        <h2 className="display text-3xl">A câmera não abriu</h2>
        <p className="text-lg text-muted-ink">
          Libere o acesso à câmera nas configurações do navegador ou digite o código do ingresso.
        </p>
        <Button size="lg" className="min-h-16 w-full text-base" onClick={onSwitchToManual}>
          Digitar código
        </Button>
      </div>
    );
  }

  const instruction = isProcessing ? "Conferindo ingresso" : "Aponte para o QR Code do ingresso";

  return (
    <div className="space-y-4">
      <div className="relative aspect-square max-h-[60dvh] w-full overflow-hidden rounded-block bg-ink-raised">
        <video
          ref={videoRef}
          aria-label="Imagem da câmera"
          className={`absolute inset-0 size-full object-cover transition-opacity duration-200 ${
            isProcessing ? "opacity-40" : ""
          }`}
          playsInline
        />
        <canvas ref={canvasRef} className="hidden" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 aspect-square h-3/5 -translate-1/2 rounded-block border-4 border-paper"
        />
        <p
          role="status"
          className="absolute inset-x-0 bottom-0 bg-ink/80 px-4 py-3 text-center text-lg font-bold leading-tight text-paper"
        >
          {hasPermission ? instruction : "Abrindo a câmera"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          className="min-h-14 px-4"
          onClick={() => setFacingMode((m) => (m === "environment" ? "user" : "environment"))}
        >
          <SwitchCamera className="size-5 shrink-0" aria-hidden="true" />
          Virar câmera
        </Button>
        <Button
          variant={torchOn ? "secondary" : "outline"}
          size="lg"
          className="min-h-14 px-4"
          onClick={toggleTorch}
          aria-pressed={torchOn}
        >
          <Flashlight className="size-5 shrink-0" aria-hidden="true" />
          Lanterna
        </Button>
      </div>
    </div>
  );
}
