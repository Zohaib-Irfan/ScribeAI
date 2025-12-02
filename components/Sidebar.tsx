import React from 'react';
import { Plus, History, ChevronRight, FileText, Trash2, Settings, AlertCircle } from 'lucide-react';
import { SavedMeeting } from '../types';

interface SidebarProps {
  meetings: SavedMeeting[];
  onSelectMeeting: (meeting: SavedMeeting) => void;
  onNewMeeting: () => void;
  onDeleteMeeting: (e: React.MouseEvent, id: string) => void;
  onClearAll: () => void;
  currentMeetingId?: string;
  isOpen: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  meetings, 
  onSelectMeeting, 
  onNewMeeting, 
  onDeleteMeeting,
  onClearAll,
  currentMeetingId,
  isOpen
}) => {
  return (
    <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col shadow-xl md:shadow-none`}>
      <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-gray-900 tracking-tight">ScribeAI</span>
        </div>
      </div>

      <div className="p-4">
        <button
          onClick={onNewMeeting}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white py-3 px-4 rounded-xl font-medium transition-all shadow-md hover:shadow-lg transform active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" />
          New Meeting
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2 scrollbar-hide">
        <div className="px-2 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center">
          <span>Recent Meetings</span>
          <span className="bg-gray-100 text-gray-500 py-0.5 px-2 rounded-full text-[10px]">{meetings.length}</span>
        </div>
        
        {meetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400 border-2 border-dashed border-gray-100 rounded-xl mx-2">
            <History className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm font-medium">No history yet</p>
            <p className="text-xs text-gray-300 mt-1 text-center px-4">Record your first meeting to get started</p>
          </div>
        ) : (
          meetings.map((meeting) => (
            <div
              key={meeting.id}
              onClick={() => onSelectMeeting(meeting)}
              className={`group flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all border ${
                currentMeetingId === meeting.id
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                  : 'hover:bg-gray-50 text-gray-700 border-transparent hover:border-gray-100'
              }`}
            >
              <div className="flex flex-col overflow-hidden min-w-0">
                <span className="font-semibold truncate text-sm">{meeting.title}</span>
                <span className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                  {new Date(meeting.date).toLocaleDateString()}
                  <span>•</span>
                  {Math.floor(meeting.durationSeconds / 60)}m {meeting.durationSeconds % 60}s
                </span>
              </div>
              
              <div className="flex items-center gap-1">
                 <button 
                  onClick={(e) => onDeleteMeeting(e, meeting.id)}
                  className="p-1.5 hover:bg-red-100 text-gray-300 hover:text-red-500 rounded-md transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  title="Delete meeting"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <ChevronRight className={`w-4 h-4 text-gray-300 transition-transform ${currentMeetingId === meeting.id ? 'text-indigo-400 translate-x-0.5' : ''}`} />
              </div>
            </div>
          ))
        )}
      </div>
      
      <div className="p-4 border-t border-gray-100 bg-gray-50/50">
        <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-white border border-gray-100 shadow-sm mb-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-inner">
            JD
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-gray-800">John Doe</span>
            <span className="text-xs text-gray-500">Pro Plan</span>
          </div>
        </div>

        <button 
          onClick={onClearAll}
          className="w-full flex items-center justify-center gap-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 py-2 rounded-lg transition-colors"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          Reset App Data
        </button>
      </div>
    </div>
  );
};