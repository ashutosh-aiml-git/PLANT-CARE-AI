import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FlipHorizontal,
  Info,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Upload,
  VideoOff,
} from 'lucide-react';
import { BOTANICAL_IMAGES } from '../data/botanicalData';
import { analyzePlantScan, analyzePlantScanDemo } from '../services/plantAiService';
import { ScanReport } from '../types/plant';
import { HealthStatusLabel, PlantVisual, RadialHealthGauge } from './BotanicalPrimitives';

interface LivePlantScannerProps {
  pendingSample?: { imageUrl: string; label: string } | null;
  onConsumePendingSample: () => void;
  onSaveScannedPlant: (report: ScanReport) => void;
  onSendToDoctor: (report: ScanReport) => void;
  onNotify: (title: string, message?: string, variant?: 'success' | 'info' | 'warning') => void;
}

const SCAN_STAGES = [
  'Calibrating leaf surface & margin contrast…',
  'Analyzing chlorophyll distribution & chlorosis zones…',
  'Matching botanical care & recovery protocol…',
];

export function LivePlantScanner({
  pendingSample,
  onConsumePendingSample,
  onSaveScannedPlant,
  onSendToDoctor,
  onNotify,
}: LivePlantScannerProps) {
  const [inputMode, setInputMode] = useState<'camera' | 'upload'>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewHint, setPreviewHint] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is unavailable in this browser context. Please upload or drop a plant photo instead.'
        );
        return;
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoInputs.length > 1);

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission was declined. Enable camera permissions in your browser or use image upload below.'
            : 'No live camera stream could be started on this device. Use image upload or choose a sample plant photo.';
        setCameraError(msg);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (inputMode === 'camera' && !previewUrl) {
      void startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [inputMode, facingMode, previewUrl, startCamera, stopCamera]);

  const runScan = useCallback(async (imgUrl: string, hint?: string, forceDemo = false) => {
    setIsScanning(true);
    setReport(null);
    setScanError(null);
    setScanProgress(12);
    setScanStageIdx(0);

    const progressTimer = window.setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 92) return 92;
        const next = prev + 14;
        if (next > 38 && next <= 72) setScanStageIdx(1);
        if (next > 72) setScanStageIdx(2);
        return next;
      });
    }, 240);

    try {
      const result = forceDemo
        ? await analyzePlantScanDemo(imgUrl, hint)
        : await analyzePlantScan(imgUrl, hint);
      window.clearInterval(progressTimer);
      setScanProgress(100);
      setReport(result);
    } catch (err) {
      window.clearInterval(progressTimer);
      const msg =
        err instanceof Error ? err.message : 'Unable to analyze this plant image right now.';
      setScanError(msg);
      onNotify('Scan error', msg, 'warning');
    } finally {
      window.clearInterval(progressTimer);
      setIsScanning(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (pendingSample) {
      setInputMode('upload');
      setPreviewUrl(pendingSample.imageUrl);
      setPreviewHint(pendingSample.label);
      onConsumePendingSample();
      void runScan(pendingSample.imageUrl, pendingSample.label);
    }
  }, [pendingSample, onConsumePendingSample, runScan]);

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    setPreviewUrl(dataUrl);
    setPreviewHint('Camera Capture');
    void runScan(dataUrl, 'Camera Capture');
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      onNotify('Unsupported file', 'Please select a JPG, PNG, or WebP plant image.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        setPreviewHint(file.name);
        void runScan(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setInputMode('upload');
      processFile(file);
    }
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setReport(null);
    setScanError(null);
    setIsScanning(false);
    setScanProgress(0);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header & Mode Clarity */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
            Primary Botanical Workspace · Live Gemini Vision
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
            Live Plant Scanner
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
            Capture a leaf with your live camera or drop a photo for real AI species identification, leaf vitality scoring, and treatment guidance.
          </p>
        </div>

        {/* Segmented Mode Control */}
        <div className="flex items-center gap-1 rounded-xl border border-[#D4DFD5] bg-white p-1 dark:border-[#24382D] dark:bg-[#121D17]">
          <button
            type="button"
            onClick={() => {
              setInputMode('camera');
              setPreviewUrl(null);
              setReport(null);
            }}
            className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              inputMode === 'camera'
                ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Live Camera</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('upload')}
            className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              inputMode === 'upload'
                ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:text-white'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload / Drop</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Scanner Workspace */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Viewport: Camera / Dropzone / Animated Scan Frame */}
        <div className="space-y-4 lg:col-span-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`relative aspect-[4/3] w-full overflow-hidden rounded-3xl border bg-[#0F1B14] transition-colors ${
              isDragging
                ? 'border-[#34D399] ring-2 ring-[#34D399]/30'
                : 'border-[#CED9CE] dark:border-[#24382D]'
            }`}
          >
            {/* Active Preview Image */}
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Plant specimen preview"
                className="h-full w-full object-cover"
              />
            ) : inputMode === 'camera' ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
                />
                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#111E17] p-6 text-center text-[#EEF3EE]">
                    <VideoOff className="h-9 w-9 text-[#96ACA0]" />
                    <p className="mt-3 text-sm font-semibold">
                      {cameraError ? 'Camera Access Unavailable' : 'Initializing Camera Preview…'}
                    </p>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#A3B8AC]">
                      {cameraError || 'Allow camera permission when prompted, or switch to image upload.'}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void startCamera(facingMode)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1F7A4C] px-4 text-xs font-semibold text-white hover:bg-[#25915B]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Retry Camera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('upload')}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Photo Instead</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Drag & Drop Upload Zone */
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#F4F7F4] p-6 text-center dark:bg-[#132019]">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#CED9CE] bg-white text-[#1F7A4C] dark:border-[#24382D] dark:bg-[#192A21] dark:text-[#4ADE80]">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="font-display mt-4 text-lg font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Drop a plant photo here
                </p>
                <p className="mt-1 text-xs text-[#54685C] dark:text-[#96ACA0]">
                  Supports JPG, PNG, or WebP leaf close-ups and full pot shots
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                >
                  <span>Choose Image File</span>
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Animated Reticle & Moving Scan Line Overlay */}
            {(cameraActive || isScanning) && (
              <div className="pointer-events-none absolute inset-5 sm:inset-7" aria-hidden="true">
                <div className="absolute top-0 left-0 h-7 w-7 rounded-tl-xl border-t-2 border-l-2 border-[#4ADE80]" />
                <div className="absolute top-0 right-0 h-7 w-7 rounded-tr-xl border-t-2 border-r-2 border-[#4ADE80]" />
                <div className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-[#4ADE80]" />
                <div className="absolute right-0 bottom-0 h-7 w-7 rounded-br-xl border-r-2 border-b-2 border-[#4ADE80]" />

                {isScanning && (
                  <div className="animate-scan-sweep absolute inset-x-2 top-2 h-0.5 bg-gradient-to-r from-transparent via-[#4ADE80] to-transparent shadow-[0_0_12px_rgba(74,222,128,0.85)]" />
                )}
              </div>
            )}

            {/* Scanning Progress Overlay */}
            {isScanning && (
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-[#0B1510]/85 p-4 text-white backdrop-blur-md">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>{SCAN_STAGES[scanStageIdx]}</span>
                  <span className="font-mono-data text-[#4ADE80]">{scanProgress}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#4ADE80] transition-all duration-200"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Camera / Preview Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE4DC] bg-white p-4 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            {!previewUrl && inputMode === 'camera' ? (
              <>
                <button
                  type="button"
                  disabled={!cameraActive}
                  onClick={handleCaptureFrame}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#133C2B] px-5 text-sm font-semibold text-white hover:bg-[#1A4E38] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                >
                  <Camera className="h-4 w-4" />
                  <span>Capture & Scan Plant</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                  }
                  title={
                    hasMultipleCameras
                      ? 'Switch front/back camera'
                      : 'Toggle preferred camera facing mode'
                  }
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                >
                  <FlipHorizontal className="h-4 w-4" />
                  <span>Flip Camera</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload Another</span>
                </button>
                {previewUrl && !isScanning && (
                  <button
                    type="button"
                    onClick={() => void runScan(previewUrl, previewHint)}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#133C2B] px-5 text-sm font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Re-Run Scan</span>
                  </button>
                )}
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#4C6155] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#96ACA0] dark:hover:bg-[#1A2B22]"
                  >
                    <span>Reset</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Sample Botanical Photos for Testing */}
          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-4 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <p className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Sample Specimens (Instant Demo Scan)
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2.5">
              {[
                { label: 'Pothos Spot', img: BOTANICAL_IMAGES.leafDiagnostics },
                { label: 'Monstera', img: BOTANICAL_IMAGES.monstera },
                { label: 'Fiddle Fig', img: BOTANICAL_IMAGES.fiddleLeaf },
                { label: 'Calathea', img: BOTANICAL_IMAGES.calathea },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setInputMode('upload');
                    setPreviewUrl(item.img);
                    setPreviewHint(item.label);
                    void runScan(item.img, item.label);
                  }}
                  className="group overflow-hidden rounded-xl border border-[#DDE4DC] text-left transition-colors hover:border-[#1F7A4C] dark:border-[#22352A] dark:hover:border-[#34D399]"
                >
                  <div className="h-16 w-full overflow-hidden">
                    <PlantVisual imageUrl={item.img} alt={item.label} className="h-full w-full" />
                  </div>
                  <p className="truncate px-2 py-1.5 text-[11px] font-medium text-[#314439] dark:text-[#C5D8CD]">
                    {item.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Report Panel */}
        <div className="lg:col-span-6">
          {isScanning ? (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-3xl border border-[#DDE4DC] bg-white p-8 text-center dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <RadialHealthGauge score={scanProgress} size={116} />
              <h2 className="font-display mt-5 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Evaluating Plant Specimen
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#54685C] dark:text-[#96ACA0]">
                {SCAN_STAGES[scanStageIdx]}
              </p>
              <p className="mt-4 text-xs text-[#6A7F72] dark:text-[#849A8E]">
                Analyzing leaf morphology &amp; chlorophyll cues…
              </p>
            </div>
          ) : scanError ? (
            <div className="flex h-full min-h-[460px] flex-col justify-center rounded-3xl border border-[#E5C6C6] bg-white p-8 dark:border-[#4A2323] dark:bg-[#091F13]/82 dark:backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3A1A1A] dark:text-[#F87171]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Analysis Could Not Complete
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                {scanError}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {previewUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => void runScan(previewUrl, previewHint, false)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#133C2B] px-4 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry AI Scan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void runScan(previewUrl, previewHint, true)}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:text-[#CFE3D6] dark:hover:bg-[#123322]"
                    >
                      <span>Run Demo Preview</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : report ? (
            <div className="space-y-5 rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              {/* Analysis Mode Notice */}
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D4DFD5] bg-[#F3F7F4] px-3.5 py-2.5 text-xs text-[#314439] dark:border-[#24382D] dark:bg-[#17261E] dark:text-[#B9CBC0]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A4C] dark:text-[#4ADE80]" />
                <span>
                  {report.isDemo ? (
                    <>
                      <strong>Demo Analysis Result:</strong> Simulated botanical report for offline preview.
                    </>
                  ) : (
                    <>
                      <strong>Live Botanical AI Analysis:</strong> Generated from your specimen image via Gemini Vision.
                    </>
                  )}
                </span>
              </div>

              {/* Identification & Radial Health Score */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6ECE6] pb-5 dark:border-[#1E2F26]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#54685C] dark:text-[#96ACA0]">
                    <HealthStatusLabel status={report.healthStatus} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">
                      {report.isDemo ? 'Demo' : 'AI'} confidence {report.confidenceScore}%
                    </span>
                  </div>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#111E17] sm:text-3xl dark:text-[#EEF3EE]">
                    {report.plantName}
                  </h2>
                  <p className="text-sm italic text-[#54685C] dark:text-[#96ACA0]">
                    {report.scientificName}
                  </p>
                </div>

                <RadialHealthGauge score={report.healthScore} size={98} />
              </div>

              {/* Detected Condition */}
              <div className="rounded-2xl border border-[#E3EAE3] bg-[#FAFBF9] p-4 dark:border-[#22352A] dark:bg-[#16231C]">
                <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  Detected Condition
                </p>
                <p className="mt-1 text-base font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  {report.detectedIssue}
                </p>
                <p className="mt-1 text-xs text-[#54685C] dark:text-[#96ACA0]">
                  Water every {report.recommendedWateringDays} days · {report.recommendedSunlight}
                </p>
              </div>

              {/* Symptoms & Causes */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <AlertTriangle className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />
                    <span>Symptoms Observed</span>
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                    {report.symptomsDetected.map((s) => (
                      <li key={s} className="flex gap-2">
                        <span aria-hidden="true">·</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <Info className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
                    <span>Possible Causes</span>
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                    {report.possibleCauses.map((c) => (
                      <li key={c} className="flex gap-2">
                        <span aria-hidden="true">·</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Treatments & Prevention */}
              <div className="space-y-4 border-t border-[#E6ECE6] pt-5 dark:border-[#1E2F26]">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                    <span>Recommended Treatment Steps</span>
                  </h3>
                  <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#3F5347] dark:text-[#B9CBC0]">
                    {report.treatmentRecommendations.map((step, idx) => (
                      <li key={step} className="flex gap-2.5">
                        <span className="font-mono-data font-semibold text-[#1F7A4C] dark:text-[#4ADE80]">
                          0{idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <ShieldCheck className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
                    <span>Prevention Tips</span>
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4C6155] dark:text-[#A3B8AC]">
                    {report.preventionTips.map((tip) => (
                      <li key={tip} className="flex gap-2">
                        <span aria-hidden="true">·</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Report Actions */}
              <div className="flex flex-wrap gap-3 border-t border-[#E6ECE6] pt-5 dark:border-[#1E2F26]">
                <button
                  type="button"
                  onClick={() => onSaveScannedPlant(report)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Save to My Plants</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendToDoctor(report)}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                >
                  <Stethoscope className="h-4 w-4" />
                  <span>Ask Plant Doctor</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[460px] flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-7 sm:p-8 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div>
                <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
                  Scanner Ready
                </p>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Capture or upload a leaf to inspect its health.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                  Frame a single leaf or whole canopy inside the emerald guide brackets under bright indirect daylight for the clearest diagnostic preview.
                </p>

                <div className="mt-7 space-y-3 border-t border-[#E6ECE6] pt-6 dark:border-[#1E2F26]">
                  <p className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    What the AI Report Includes
                  </p>
                  <div className="grid grid-cols-1 gap-3 text-xs text-[#4C6155] sm:grid-cols-2 dark:text-[#A3B8AC]">
                    <div className="rounded-xl border border-[#E6ECE6] p-3.5 dark:border-[#213329]">
                      <p className="font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                        Species &amp; Health Score
                      </p>
                      <p className="mt-1">Botanical name, condition summary, and 0–100 vitality ring.</p>
                    </div>
                    <div className="rounded-xl border border-[#E6ECE6] p-3.5 dark:border-[#213329]">
                      <p className="font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                        Causes &amp; Recovery Plan
                      </p>
                      <p className="mt-1">Step-by-step actions plus one-click saving to My Plants.</p>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-6 text-xs text-[#6A7F72] dark:text-[#849A8E]">
                Live Gemini Vision · Select any sample specimen or upload a photo
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
