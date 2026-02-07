"use client";

import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Activity, Wifi, WifiOff, Tv } from 'lucide-react';

export default function AceStreamPlayer() {
  const [contentId, setContentId] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [status, setStatus] = useState<'idle' | 'checking' | 'ready' | 'loading' | 'playing' | 'error'>('idle');
  const [engineStatus, setEngineStatus] = useState<{ connected: boolean; version?: string }>({ connected: false });
  const [errorMessage, setErrorMessage] = useState('');
  const [customEngineUrl, setCustomEngineUrl] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Check Engine Status on Mount
  useEffect(() => {
    checkEngine();
  }, []);

  const checkEngine = async (overrideUrl?: string) => {
    try {
      setStatus('checking');
      const urlParam = overrideUrl || customEngineUrl ? `?url=${encodeURIComponent(overrideUrl || customEngineUrl)}` : '';
      const res = await fetch(`/api/engine/version${urlParam}`);
      if (res.ok) {
        const data = await res.json();
        if (data.result) {
            setEngineStatus({ connected: true, version: data.result.version });
            setStatus('ready');
        } else {
             setEngineStatus({ connected: false });
             setStatus('error');
             setErrorMessage('Engine response invalid');
        }
      } else {
        setEngineStatus({ connected: false });
        setStatus('error');
        setErrorMessage('Engine unreachable. Is Ace Stream running?');
      }
    } catch (err) {
      setEngineStatus({ connected: false });
      setStatus('error');
      setErrorMessage('Failed to connect to backend proxy.');
    }
  };

  const startPlayback = async () => {
    if (!contentId) return;
    
    // Stop previous
    if (hlsRef.current) {
        hlsRef.current.destroy();
    }
    
    try {
      setStatus('loading');
      setErrorMessage('');
      const urlParam = customEngineUrl ? `&url=${encodeURIComponent(customEngineUrl)}` : '';
      const res = await fetch(`/api/engine/start?id=${contentId}${urlParam}`);
      const data = await res.json();
      
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to start stream');
      }
      
      const playbackUrl = data.response?.playback_url;
      if (!playbackUrl) {
          throw new Error('No playback URL received');
      }

      console.log('Playback URL:', playbackUrl);
      loadStream(playbackUrl);

    } catch (err: any) {
        console.error(err);
        setStatus('error');
        setErrorMessage(err.message || 'Stream start failed');
    }
  };

  const loadStream = (url: string) => {
    if (Hls.isSupported()) {
        const hls = new Hls();
        hlsRef.current = hls;
        
        hls.loadSource(url);
        if (videoRef.current) {
            hls.attachMedia(videoRef.current);
        }
        
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
            setStatus('playing');
            setIsPlaying(true);
            videoRef.current?.play();
        });
        
        hls.on(Hls.Events.ERROR, (event, data) => {
            if (data.fatal) {
               setStatus('error');
               setErrorMessage(`Playback error: ${data.type}`);
               hls.destroy();
            }
        });
    } else if (videoRef.current && videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        videoRef.current.src = url;
        videoRef.current.addEventListener('loadedmetadata', () => {
             setStatus('playing');
             setIsPlaying(true);
             videoRef.current?.play();
        });
    } else {
        setErrorMessage('HLS not supported in this browser');
        setStatus('error');
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-8">
      {/* Header / Status */}
      <div className="flex flex-col gap-4 bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-white/10 shadow-xl transition-all duration-300">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                    <Activity className="text-blue-400 w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-white font-semibold">Ace Stream Engine</h2>
                    <div className="flex items-center gap-2 text-xs">
                        {engineStatus.connected ? (
                            <>
                                <Wifi className="w-3 h-3 text-green-400" />
                                <span className="text-green-400">Connected (v{engineStatus.version})</span>
                            </>
                        ) : (
                            <>
                                <WifiOff className="w-3 h-3 text-red-400" />
                                <span className="text-red-400">Disconnected</span>
                            </>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex gap-2">
                 <button 
                    onClick={() => setShowSettings(!showSettings)}
                    className={`text-xs px-3 py-1.5 rounded-full transition-colors ${showSettings ? 'bg-blue-500/20 text-blue-300' : 'bg-white/10 hover:bg-white/20 text-white/70'}`}
                >
                    Settings
                </button>
                <button 
                    onClick={() => checkEngine()}
                    className="text-xs px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white/70 transition-colors"
                >
                    Retry Connection
                </button>
            </div>
        </div>
        
        {/* Settings Panel */}
        {showSettings && (
            <div className="pt-4 border-t border-white/10 animate-in slide-in-from-top-2 fade-in duration-200">
                 <label className="block text-xs text-white/50 mb-2 uppercase tracking-wider font-semibold">Custom Engine URL</label>
                 <div className="flex gap-2">
                     <input 
                        type="text" 
                        value={customEngineUrl}
                        onChange={(e) => setCustomEngineUrl(e.target.value)}
                        placeholder="http://192.168.1.x:6878"
                        className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                     />
                     <button
                        onClick={() => checkEngine(customEngineUrl)}
                        className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                     >
                        Apply & Check
                     </button>
                 </div>
                 <p className="text-[10px] text-white/30 mt-2">
                    Leave empty to use default (127.0.0.1:6878) or environment variable.
                 </p>
            </div>
        )}
      </div>

      {/* Input Section */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
        <div className="relative bg-black/40 backdrop-blur-xl p-8 rounded-2xl border border-white/10">
            <h1 className="text-3xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 mb-8">
                Ace Stream Web Player
            </h1>
            
            <div className="flex gap-4">
                <input
                    type="text"
                    value={contentId}
                    onChange={(e) => setContentId(e.target.value)}
                    placeholder="Enter Content ID (e.g., 607eb...)"
                    className="flex-1 bg-black/50 border border-white/10 rounded-xl px-6 py-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-lg font-mono"
                />
                <button
                    onClick={startPlayback}
                    disabled={status === 'loading' || !engineStatus.connected}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-500/20"
                >
                    {status === 'loading' ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <Play className="w-5 h-5 fill-current" />
                    )}
                    Play
                </button>
            </div>
            
            {errorMessage && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm text-center">
                    {errorMessage}
                </div>
            )}
        </div>
      </div>

      {/* Video Player */}
      <div className={`transition-all duration-700 ${isPlaying || status === 'loading' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10 ring-1 ring-white/5 group">
            <video
                ref={videoRef}
                controls
                className="w-full h-full object-contain"
            />
            
            {/* Overlay when not playing but showing container */}
            {status === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-10">
                    <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-blue-400 font-medium animate-pulse">Starting Stream...</p>
                    <p className="text-white/40 text-sm mt-2">Connecting to peers</p>
                </div>
            )}
            
            {!isPlaying && status !== 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/90">
                    <div className="text-white/20 flex flex-col items-center">
                        <Tv className="w-16 h-16 mb-4" />
                        <p>Stream will appear here</p>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
