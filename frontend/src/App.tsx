import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { FileUp, Award, Target, Briefcase, Zap, MessageSquare, Send, Loader2, LogOut } from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [isUploading, setIsUploading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  // Mock Interview State
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([
    { role: 'ai', text: "Hello! I am your AI Recruiter. Based on your profile, I'll be asking you a few technical and behavioral questions today. Are you ready to begin?" }
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setIsAuthenticated(true);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAnalysisResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('targetRole', targetRole);

    try {
      const response = await fetch('http://localhost:8080/api/resume/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      
      // Parse the AI JSON string if it comes back as a string
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      setAnalysisResult(parsedData);
      setActiveTab('dashboard');
    } catch (error) {
      console.error('Error analyzing resume:', error);
      alert('Failed to analyze resume. Make sure the backend is running!');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg = { role: 'user', text: chatInput };
    const newChatLog = [...chatLog, userMsg];
    setChatLog(newChatLog);
    setChatInput('');

    try {
      const historyString = newChatLog.map(msg => `${msg.role === 'ai' ? 'AI Recruiter' : 'Candidate'}: ${msg.text}`).join('\n');
      
      const response = await fetch('http://localhost:8080/api/interview/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: targetRole,
          chatHistory: historyString,
          userMessage: chatInput
        }),
      });
      
      const data = await response.json();
      setChatLog([...newChatLog, { role: 'ai', text: data.response || "Sorry, I had trouble generating a response." }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setChatLog([...newChatLog, { role: 'ai', text: "Network error connecting to AI." }]);
    }
  };

  // ---------------- LOGIN SCREEN ----------------
  if (!isAuthenticated) {
    return (
      <div className="flex h-screen bg-slate-50 items-center justify-center font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-10 rounded-2xl shadow-xl w-full max-w-md border border-slate-100"
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary-100 text-primary-600 flex items-center justify-center rounded-full">
              <Zap size={32} />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">Welcome to HireMind AI</h2>
          <p className="text-center text-slate-500 mb-8">Sign in to access your intelligence dashboard.</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="Enter your username"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="••••••••"
                required
              />
            </div>
            <button type="submit" className="w-full bg-primary-600 text-white font-semibold py-3 rounded-lg hover:bg-primary-700 transition-colors mt-6 shadow-md shadow-blue-500/20">
              Sign In
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // ---------------- MAIN DASHBOARD ----------------
  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-200">
          <h1 className="text-2xl font-bold text-primary-600 flex items-center gap-2">
            <Zap className="text-primary-500" /> HireMind AI
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-primary-50 text-primary-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}>
            <Target size={20} /> Dashboard
          </button>
          <button onClick={() => setActiveTab('upload')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'upload' ? 'bg-primary-50 text-primary-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}>
            <FileUp size={20} /> Resume Upload
          </button>
          <button onClick={() => setActiveTab('interviews')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'interviews' ? 'bg-primary-50 text-primary-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}>
            <Briefcase size={20} /> Mock Interviews
          </button>
        </nav>
        <div className="p-4 border-t border-slate-200">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut size={20} /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <header className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-slate-800">Welcome back, {username}!</h2>
            <p className="text-slate-500 mt-1">Here is your professional intelligence dashboard.</p>
          </div>
          <div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold">
            {username.charAt(0).toUpperCase()}
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="dashboard-card col-span-1 flex flex-col items-center justify-center py-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><Award size={100} /></div>
              <h3 className="text-lg font-semibold text-slate-600 mb-2">Overall ATS Score</h3>
              <div className="text-6xl font-extrabold text-primary-600 mb-2">
                {analysisResult ? analysisResult.atsScore : 'N/A'}
                <span className="text-3xl text-slate-400">/100</span>
              </div>
              {analysisResult && (
                <p className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1 rounded-full mt-2">Analyzed recently</p>
              )}
            </div>

            <div className="dashboard-card col-span-2">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Skill Match Analysis vs Target Role</h3>
              <div className="h-64 w-full flex items-center justify-center bg-slate-50 rounded-lg border border-slate-100">
                {analysisResult && analysisResult.missingSkills ? (
                  <div className="w-full h-full p-4">
                    <p className="font-semibold text-slate-700 mb-2">Missing Skills to Learn:</p>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.missingSkills.map((skill: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">{skill}</span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400">Upload a resume to see skill analysis.</p>
                )}
              </div>
            </div>

            <div className="dashboard-card col-span-1 lg:col-span-3">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">AI Recommendations</h3>
              <div className="space-y-4">
                {analysisResult && analysisResult.improvementSuggestions ? (
                  analysisResult.improvementSuggestions.map((suggestion: string, i: number) => (
                    <div key={i} className="p-4 border border-blue-200 bg-blue-50 rounded-lg">
                      <h4 className="font-semibold text-blue-800 flex items-center gap-2">
                        <Target size={18} /> Suggestion {i + 1}
                      </h4>
                      <p className="text-blue-700 mt-1 text-sm">{suggestion}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg text-slate-500 text-center">
                    No recommendations yet. Please upload a resume first.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'upload' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="dashboard-card flex flex-col items-center justify-center py-20 border-dashed border-2 border-slate-300 bg-slate-50/50">
            <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mb-6 text-primary-500">
              <FileUp size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-700 mb-2">Upload your latest Resume</h2>
            <p className="text-slate-500 mb-6 max-w-md text-center">Drag and drop your PDF or DOCX resume here, or click to browse. We will automatically parse and analyze it against your target roles.</p>
            
            <div className="flex flex-col items-center gap-4 w-full max-w-sm">
              <input 
                type="text" 
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg text-center"
                placeholder="Target Role (e.g. Frontend Developer)"
              />
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".pdf,.doc,.docx"
              />
              {!file ? (
                <button onClick={() => fileInputRef.current?.click()} className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors shadow-lg shadow-blue-500/30 w-full">
                  Select File (.pdf, .docx)
                </button>
              ) : (
                <div className="flex flex-col w-full gap-2">
                  <div className="bg-white px-4 py-3 rounded border border-slate-200 flex justify-between items-center">
                    <span className="text-sm font-medium text-slate-700 truncate">{file.name}</span>
                    <button onClick={() => setFile(null)} className="text-slate-400 hover:text-red-500">✕</button>
                  </div>
                  <button onClick={handleUpload} disabled={isUploading} className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors shadow-lg shadow-green-500/30 w-full flex justify-center items-center gap-2">
                    {isUploading ? <><Loader2 className="animate-spin" size={20} /> Analyzing...</> : 'Analyze Resume'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'interviews' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="dashboard-card h-[600px] flex flex-col p-0 overflow-hidden">
            <div className="bg-primary-600 text-white p-4 flex items-center gap-3">
              <MessageSquare size={24} />
              <div>
                <h3 className="font-bold">AI Recruiter Simulation</h3>
                <p className="text-primary-100 text-sm">Target Role: {targetRole}</p>
              </div>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto bg-slate-50 flex flex-col gap-4">
              {chatLog.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-xl shadow-sm ${msg.role === 'user' ? 'bg-primary-600 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex gap-2">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type your answer here..."
                className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
              <button onClick={handleSendMessage} className="bg-primary-600 text-white p-3 rounded-lg hover:bg-primary-700 transition-colors">
                <Send size={24} />
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
