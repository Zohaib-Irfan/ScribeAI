import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, AlertCircle, Upload, FileAudio, FileVideo, Bot, FileText, ClipboardPen, Image as ImageIcon } from 'lucide-react';

interface RecorderProps {
  onRecordingComplete: (audioBlob: Blob, duration: number, mimeType: string) => void;
  isProcessing: boolean;
}

export const Recorder: React.FC<RecorderProps> = ({ onRecordingComplete, isProcessing }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [inputMode, setInputMode] = useState<'upload' | 'text'>('upload');
  const [roughNotes, setRoughNotes] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startRecording = async () => {
    try {
      setError(null);
      // Enhanced Audio Constraints for high quality speech
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 48000,
            channelCount: 1
        } 
      });
      streamRef.current = stream;
      
      // Prefer high-quality Opus codec if available
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 128000 // 128kbps for high quality
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        // webm is standard for MediaRecorder in Chrome/FF
        onRecordingComplete(blob, duration, 'audio/webm');
        
        // Cleanup stream tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Start timer
      setDuration(0);
      timerRef.current = window.setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Microphone access error:", err);
      setError("Please allow microphone access to record meetings.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processUploadedFile(file);
  };

  const processUploadedFile = (file: File) => {
    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/') && !file.type.startsWith('image/')) {
        setError("Please upload a valid audio, video, or image file.");
        return;
    }
    setError(null);

    // If image, we don't need to calculate duration
    if (file.type.startsWith('image/')) {
        onRecordingComplete(file, 0, file.type);
        return;
    }

    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    
    // Use HTMLVideoElement for videos to get duration/metadata correctly
    const mediaElement = isVideo ? document.createElement('video') : new Audio();
    mediaElement.src = url;
    
    mediaElement.onloadedmetadata = () => {
        onRecordingComplete(file, mediaElement.duration, file.type);
        URL.revokeObjectURL(url); // Cleanup
    };
    
    mediaElement.onerror = () => {
        // Fallback if metadata extraction fails
        onRecordingComplete(file, 0, file.type);
        URL.revokeObjectURL(url);
    };
  };

  const handleTextSubmit = () => {
      if (!roughNotes.trim()) {
          setError("Please enter some notes.");
          return;
      }
      const blob = new Blob([roughNotes], { type: 'text/plain' });
      // Duration is 0 for text
      onRecordingComplete(blob, 0, 'text/plain');
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
        processUploadedFile(file);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isProcessing) {
     return (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fade-in">
            <div className="relative w-24 h-24 mb-6">
                <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl">✨</span>
                </div>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">Analyzing Content</h3>
            <p className="text-gray-500 max-w-md">Gemini AI is processing your input to generate structured meeting notes and insights...</p>
        </div>
     );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 transition-all overflow-y-auto">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Ready to Capture?</h2>
        <p className="text-gray-500 text-lg">Record live, upload a file, or paste your rough notes.</p>
        <div className="mt-2 inline-flex items-center px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium border border-green-100">
            <span>HD Audio Enabled</span>
        </div>
      </div>

      <div className="relative mb-12">
        {/* Visual Pulse Effect when recording */}
        {isRecording && (
          <div className="absolute top-0 left-0 w-full h-full rounded-full bg-red-500 opacity-20 animate-ping"></div>
        )}
        
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`relative z-10 flex items-center justify-center w-32 h-32 rounded-full transition-all duration-300 shadow-xl ${
            isRecording 
              ? 'bg-red-500 hover:bg-red-600 scale-110' 
              : 'bg-indigo-600 hover:bg-indigo-700 hover:scale-105'
          }`}
        >
          {isRecording ? (
            <Square className="w-12 h-12 text-white fill-current" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </button>

        <div className="mt-8 flex flex-col items-center">
          <div className={`text-4xl font-mono font-medium ${isRecording ? 'text-gray-900' : 'text-gray-300'}`}>
            {formatTime(duration)}
          </div>
          {isRecording && (
              <div className="mt-4 flex gap-1 h-8 items-center">
                  {[...Array(10)].map((_, i) => (
                      <div 
                          key={i} 
                          className="w-1.5 bg-indigo-500 rounded-full animate-pulse"
                          style={{ 
                              height: `${Math.random() * 20 + 10}px`,
                              animationDuration: `${Math.random() * 0.5 + 0.5}s`
                          }} 
                      />
                  ))}
              </div>
          )}
        </div>
      </div>

      {/* AI Bot Input Section */}
      {!isRecording && (
          <div className="w-full max-w-lg animate-fade-in-up">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="flex border-b border-gray-100">
                    <button 
                        onClick={() => setInputMode('upload')}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${inputMode === 'upload' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <Upload className="w-4 h-4" /> Upload Media
                    </button>
                    <button 
                        onClick={() => setInputMode('text')}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${inputMode === 'text' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <ClipboardPen className="w-4 h-4" /> Paste Notes
                    </button>
                </div>

                <div className="p-6">
                    {inputMode === 'upload' ? (
                        <>
                            <div 
                                className={`border-2 border-dashed rounded-lg p-6 transition-all cursor-pointer relative overflow-hidden group ${
                                    isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                                }`}
                                onDragOver={onDragOver}
                                onDragLeave={onDragLeave}
                                onDrop={onDrop}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept="audio/*,video/*,image/*"
                                    onChange={handleFileUpload}
                                />
                                
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                                        <Bot className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-gray-800">AI Analyst Bot</h4>
                                        <p className="text-sm text-gray-500">Drop audio, video, or images here</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-center gap-4 mt-4">
                                <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-gray-400">
                                    <FileAudio className="w-3 h-3" /> Audio
                                </span>
                                <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-gray-400">
                                    <FileVideo className="w-3 h-3" /> Video
                                </span>
                                <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-gray-400">
                                    <ImageIcon className="w-3 h-3" /> Image
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col gap-3">
                            <textarea
                                value={roughNotes}
                                onChange={(e) => setRoughNotes(e.target.value)}
                                placeholder="Paste your messy meeting notes here... 
- John mentioned project X deadline is next Friday
- Sarah needs to email client about budget
- We decided to go with Option B"
                                className="w-full h-32 p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                            />
                            <button
                                onClick={handleTextSubmit}
                                className="w-full py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <Bot className="w-4 h-4" /> Process Notes
                            </button>
                        </div>
                    )}
                </div>
              </div>
          </div>
      )}

      {error && (
        <div className="mt-6 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg animate-fade-in-up">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};