import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Recorder } from './components/Recorder';
import { ResultsView } from './components/ResultsView';
import { processMeetingInput, blobToBase64 } from './services/geminiService';
import { SavedMeeting, AppState, MeetingData } from './types';
import { Menu, X, Pencil, AlertTriangle } from 'lucide-react';

export default function App() {
  const [meetings, setMeetings] = useState<SavedMeeting[]>([]);
  const [currentMeetingId, setCurrentMeetingId] = useState<string | undefined>(undefined);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);

  useEffect(() => {
    // Check for API Key availability for deployment
    if (!process.env.API_KEY) {
      setApiKeyMissing(true);
      console.warn("API_KEY is missing from environment variables.");
    }
  }, []);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('scribe_meetings');
    if (saved) {
      try {
        setMeetings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse local storage", e);
      }
    }
  }, []);

  // Save to local storage whenever meetings change
  useEffect(() => {
    localStorage.setItem('scribe_meetings', JSON.stringify(meetings));
  }, [meetings]);

  const handleRecordingComplete = async (blob: Blob, duration: number, mimeType: string = 'audio/webm') => {
    if (apiKeyMissing) {
      alert("Cannot process: API Key is missing. Please configure your environment.");
      return;
    }

    setAppState(AppState.PROCESSING);
    
    try {
      const base64Data = await blobToBase64(blob);
      const meetingData = await processMeetingInput(base64Data, mimeType);

      const newMeeting: SavedMeeting = {
        id: crypto.randomUUID(),
        title: meetingData.meetingTitle || `Meeting on ${new Date().toLocaleDateString()}`,
        date: new Date().toISOString(),
        durationSeconds: duration,
        data: meetingData
      };

      setMeetings(prev => [newMeeting, ...prev]);
      setCurrentMeetingId(newMeeting.id);
      setAppState(AppState.VIEWING);
    } catch (error) {
      console.error("Processing failed", error);
      alert("Failed to process input. Please try again or check your API key.");
      setAppState(AppState.IDLE);
    }
  };

  const handleSelectMeeting = (meeting: SavedMeeting) => {
    setCurrentMeetingId(meeting.id);
    setAppState(AppState.VIEWING);
    setIsSidebarOpen(false); // Close sidebar on mobile select
  };

  const handleNewMeeting = () => {
    setCurrentMeetingId(undefined);
    setAppState(AppState.IDLE);
    setIsSidebarOpen(false);
  };

  const handleDeleteMeeting = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this meeting?')) {
        setMeetings(prev => prev.filter(m => m.id !== id));
        if (currentMeetingId === id) {
            handleNewMeeting();
        }
    }
  };

  const handleClearAllData = () => {
    if (confirm('DANGER: This will permanently delete ALL meeting history. Are you sure?')) {
      setMeetings([]);
      handleNewMeeting();
      localStorage.removeItem('scribe_meetings');
    }
  };

  const handleUpdateMeetingTitle = (id: string, newTitle: string) => {
    setMeetings(prev => prev.map(m => m.id === id ? { ...m, title: newTitle } : m));
  };

  const handleUpdateMeetingData = (id: string, newData: MeetingData) => {
    setMeetings(prev => prev.map(m => m.id === id ? { ...m, data: newData } : m));
  };

  const getCurrentMeeting = () => meetings.find(m => m.id === currentMeetingId);

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {isSidebarOpen && (
            <div 
                className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
                onClick={() => setIsSidebarOpen(false)}
            />
        )}

      <Sidebar 
        meetings={meetings}
        onSelectMeeting={handleSelectMeeting}
        onNewMeeting={handleNewMeeting}
        onDeleteMeeting={handleDeleteMeeting}
        onClearAll={handleClearAllData}
        currentMeetingId={currentMeetingId}
        isOpen={isSidebarOpen}
      />

      <main className="flex-1 flex flex-col h-full w-full relative">
        {apiKeyMissing && (
          <div className="bg-amber-100 text-amber-800 px-4 py-2 text-sm text-center font-medium border-b border-amber-200 z-50">
            <AlertTriangle className="inline w-4 h-4 mr-2 -mt-0.5" />
            Deployment Config: API_KEY is missing. AI features will not work.
          </div>
        )}

        {/* Mobile Header */}
        <div className="md:hidden h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 z-10">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-600">
                <Menu />
            </button>
            <span className="font-bold text-lg">ScribeAI</span>
            <div className="w-8"></div> {/* Spacer */}
        </div>

        <div className="flex-1 overflow-hidden relative">
          {appState === AppState.IDLE || appState === AppState.PROCESSING ? (
            <Recorder 
              onRecordingComplete={handleRecordingComplete}
              isProcessing={appState === AppState.PROCESSING}
            />
          ) : appState === AppState.VIEWING && getCurrentMeeting() ? (
             <div className="h-full flex flex-col">
                <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between shadow-sm z-10 gap-4">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 group">
                             <input
                                value={getCurrentMeeting()?.title || ''}
                                onChange={(e) => handleUpdateMeetingTitle(getCurrentMeeting()!.id, e.target.value)}
                                className="text-xl font-bold text-gray-800 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:outline-none transition-colors w-full md:w-auto"
                                placeholder="Meeting Title"
                             />
                             <Pencil className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity hidden md:block" />
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            {new Date(getCurrentMeeting()?.date || '').toLocaleString()} • {Math.floor((getCurrentMeeting()?.durationSeconds || 0) / 60)}m {(getCurrentMeeting()?.durationSeconds || 0) % 60}s
                        </p>
                    </div>
                    <button 
                        onClick={handleNewMeeting}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium md:hidden self-start"
                    >
                        New Recording
                    </button>
                </header>
                <div className="flex-1 overflow-hidden">
                    <ResultsView 
                        data={getCurrentMeeting()!.data} 
                        onUpdateData={(newData) => handleUpdateMeetingData(getCurrentMeeting()!.id, newData)}
                    />
                </div>
             </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Something went wrong.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}