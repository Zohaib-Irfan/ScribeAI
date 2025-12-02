import React, { useState, useEffect, useRef } from 'react';
import { MeetingData, ActionItem } from '../types';
import mermaid from 'mermaid';
import { 
  CheckCircle, 
  Mail, 
  List, 
  Copy, 
  Check, 
  Clock, 
  User,
  Layout,
  Send,
  ChevronRight,
  Sparkles,
  FileText,
  AtSign,
  Trash2,
  Plus,
  Printer,
  Eye,
  Edit3,
  Download
} from 'lucide-react';

interface ResultsViewProps {
  data: MeetingData;
  onUpdateData: (data: MeetingData) => void;
}

// Simple Markdown Parser for Read Mode
const MarkdownText: React.FC<{ content: string }> = ({ content }) => {
  const renderMarkdown = (text: string) => {
    if (!text) return '';
    
    // Very basic markdown parser to avoid heavy dependencies
    let html = text
      // Headers
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-6 mb-2 text-gray-800 font-serif">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-8 mb-4 text-gray-900 border-b border-gray-200 pb-2 font-serif">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mt-8 mb-6 text-gray-900 font-serif">$1</h1>')
      
      // Bold/Italic
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      
      // Lists
      .replace(/^\s*-\s+(.*$)/gim, '<li class="ml-4 list-disc mb-1">$1</li>')
      .replace(/^\s*\d+\.\s+(.*$)/gim, '<li class="ml-4 list-decimal mb-1">$1</li>')
      
      // Line breaks (only if not in a list to avoid double spacing)
      .replace(/([^>])\n/g, '$1<br/>');

    return { __html: html };
  };

  return <div className="text-gray-700 leading-relaxed text-base" dangerouslySetInnerHTML={renderMarkdown(content)} />;
};

// Sub-component for rendering Mermaid diagrams
const MermaidDiagram: React.FC<{ code: string }> = ({ code }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (!code) return;
    
    // Initialize mermaid
    mermaid.initialize({ 
        startOnLoad: false, 
        theme: 'neutral',
        fontFamily: 'Inter, sans-serif',
        securityLevel: 'loose'
    });
    
    const renderDiagram = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await mermaid.render(id, code);
        setSvg(svg);
        setError(false);
      } catch (e) {
        console.error("Mermaid render error:", e);
        setError(true);
      }
    };

    renderDiagram();
  }, [code]);

  if (error) return (
    <div className="bg-red-50 p-4 rounded-lg text-red-600 text-xs font-mono border border-red-100 overflow-auto no-print">
      <p className="font-bold mb-2">Diagram Error</p>
      <pre>{code}</pre>
    </div>
  );

  return (
    <div 
        ref={containerRef}
        className="flex justify-center my-6 p-6 bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto print:shadow-none print:border-0"
        dangerouslySetInnerHTML={{ __html: svg }} 
    />
  );
};

export const ResultsView: React.FC<ResultsViewProps> = ({ data, onUpdateData }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'tasks' | 'email' | 'report'>('summary');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [selectedEmailId, setSelectedEmailId] = useState<string>(data.emailDrafts[0]?.id || '');
  const [isEditingReport, setIsEditingReport] = useState(false);
  
  useEffect(() => {
    // Ensure we have a selected email if drafts exist
    if (!selectedEmailId && data.emailDrafts.length > 0) {
      setSelectedEmailId(data.emailDrafts[0].id);
    }
  }, [data.emailDrafts, selectedEmailId]);

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleDownloadMarkdown = () => {
    let mdContent = `# Meeting Report\nDate: ${new Date().toLocaleDateString()}\n\n`;
    
    mdContent += `## Executive Summary\n${data.summary}\n\n`;
    
    mdContent += `## Key Highlights\n`;
    data.keyPoints.forEach(p => mdContent += `- ${p}\n`);
    mdContent += `\n`;

    data.reportSections.forEach(section => {
        mdContent += `## ${section.title}\n\n`;
        if (section.type === 'mermaid') {
            mdContent += '```mermaid\n' + section.content + '\n```\n\n';
        } else {
            mdContent += `${section.content}\n\n`;
        }
    });

    const blob = new Blob([mdContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-report-${new Date().toISOString().slice(0,10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getActiveEmail = () => data.emailDrafts.find(e => e.id === selectedEmailId);

  // Email update handler
  const handleEmailUpdate = (field: 'to' | 'body', value: string) => {
      const updatedDrafts = data.emailDrafts.map(draft => 
          draft.id === selectedEmailId 
            ? { ...draft, [field === 'to' ? 'recipientEmailPlaceholder' : 'body']: value }
            : draft
      );
      onUpdateData({ ...data, emailDrafts: updatedDrafts });
  };

  const handleAddTask = () => {
      const newTask: ActionItem = {
          task: "New Task",
          assignee: "Unassigned",
          deadline: "TBD",
          priority: "Medium"
      };
      onUpdateData({ ...data, actionItems: [...data.actionItems, newTask] });
  };

  const handleRemoveTask = (index: number) => {
      const newTasks = [...data.actionItems];
      newTasks.splice(index, 1);
      onUpdateData({ ...data, actionItems: newTasks });
  };

  const handleTaskUpdate = (index: number, field: keyof ActionItem, value: string) => {
      const newTasks = [...data.actionItems];
      newTasks[index] = { ...newTasks[index], [field]: value };
      onUpdateData({ ...data, actionItems: newTasks });
  };

  const handleSendSimulate = () => {
    const email = getActiveEmail();
    if (!email?.recipientEmailPlaceholder || email.recipientEmailPlaceholder.includes('[')) {
      alert("Please enter a valid recipient email address.");
      return;
    }
    alert(`📧 Simulating Email Send...\n\nTo: ${email.recipientEmailPlaceholder}\nSubject: ${email.subject}\n\n${email.body.substring(0, 50)}...`);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50/50 overflow-hidden">
      {/* Navigation Tabs (Hidden when printing) */}
      <div className="flex border-b border-gray-200 bg-white sticky top-0 z-20 no-print">
        {[
          { id: 'summary', icon: List, label: 'Summary' },
          { id: 'report', icon: FileText, label: 'Full Report' },
          { id: 'tasks', icon: CheckCircle, label: 'Tasks', badge: data.actionItems.length },
          { id: 'email', icon: Mail, label: 'Smart Emails', badge: data.emailDrafts.length }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-4 px-2 md:px-6 text-sm font-medium flex items-center justify-center gap-2 transition-all relative ${
              activeTab === tab.id 
                ? 'text-indigo-600 bg-indigo-50/50' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'stroke-[2.5px]' : ''}`} />
            <span className="hidden md:inline">{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className={`text-xs py-0.5 px-2 rounded-full ${
                activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
              }`}>
                {tab.badge}
              </span>
            )}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600" />
            )}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-gray-100/50">
        <div className={`${activeTab === 'report' ? 'max-w-5xl' : 'max-w-4xl'} mx-auto`}>
          
          {/* SUMMARY TAB */}
          {activeTab === 'summary' && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 group">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Executive Summary</h3>
                </div>
                <textarea 
                    value={data.summary}
                    onChange={(e) => onUpdateData({...data, summary: e.target.value})}
                    className="w-full min-h-[120px] p-2 -ml-2 rounded-lg border border-transparent hover:border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-transparent focus:bg-white transition-all text-gray-700 leading-relaxed text-lg resize-y outline-none"
                />
              </div>

              <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Key Discussion Points</h3>
                <div className="grid gap-4">
                  {data.keyPoints.map((point, idx) => (
                    <div key={idx} className="flex gap-4 p-4 rounded-xl bg-gray-50 hover:bg-indigo-50/30 transition-colors items-start">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center mt-0.5">
                        <span className="text-sm font-bold text-indigo-600">{idx + 1}</span>
                      </div>
                      <textarea
                        value={point}
                        onChange={(e) => {
                            const newPoints = [...data.keyPoints];
                            newPoints[idx] = e.target.value;
                            onUpdateData({...data, keyPoints: newPoints});
                        }}
                        className="flex-1 bg-transparent border-b border-transparent hover:border-indigo-200 focus:border-indigo-500 focus:outline-none resize-none overflow-hidden h-auto text-gray-700 leading-relaxed pt-1"
                        rows={1}
                        onInput={(e) => {
                            (e.target as HTMLTextAreaElement).style.height = 'auto';
                            (e.target as HTMLTextAreaElement).style.height = (e.target as HTMLTextAreaElement).scrollHeight + 'px';
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FULL REPORT TAB (With Diagrams & Document View) */}
          {activeTab === 'report' && (
            <div className="animate-fade-in-up">
              {/* Toolbar */}
              <div className="flex items-center justify-between mb-6 no-print flex-wrap gap-4">
                  <div className="flex bg-white rounded-lg p-1 border border-gray-200 shadow-sm">
                      <button 
                        onClick={() => setIsEditingReport(false)}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${!isEditingReport ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-800'}`}
                      >
                          <Eye className="w-4 h-4" /> View Report
                      </button>
                      <button 
                        onClick={() => setIsEditingReport(true)}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${isEditingReport ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-800'}`}
                      >
                          <Edit3 className="w-4 h-4" /> Edit Content
                      </button>
                  </div>

                  <div className="flex gap-2">
                    <button 
                        onClick={handleDownloadMarkdown}
                        className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-gray-50 transition-colors shadow-sm"
                    >
                        <Download className="w-4 h-4" /> Download MD
                    </button>
                    <button 
                        onClick={handlePrintReport}
                        className="px-4 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-gray-900 transition-colors shadow-sm"
                    >
                        <Printer className="w-4 h-4" /> Export PDF
                    </button>
                  </div>
              </div>

              {/* Document Container */}
              <div 
                id="report-container"
                className={`bg-white shadow-xl mx-auto transition-all duration-300 ${isEditingReport ? 'p-8 rounded-xl border border-gray-200' : 'min-h-[297mm] p-12 md:p-16 max-w-[210mm] print:w-full print:max-w-none print:shadow-none'}`}
              >
                  {/* Report Header */}
                  <div className="border-b-2 border-gray-900 pb-8 mb-12">
                     <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-4xl font-bold text-gray-900 font-serif tracking-tight mb-2">Meeting Report</h1>
                            <p className="text-gray-500 text-lg">{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                        <div className="hidden print:block text-right">
                             <div className="text-2xl font-bold text-indigo-900">ScribeAI</div>
                             <div className="text-sm text-gray-400">Automated Minutes</div>
                        </div>
                     </div>
                  </div>

                  {/* Executive Summary Section (Always Included) */}
                  <section className="mb-10">
                      <h2 className="text-2xl font-bold text-gray-800 font-serif mb-4 flex items-center gap-3">
                          <span className="text-indigo-200 text-lg select-none">#</span> Executive Summary
                      </h2>
                      {isEditingReport ? (
                          <textarea
                              value={data.summary}
                              onChange={(e) => onUpdateData({...data, summary: e.target.value})}
                              className="w-full font-mono text-sm bg-white border border-gray-300 rounded p-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none h-32"
                          />
                      ) : (
                          <div className="text-gray-700 leading-relaxed text-base">
                              {data.summary}
                          </div>
                      )}
                  </section>

                   {/* Key Highlights Section (Always Included) */}
                   <section className="mb-10">
                      <h2 className="text-2xl font-bold text-gray-800 font-serif mb-4 flex items-center gap-3">
                          <span className="text-indigo-200 text-lg select-none">#</span> Key Highlights
                      </h2>
                      {isEditingReport ? (
                          <textarea
                              value={data.keyPoints.join('\n')}
                              onChange={(e) => onUpdateData({...data, keyPoints: e.target.value.split('\n')})}
                              className="w-full font-mono text-sm bg-white border border-gray-300 rounded p-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none h-48"
                              placeholder="One point per line"
                          />
                      ) : (
                          <ul className="list-disc pl-5 space-y-2 text-gray-700 leading-relaxed">
                              {data.keyPoints.map((point, i) => (
                                  <li key={i}>{point}</li>
                              ))}
                          </ul>
                      )}
                  </section>

                  {/* Dynamic Sections */}
                  {data.reportSections?.map((section, idx) => (
                    <section key={idx} className="mb-10 last:mb-0 break-inside-avoid-page">
                      {isEditingReport ? (
                        /* Edit Mode */
                         <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                             <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Section Title</label>
                             <input
                                value={section.title}
                                onChange={(e) => {
                                    const newSections = [...data.reportSections];
                                    newSections[idx] = { ...newSections[idx], title: e.target.value };
                                    onUpdateData({ ...data, reportSections: newSections });
                                }}
                                className="w-full text-xl font-bold text-gray-800 bg-white border border-gray-300 rounded px-3 py-2 mb-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                            
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                {section.type === 'mermaid' ? 'Mermaid Diagram Code' : 'Content (Markdown Supported)'}
                            </label>
                            
                            <textarea
                                value={section.content}
                                onChange={(e) => {
                                    const newSections = [...data.reportSections];
                                    newSections[idx] = { ...newSections[idx], content: e.target.value };
                                    onUpdateData({ ...data, reportSections: newSections });
                                }}
                                className={`w-full font-mono text-sm bg-white border border-gray-300 rounded p-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none ${section.type === 'mermaid' ? 'h-40' : 'h-64'}`}
                            />
                         </div>
                      ) : (
                        /* Read Mode */
                        <div>
                            {section.title && <h2 className="text-2xl font-bold text-gray-800 font-serif mb-4 flex items-center gap-3">
                                <span className="text-indigo-200 text-lg select-none">#</span> {section.title}
                            </h2>}
                            
                            {section.type === 'text' && <MarkdownText content={section.content} />}
                            {section.type === 'list' && <MarkdownText content={section.content} />}
                            
                            {section.type === 'mermaid' && (
                                <div className="my-6 break-inside-avoid">
                                    <MermaidDiagram code={section.content} />
                                    <p className="text-center text-sm text-gray-400 italic mt-2">Figure {idx + 1}: {section.title}</p>
                                </div>
                            )}
                        </div>
                      )}
                    </section>
                  ))}
                  
                  {/* Report Footer */}
                  <div className="mt-20 pt-8 border-t border-gray-100 flex justify-between text-xs text-gray-400">
                      <span>Generated by ScribeAI</span>
                      <span>Page 1 of 1</span>
                  </div>
              </div>
            </div>
          )}

          {/* TASKS TAB */}
          {activeTab === 'tasks' && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="flex justify-between items-center">
                 <h3 className="text-lg font-bold text-gray-800">Action Items</h3>
                 <div className="flex gap-2">
                     <button
                        onClick={handleAddTask}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                     >
                         <Plus className="w-4 h-4" /> Add Task
                     </button>
                    <button 
                        onClick={() => handleCopy(
                            data.actionItems.map(i => `[ ] ${i.task} (@${i.assignee})`).join('\n'), 
                            'tasks'
                        )}
                        className="flex items-center gap-2 text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                    >
                        {copiedSection === 'tasks' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        Copy List
                    </button>
                 </div>
              </div>

              {data.actionItems.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100 border-dashed">
                    <CheckCircle className="w-12 h-12 mb-3 opacity-20" />
                    <p>No action items detected. Add one manually!</p>
                 </div>
              ) : (
                  <div className="grid gap-4">
                  {data.actionItems.map((item, idx) => (
                      <div key={idx} className="group bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all hover:border-indigo-100 relative">
                        <button 
                            onClick={() => handleRemoveTask(idx)}
                            className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-red-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex-1 w-full">
                                <div className="flex items-center gap-2 mb-2">
                                    <select
                                        value={item.priority}
                                        onChange={(e) => handleTaskUpdate(idx, 'priority', e.target.value)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border bg-transparent cursor-pointer outline-none ${
                                            item.priority === 'High' ? 'text-red-600 border-red-100' : 
                                            item.priority === 'Medium' ? 'text-amber-600 border-amber-100' : 'text-emerald-600 border-emerald-100'
                                        }`}
                                    >
                                        <option value="High">High Priority</option>
                                        <option value="Medium">Medium Priority</option>
                                        <option value="Low">Low Priority</option>
                                    </select>
                                </div>
                                <input
                                    value={item.task}
                                    onChange={(e) => handleTaskUpdate(idx, 'task', e.target.value)}
                                    className="text-gray-900 font-medium text-lg leading-snug w-full border-b border-transparent hover:border-gray-200 focus:border-indigo-500 focus:outline-none bg-transparent"
                                />
                            </div>
                            
                            <div className="flex flex-col gap-2 md:border-l border-gray-100 md:pl-6 md:min-w-[200px]">
                                <div className="flex items-center gap-2 bg-gray-50 px-2 py-1.5 rounded-md">
                                    <User className="w-3.5 h-3.5 text-gray-400" />
                                    <input
                                        value={item.assignee}
                                        onChange={(e) => handleTaskUpdate(idx, 'assignee', e.target.value)}
                                        className="font-medium text-gray-700 text-sm bg-transparent outline-none w-full"
                                        placeholder="Assignee"
                                    />
                                </div>
                                <div className="flex items-center gap-2 px-2">
                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                    <input
                                        value={item.deadline}
                                        onChange={(e) => handleTaskUpdate(idx, 'deadline', e.target.value)}
                                        className="text-sm text-gray-500 bg-transparent outline-none w-full"
                                        placeholder="Deadline"
                                    />
                                </div>
                            </div>
                        </div>
                      </div>
                  ))}
                  </div>
              )}
            </div>
          )}

          {/* EMAIL TAB */}
          {activeTab === 'email' && (
            <div className="flex flex-col md:flex-row gap-6 h-[calc(100vh-140px)] animate-fade-in-up">
               {/* Email List (Sidebar for emails) */}
               <div className="w-full md:w-1/3 flex flex-col gap-3 overflow-y-auto pr-2 pb-20">
                  <h3 className="font-bold text-gray-700 mb-2 px-1">Detected Drafts</h3>
                  {data.emailDrafts.map((draft) => (
                      <button
                        key={draft.id}
                        onClick={() => setSelectedEmailId(draft.id)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                            selectedEmailId === draft.id 
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-[1.02]' 
                                : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                         <div className="flex items-center justify-between mb-1">
                            <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                                selectedEmailId === draft.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                            }`}>
                                {draft.type}
                            </span>
                            {selectedEmailId === draft.id && <ChevronRight className="w-4 h-4" />}
                         </div>
                         <div className="font-medium text-sm truncate mb-1">{draft.recipientName}</div>
                         <div className={`text-xs ${selectedEmailId === draft.id ? 'text-indigo-100' : 'text-gray-400'} truncate`}>
                             {draft.subject}
                         </div>
                      </button>
                  ))}
               </div>

               {/* Email Preview & Edit */}
               <div className="w-full md:w-2/3 bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col overflow-hidden ring-1 ring-gray-950/5">
                    {getActiveEmail() ? (
                        <>
                            <div className="p-6 border-b border-gray-100 bg-gray-50/30 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                                        <AtSign className="w-4 h-4" />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">To</label>
                                        <input 
                                            type="text" 
                                            className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                                            placeholder="enter.email@example.com"
                                            value={getActiveEmail()?.recipientEmailPlaceholder || ''}
                                            onChange={(e) => handleEmailUpdate('to', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="pl-11">
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Subject</label>
                                    <div className="font-medium text-gray-900 text-base">{getActiveEmail()?.subject}</div>
                                </div>
                            </div>
                            
                            <div className="flex-1 flex flex-col min-h-0">
                                <div className="px-6 pt-4">
                                    <p className="text-xs text-blue-600 bg-blue-50 border border-blue-100 px-3 py-2 rounded-lg flex items-start gap-2">
                                        <Sparkles className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                                        <span><strong>Context:</strong> {getActiveEmail()?.context}</span>
                                    </p>
                                </div>
                                
                                <textarea 
                                    className="flex-1 w-full p-6 resize-none focus:outline-none text-gray-800 leading-relaxed font-sans text-base bg-transparent"
                                    value={getActiveEmail()?.body || ''}
                                    onChange={(e) => handleEmailUpdate('body', e.target.value)}
                                    placeholder="Drafting email content..."
                                />
                            </div>

                            <div className="p-4 border-t border-gray-100 flex justify-between items-center bg-gray-50">
                                <button
                                    onClick={() => handleCopy(`${getActiveEmail()?.subject}\n\n${getActiveEmail()?.body}`, 'email')}
                                    className="text-gray-500 hover:text-gray-800 flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                                >
                                    {copiedSection === 'email' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                                    Copy Content
                                </button>
                                <button 
                                    onClick={handleSendSimulate}
                                    className={`px-6 py-2.5 rounded-xl font-medium shadow-sm transition-all flex items-center gap-2 ${
                                        getActiveEmail()?.recipientEmailPlaceholder && !getActiveEmail()?.recipientEmailPlaceholder.includes('[') 
                                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md' 
                                        : 'bg-indigo-600 opacity-50 cursor-not-allowed text-white'
                                    }`}
                                >
                                    <Send className="w-4 h-4" />
                                    Send Email
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                            <Mail className="w-12 h-12 mb-4 opacity-20" />
                            <p>Select an email draft from the left to view and edit.</p>
                        </div>
                    )}
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};