import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FileUp, Award, Target, Zap, MessageSquare, Send, Loader2, LogOut,
  AlertTriangle, CheckCircle, FileText, BarChart2
} from 'lucide-react';

// Firebase imports
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  sendPasswordResetEmail, 
  signOut, 
  onAuthStateChanged
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('home');
  
  // Login State
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  // Mock Interview State
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([
    { role: 'ai', text: "Hello! I am your AI Recruiter. Based on your profile, I'll be asking you a few technical and behavioral questions today. Are you ready to begin?" }
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check auth state on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Auth Handlers
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      setAuthError(error.message);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      setAuthError(error.message);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setAuthError('Please enter your email address first.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthSuccess('Password reset email sent! Check your inbox.');
      setAuthError('');
    } catch (error: any) {
      setAuthError(error.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAnalysisResult(null);
  };

  // App Handlers
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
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
    formData.append('targetRole', targetRole || 'General Professional');

    try {
      const response = await fetch('http://localhost:8080/api/resume/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      setAnalysisResult(parsedData);
      setActiveTab('report');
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
          targetRole: targetRole || 'General Professional',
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

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
        <Loader2 size={48} className="animate-spin text-blue-600" />
      </div>
    );
  }

  // ---------------- LOGIN SCREEN ----------------
  if (!currentUser) {
    return (
      <div className="flex min-h-screen font-sans bg-white">
        {/* Left Side - Visual/Branding */}
        <div className="hidden lg:flex w-1/2 relative bg-slate-900 overflow-hidden items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-900 to-slate-900 opacity-90 z-0"></div>
          {/* Decorative floating elements */}
          <motion.div 
            animate={{ y: [0, -20, 0] }} 
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-20 left-20 w-32 h-32 bg-blue-500 rounded-full mix-blend-multiply filter blur-2xl opacity-50 z-0"
          ></motion.div>
          <motion.div 
            animate={{ x: [0, 30, 0], y: [0, 20, 0] }} 
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-40 right-20 w-48 h-48 bg-purple-500 rounded-full mix-blend-multiply filter blur-2xl opacity-40 z-0"
          ></motion.div>
          
          <div className="relative z-10 p-12 text-white max-w-lg">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-white/20 p-3 rounded-xl backdrop-blur-md border border-white/10 shadow-lg">
                <FileText size={32} className="text-white" />
              </div>
              <span className="text-3xl font-extrabold tracking-tight">HireMind AI</span>
            </div>
            <h1 className="text-5xl font-bold mb-6 leading-tight">Master the ATS.<br/>Land the interview.</h1>
            <p className="text-lg text-blue-100/80 mb-8 leading-relaxed">
              Upload your resume, get scored by AI, and practice with our interactive virtual recruiter to secure your dream job.
            </p>
            <div className="flex gap-4 items-center">
              <div className="flex -space-x-4">
                <img className="w-10 h-10 rounded-full border-2 border-slate-900" src="https://i.pravatar.cc/100?img=1" alt="user" />
                <img className="w-10 h-10 rounded-full border-2 border-slate-900" src="https://i.pravatar.cc/100?img=2" alt="user" />
                <img className="w-10 h-10 rounded-full border-2 border-slate-900" src="https://i.pravatar.cc/100?img=3" alt="user" />
                <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-blue-600 flex items-center justify-center text-xs font-bold text-white">+2k</div>
              </div>
              <p className="text-sm font-medium text-blue-200">Professionals hired</p>
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-24 bg-[#f8fafc] relative">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <div className="lg:hidden flex items-center gap-2 mb-10 justify-center">
              <div className="bg-blue-600 p-2 rounded-lg">
                <FileText size={24} className="text-white" />
              </div>
              <span className="text-2xl font-extrabold text-slate-800">HireMind AI</span>
            </div>

            <div className="mb-10">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">
                {isSignUp ? "Create an account" : "Welcome back"}
              </h2>
              <p className="text-slate-500">
                {isSignUp ? "Start optimizing your resume today." : "Enter your details to access your dashboard."}
              </p>
            </div>

            {authError && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm flex gap-3 items-center">
                <AlertTriangle size={18} className="shrink-0" />
                {authError}
              </motion.div>
            )}
            {authSuccess && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-green-50 text-green-700 border border-green-200 rounded-xl text-sm flex gap-3 items-center">
                <CheckCircle size={18} className="shrink-0" />
                {authSuccess}
              </motion.div>
            )}
            
            <form onSubmit={handleAuthSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                  placeholder="name@company.com"
                  required
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-sm font-semibold text-slate-700">Password</label>
                  {!isSignUp && (
                    <button 
                      type="button" 
                      onClick={handleForgotPassword}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                  placeholder="••••••••"
                  required
                />
              </div>
              
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-[0.98]">
                {isSignUp ? 'Sign Up' : 'Sign In'}
              </button>
            </form>

            <div className="my-8 flex items-center">
              <div className="flex-1 border-t border-slate-300"></div>
              <span className="px-4 text-sm text-slate-400 font-bold tracking-wider">OR CONTINUE WITH</span>
              <div className="flex-1 border-t border-slate-300"></div>
            </div>

            <button 
              onClick={handleGoogleLogin}
              className="w-full bg-white border border-slate-300 text-slate-700 font-bold py-3.5 rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-3 shadow-sm active:scale-[0.98]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>

            <p className="text-center text-slate-600 mt-8 font-medium">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}
              <button 
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-blue-600 font-bold hover:text-blue-700 hover:underline ml-2 transition-colors"
              >
                {isSignUp ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  // ---------------- MAIN DASHBOARD ----------------
  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <FileText size={20} />
            </div>
            <span className="font-bold text-xl text-slate-800">MyCVCreator</span>
          </div>
          <nav className="hidden md:flex gap-8">
            <button onClick={() => setActiveTab('home')} className={`font-medium transition-colors ${activeTab === 'home' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-600 hover:text-slate-900'} h-16`}>ATS Checker</button>
            <button onClick={() => { setActiveTab('report'); if(!analysisResult) alert('Please upload a resume first.'); }} className={`font-medium transition-colors ${activeTab === 'report' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-600 hover:text-slate-900'} h-16`}>Scan Results</button>
            <button onClick={() => setActiveTab('interviews')} className={`font-medium transition-colors ${activeTab === 'interviews' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-600 hover:text-slate-900'} h-16`}>Interview Prep</button>
          </nav>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-slate-800">{currentUser.displayName || 'User'}</span>
              <span className="text-xs text-slate-500">{currentUser.email}</span>
            </div>
            {currentUser.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="w-10 h-10 rounded-full border border-slate-200" />
            ) : (
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm">
                {currentUser.email?.charAt(0).toUpperCase()}
              </div>
            )}
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-500 transition-colors ml-2" title="Log Out">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Landing / Upload Section */}
        {activeTab === 'home' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center">
            <div className="text-center max-w-3xl mb-10">
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">Free Resume ATS Score Checker</h1>
              <p className="text-lg text-slate-600 leading-relaxed">
                Upload your resume with drag and drop, compare it against a job description, and get a polished ATS-style analysis with scores, risks, keywords, and actionable rewrites.
              </p>
            </div>

            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
              <div 
                className="p-10 border-b border-slate-100 flex flex-col items-center justify-center text-center relative hover:bg-slate-50 transition-colors cursor-pointer"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => !isUploading && fileInputRef.current?.click()}
              >
                <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-6">
                  {isUploading ? <Loader2 size={40} className="animate-spin" /> : <FileUp size={40} />}
                </div>
                
                {file ? (
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-800">{file.name}</h3>
                    <p className="text-sm text-green-600 font-medium flex items-center justify-center gap-1"><CheckCircle size={16}/> Ready to analyze</p>
                  </div>
                ) : (
                  <>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Upload your resume</h3>
                    <p className="text-slate-500 mb-4">Drag and drop your PDF or DOCX file here, or click to browse.</p>
                    <button className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-sm">
                      Select File
                    </button>
                  </>
                )}
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept=".pdf,.doc,.docx"
                />
              </div>

              <div className="p-6 bg-slate-50">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Target Job Title (Optional)</label>
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="e.g. Senior Frontend Developer"
                    disabled={isUploading}
                  />
                  <button 
                    onClick={handleUpload} 
                    disabled={!file || isUploading} 
                    className={`px-8 py-3 rounded-lg font-semibold shadow-md transition-all flex items-center gap-2 ${file && !isUploading ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                  >
                    {isUploading ? 'Scanning...' : 'Scan Resume'}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 max-w-5xl">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-4"><Award size={24}/></div>
                <h4 className="font-bold text-slate-800 mb-2">Overall ATS Score</h4>
                <p className="text-sm text-slate-600">Get an instant grade indicating how well applicant tracking systems can read your resume.</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-lg flex items-center justify-center mb-4"><AlertTriangle size={24}/></div>
                <h4 className="font-bold text-slate-800 mb-2">Identify ATS Risks</h4>
                <p className="text-sm text-slate-600">Find formatting issues and missing contact details that might get you auto-rejected.</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center mb-4"><Zap size={24}/></div>
                <h4 className="font-bold text-slate-800 mb-2">Rewrite Suggestions</h4>
                <p className="text-sm text-slate-600">Receive smart keyword recommendations and ready-to-use rewrites tailored to your industry.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Scan Results Section */}
        {activeTab === 'report' && analysisResult && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold text-slate-800">ATS Scan Results</h2>
              <button onClick={() => setActiveTab('home')} className="text-blue-600 font-medium hover:underline">Start New Upload</button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Score Card */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center col-span-1">
                <h3 className="text-lg font-semibold text-slate-600 mb-6">Overall ATS Grade</h3>
                <div className="relative w-48 h-48 flex items-center justify-center mb-6">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-100" />
                    <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray="552.9" strokeDashoffset={552.9 - (552.9 * (analysisResult.atsScore || 0)) / 100} className={`${(analysisResult.atsScore || 0) > 75 ? 'text-green-500' : (analysisResult.atsScore || 0) > 50 ? 'text-yellow-500' : 'text-red-500'} transition-all duration-1000 ease-out`} />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-5xl font-extrabold text-slate-800">{analysisResult.grade || 'N/A'}</span>
                    <span className="text-slate-500 font-medium mt-1">{analysisResult.atsScore || 0}/100</span>
                  </div>
                </div>
                <p className="text-sm text-slate-500">Based on parsability, keyword relevance, and formatting.</p>
              </div>

              {/* Section Breakdown */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 col-span-1 lg:col-span-2">
                <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2"><BarChart2 className="text-blue-600"/> Section Breakdown</h3>
                <div className="space-y-6">
                  {analysisResult.sectionScores && Object.entries(analysisResult.sectionScores).map(([key, value]: any) => (
                    <div key={key}>
                      <div className="flex justify-between mb-2">
                        <span className="font-medium text-slate-700 capitalize">{key}</span>
                        <span className="font-bold text-slate-900">{value}/100</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5">
                        <div className={`h-2.5 rounded-full ${value > 80 ? 'bg-green-500' : value > 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${value}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Detailed Analysis Grids */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              
              {/* Risks */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-red-50 border-b border-red-100 p-4 flex items-center gap-3">
                  <AlertTriangle className="text-red-600" />
                  <h3 className="font-bold text-red-900">ATS Risks & Issues</h3>
                </div>
                <div className="p-6">
                  {analysisResult.atsRisks && analysisResult.atsRisks.length > 0 ? (
                    <ul className="space-y-3">
                      {analysisResult.atsRisks.map((risk: string, i: number) => (
                        <li key={i} className="flex gap-3 text-slate-700 items-start">
                          <span className="text-red-500 mt-0.5">•</span> <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-green-600 font-medium flex items-center gap-2"><CheckCircle size={18}/> No major ATS risks found!</p>
                  )}
                </div>
              </div>

              {/* Keywords */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-blue-50 border-b border-blue-100 p-4 flex items-center gap-3">
                  <Target className="text-blue-600" />
                  <h3 className="font-bold text-blue-900">Keyword Analysis</h3>
                </div>
                <div className="p-6 space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Missing Skills to Add</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.missingSkills && analysisResult.missingSkills.length > 0 ? analysisResult.missingSkills.map((skill: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-sm border border-slate-200">{skill}</span>
                      )) : <span className="text-slate-500 text-sm">No critical skills missing.</span>}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Strong Skills Found</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.strongSkills && analysisResult.strongSkills.length > 0 ? analysisResult.strongSkills.map((skill: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm">{skill}</span>
                      )) : <span className="text-slate-500 text-sm">None explicitly highlighted.</span>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rewrites */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-2">
                <div className="bg-purple-50 border-b border-purple-100 p-4 flex items-center gap-3">
                  <Zap className="text-purple-600" />
                  <h3 className="font-bold text-purple-900">AI Rewrite Suggestions</h3>
                </div>
                <div className="p-6 space-y-4">
                  {analysisResult.rewriteSuggestions && analysisResult.rewriteSuggestions.length > 0 ? (
                    analysisResult.rewriteSuggestions.map((suggestion: string, i: number) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-4">
                        <div className="bg-purple-100 text-purple-700 w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0">{i+1}</div>
                        <p className="text-slate-700 leading-relaxed">{suggestion}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500">Your phrasing is excellent, no major rewrites needed.</p>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {/* Interview Section */}
        {activeTab === 'interviews' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 h-[700px] flex flex-col overflow-hidden">
            <div className="bg-blue-600 text-white p-5 flex items-center gap-4">
              <div className="bg-white/20 p-2 rounded-lg">
                <MessageSquare size={24} />
              </div>
              <div>
                <h3 className="font-bold text-lg">AI Interview Simulator</h3>
                <p className="text-blue-100 text-sm opacity-90">Target Role: {targetRole || 'General Applicant'}</p>
              </div>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto bg-slate-50 flex flex-col gap-6">
              {chatLog.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'ai' && (
                    <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mr-3 mt-1 shadow-sm">
                      <Zap size={16} />
                    </div>
                  )}
                  <div className={`max-w-[80%] p-4 shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-700 rounded-2xl rounded-tl-sm leading-relaxed'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex gap-3">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type your response to the recruiter..."
                className="flex-1 px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
              <button onClick={handleSendMessage} className="bg-blue-600 text-white p-3.5 rounded-xl hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/20">
                <Send size={20} />
              </button>
            </div>
          </motion.div>
        )}

      </main>
    </div>
  );
}
