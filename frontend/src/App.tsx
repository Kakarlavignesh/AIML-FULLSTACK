import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileUp, Award, Target, Zap, MessageSquare, Send, Loader2, LogOut,
  AlertTriangle, CheckCircle, FileText, BarChart2, Plus, ChevronRight,
  TrendingUp, RefreshCw, BookOpen, Brain, Activity, History, Mic, MicOff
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
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('home');
  const [activeReportSubTab, setActiveReportSubTab] = useState('strengths');
  
  // Login State
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [scanTimer, setScanTimer] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  // Mock Interview State
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<any[]>([
    { role: 'ai', text: "Hello! I am your AI Interview Coach. Ask me anything about preparing for your interview, practicing mock questions, explaining concepts, or improving your answers!" }
  ]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Report-Based Mock Interview State
  const [reportChatInput, setReportChatInput] = useState('');
  const [reportChatLog, setReportChatLog] = useState<any[]>([
    { role: 'ai', text: "Hello! I have reviewed your resume. Are you ready to take the mock interview?" }
  ]);
  const [reportSessionId, setReportSessionId] = useState<number | null>(null);
  const [isReportChatLoading, setIsReportChatLoading] = useState(false);
  const [isReportListening, setIsReportListening] = useState(false);

  const recognitionRef = useRef<any>(null);
  const activeTabRef = useRef(activeTab);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        if (activeTabRef.current === 'report') {
          setIsReportListening(true);
        } else {
          setIsListening(true);
        }
      };

      rec.onend = () => {
        setIsReportListening(false);
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsReportListening(false);
        setIsListening(false);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (activeTabRef.current === 'report') {
          setReportChatInput(prev => prev + (prev ? ' ' : '') + transcript);
        } else {
          setChatInput(prev => prev + (prev ? ' ' : '') + transcript);
        }
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    const isCurrentlyListening = activeTabRef.current === 'report' ? isReportListening : isListening;

    if (isCurrentlyListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const reportMessagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollReportChatToBottom = () => {
    reportMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'interviews') {
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [chatLog, activeTab]);

  useEffect(() => {
    if (activeTab === 'report') {
      const timer = setTimeout(() => {
        scrollReportChatToBottom();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [reportChatLog, activeTab]);

  // Check auth state on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Timer for scanning UI
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isUploading) {
      setScanTimer(0);
      interval = setInterval(() => {
        setScanTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isUploading]);

  // Fetch Dashboard Stats and Data
  const fetchDashboardData = async (userEmail: string) => {
    try {
      const headers = { 'X-User-Email': userEmail };
      
      const resHistory = await fetch('http://localhost:8080/api/dashboard/history', { headers });
      if (resHistory.ok) {
        const data = await resHistory.json();
        setHistoryList(data);
      }

      const resSessions = await fetch('http://localhost:8080/api/interview/sessions', { headers });
      if (resSessions.ok) {
        const data = await resSessions.json();
        setSessionsList(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  useEffect(() => {
    if (currentUser?.email) {
      fetchDashboardData(currentUser.email);
    } else {
      setHistoryList([]);
      setSessionsList([]);
      setCurrentSessionId(null);
    }
  }, [currentUser]);

  // Computed dashboard statistics
  const totalScans = historyList.length;
  const averageScore = historyList.length > 0
    ? Math.round(historyList.reduce((sum, h) => sum + h.overallScore, 0) / historyList.length)
    : 0;
  const highestScore = historyList.length > 0
    ? Math.max(...historyList.map(h => h.overallScore))
    : 0;
  const totalSessions = sessionsList.length;

  const chartData = [...historyList]
    .reverse()
    .map(item => {
      const date = new Date(item.analyzedAt);
      return {
        date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: item.overallScore,
        role: item.targetRole
      };
    });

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
    setFile(null);
    setTargetRole('');
    setJobDescription('');
  };

  // App Handlers
  const validateAndSetFile = (selectedFile: File) => {
    const filename = selectedFile.name.toLowerCase();
    if (filename.endsWith('.pdf') || filename.endsWith('.docx') || filename.endsWith('.doc')) {
      setFile(selectedFile);
    } else {
      alert("Plzz upload in these 3 formats only: pdf, docx, doc");
    }
  };

  // App Handlers
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };


  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('targetRole', targetRole || 'General Professional');
    if (jobDescription.trim()) {
      formData.append('jobDescription', jobDescription);
    }

    try {
      const userEmail = currentUser?.email || 'guest@resumeiq.com';
      const response = await fetch('http://localhost:8080/api/resume/analyze', {
        method: 'POST',
        headers: { 'X-User-Email': userEmail },
        body: formData,
      });
      const data = await response.json();
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      
      if (parsedData.error) {
        alert("Backend Error: " + parsedData.error);
        setAnalysisResult(null);
      } else {
        setAnalysisResult(parsedData);
        setActiveTab('report');
        setActiveReportSubTab('strengths');
        fetchDashboardData(userEmail);
        initializeReportMockSession(targetRole);
      }
    } catch (error) {
      console.error('Error analyzing resume:', error);
      alert('Failed to analyze resume. Make sure the backend is running!');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    
    let sessionId = currentSessionId;
    const userMsgText = chatInput;
    setChatInput('');
    setIsChatLoading(true);
    
    // Optimistically update UI
    const userMsg = { role: 'user', text: userMsgText };
    setChatLog(prev => [...prev, userMsg]);

    try {
      const userEmail = currentUser?.email || 'guest@resumeiq.com';
      
      // If no active session, create it first
      if (!sessionId) {
        const sessionRes = await fetch('http://localhost:8080/api/interview/session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': userEmail
          },
          body: JSON.stringify({ targetRole: targetRole || 'General Professional' })
        });
        if (!sessionRes.ok) throw new Error("Failed to initialize session");
        const newSession = await sessionRes.json();
        sessionId = newSession.id;
        setCurrentSessionId(sessionId);
        fetchDashboardData(userEmail);
      }

      const chatRes = await fetch(`http://localhost:8080/api/interview/session/${sessionId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userMessage: userMsgText })
      });
      
      if (!chatRes.ok) throw new Error("Failed to get response from AI coach");
      const data = await chatRes.json();
      setChatLog(prev => [...prev, { role: 'ai', text: data.response || "Sorry, I had trouble generating a response." }]);
    } catch (error) {
      console.error('Error sending message:', error);
      setChatLog(prev => [...prev, { role: 'ai', text: "Network error connecting to AI recruiter." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const initializeReportMockSession = async (roleName?: string) => {
    try {
      const userEmail = currentUser?.email || 'guest@resumeiq.com';
      const finalRole = roleName || targetRole || 'General Professional';
      
      const sessionRes = await fetch('http://localhost:8080/api/interview/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Email': userEmail
        },
        body: JSON.stringify({ targetRole: finalRole })
      });
      if (sessionRes.ok) {
        const newSession = await sessionRes.json();
        setReportSessionId(newSession.id);
        setReportChatLog([
          { role: 'ai', text: "Hello! I have reviewed your resume. Are you ready to take the mock interview?" }
        ]);
        fetchDashboardData(userEmail);
      } else {
        console.error("Failed to initialize report mock session.");
      }
    } catch (error) {
      console.error("Error initializing report mock session:", error);
    }
  };

  const handleSendReportMessage = async () => {
    if (!reportChatInput.trim() || isReportChatLoading) return;
    
    let sessionId = reportSessionId;
    const userMsgText = reportChatInput;
    setReportChatInput('');
    setIsReportChatLoading(true);
    
    const userMsg = { role: 'user', text: userMsgText };
    setReportChatLog(prev => [...prev, userMsg]);

    try {
      const userEmail = currentUser?.email || 'guest@resumeiq.com';
      
      if (!sessionId) {
        const sessionRes = await fetch('http://localhost:8080/api/interview/session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Email': userEmail
          },
          body: JSON.stringify({ targetRole: targetRole || 'General Professional' })
        });
        if (!sessionRes.ok) throw new Error("Failed to initialize session");
        const newSession = await sessionRes.json();
        sessionId = newSession.id;
        setReportSessionId(sessionId);
      }

      const chatRes = await fetch(`http://localhost:8080/api/interview/session/${sessionId}/mock-evaluate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Email': userEmail
        },
        body: JSON.stringify({ userMessage: userMsgText })
      });
      
      if (!chatRes.ok) throw new Error("Failed to get response from AI recruiter");
      const data = await chatRes.json();
      setReportChatLog(prev => [...prev, { role: 'ai', text: data.response || "Sorry, I had trouble generating a response." }]);
    } catch (error) {
      console.error('Error sending report message:', error);
      setReportChatLog(prev => [...prev, { role: 'ai', text: "Network error connecting to AI recruiter." }]);
    } finally {
      setIsReportChatLoading(false);
    }
  };

  const startNewSession = async () => {
    const role = prompt("Enter target role for mock interview (e.g. Frontend Engineer):", targetRole || "General Professional");
    if (role === null) return; 
    
    try {
      const userEmail = currentUser?.email || 'guest@resumeiq.com';
      const sessionRes = await fetch('http://localhost:8080/api/interview/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Email': userEmail
        },
        body: JSON.stringify({ targetRole: role })
      });
      if (sessionRes.ok) {
        const newSession = await sessionRes.json();
        setCurrentSessionId(newSession.id);
        setChatLog([
          { role: 'ai', text: `Hello! I am your AI Interview Coach for the ${role} position. Ask me anything about preparing for your interview, practicing mock questions, explaining concepts, or improving your answers!` }
        ]);
        fetchDashboardData(userEmail);
        setActiveTab('interviews');
      } else {
        alert("Failed to create new mock session.");
      }
    } catch (error) {
      console.error("Error creating session:", error);
      alert("Error connecting to backend.");
    }
  };

  const loadSessionMessages = async (sessionId: number) => {
    try {
      const response = await fetch(`http://localhost:8080/api/interview/session/${sessionId}/messages`);
      if (response.ok) {
        const data = await response.json();
        const messages = data.map((m: any) => ({
          role: m.sender,
          text: m.messageText
        }));
        setChatLog(messages);
        setCurrentSessionId(sessionId);
        setActiveTab('interviews');
      } else {
        alert("Failed to load messages for this session.");
      }
    } catch (error) {
      console.error("Error loading session:", error);
      alert("Failed to load mock session due to network issue.");
    }
  };

  const handleViewPastReport = (report: any) => {
    try {
      const parsed = typeof report.rawAiResponse === 'string'
        ? JSON.parse(report.rawAiResponse)
        : report.rawAiResponse;
      setAnalysisResult(parsed);
      setTargetRole(report.targetRole || '');
      setActiveTab('report');
      setActiveReportSubTab('strengths');
      initializeReportMockSession(report.targetRole);
    } catch (error) {
      console.error("Failed to load report raw response:", error);
      alert("Error loading the report data.");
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

  const renderAiReportBubble = (text: string) => {
    let data: any = null;
    try {
      let cleaned = text.trim();
      if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7);
      if (cleaned.startsWith("```")) cleaned = cleaned.substring(3);
      if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length - 3);
      data = JSON.parse(cleaned.trim());
    } catch (e) {
      return <div className="whitespace-pre-line text-xs font-semibold leading-relaxed text-slate-700">{text}</div>;
    }

    if (!data || data.interviewScore === -1 || data.interviewScore === undefined) {
      return (
        <div className="whitespace-pre-line text-xs font-semibold leading-relaxed text-slate-800">
          {data?.nextQuestion || text}
        </div>
      );
    }

    return (
      <div className="w-full flex flex-col gap-3 bg-slate-50/50 p-3 rounded-lg border border-slate-100 shadow-sm text-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div>
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Interview Score</span>
            <div className="flex items-baseline gap-0.5 mt-0.5">
              <span className="text-xl font-black text-blue-600 leading-none">{data.interviewScore}</span>
              <span className="text-[10px] font-bold text-slate-500">/100</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Recommendation</span>
            <div className="mt-0.5">
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                data.hiringRecommendation?.toLowerCase().includes('strong') 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : data.hiringRecommendation?.toLowerCase().includes('no') 
                  ? 'bg-rose-100 text-rose-800' 
                  : 'bg-blue-100 text-blue-800'
              }`}>
                {data.hiringRecommendation || 'Evaluate'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] leading-tight">
          {[
            { label: "Communication", val: data.communication },
            { label: "Technical Knowledge", val: data.technicalKnowledge },
            { label: "Content Quality", val: data.contentQuality },
            { label: "Problem Solving", val: data.problemSolving },
            { label: "Resume Knowledge", val: data.resumeKnowledge },
            { label: "Confidence", val: data.confidence },
            { label: "Professionalism", val: data.professionalism }
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5 justify-center">
              <div className="flex justify-between font-bold text-slate-600">
                <span>{item.label}</span>
                <span>{item.val || 0}/10</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1">
                <div 
                  className="h-1 rounded-full bg-blue-500" 
                  style={{ width: `${(item.val || 0) * 10}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-200 pt-2 text-[11px] leading-normal font-medium">
          {data.feedback && (
            <div>
              <span className="font-extrabold text-slate-700 block">💡 AI Feedback:</span>
              <p className="text-slate-600">{data.feedback}</p>
            </div>
          )}
          {data.betterAnswer && (
            <div>
              <span className="font-extrabold text-slate-700 block">🏆 Better Answer:</span>
              <p className="text-slate-600 italic">"{data.betterAnswer}"</p>
            </div>
          )}
          {data.strengths && (
            <div>
              <span className="font-extrabold text-slate-700 block">✔️ Strengths:</span>
              <p className="text-slate-600">{data.strengths}</p>
            </div>
          )}
          {data.improvements && (
            <div>
              <span className="font-extrabold text-slate-700 block">⚠️ Areas of Improvement:</span>
              <p className="text-slate-600">{data.improvements}</p>
            </div>
          )}
        </div>

        {data.nextQuestion && (
          <div className="mt-1 bg-blue-50/50 p-2 rounded border border-blue-100/50 text-[11px]">
            <span className="font-extrabold text-blue-800 block">🎤 Next Question:</span>
            <p className="text-blue-950 font-bold leading-relaxed">{data.nextQuestion}</p>
          </div>
        )}
      </div>
    );
  };

  // ---------------- MAIN DASHBOARD (FIXED VIEWPORT) ----------------
  return (
    <div className="flex h-screen w-screen bg-[#f8fafc] text-slate-900 font-sans flex-col overflow-hidden">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 h-16 flex-none z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-2 rounded-lg shadow-sm">
              <Brain size={20} className="animate-pulse" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-800 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">HireMind AI</span>
          </div>
          <nav className="hidden md:flex gap-1 h-full items-center">
            <button 
              onClick={() => setActiveTab('home')} 
              className={`font-semibold px-4 py-2 rounded-lg text-sm transition-all duration-200 ${activeTab === 'home' ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              ATS Checker
            </button>
            <button 
              onClick={() => { 
                if(!analysisResult) {
                  alert('Please analyze a resume first or select an old scan from the Dashboard.');
                } else {
                  setActiveTab('report');
                }
              }} 
              className={`font-semibold px-4 py-2 rounded-lg text-sm transition-all duration-200 ${activeTab === 'report' ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              Scan Results
            </button>
            <button 
              onClick={() => setActiveTab('interviews')} 
              className={`font-semibold px-4 py-2 rounded-lg text-sm transition-all duration-200 ${activeTab === 'interviews' ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              Interview Prep
            </button>
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className={`font-semibold px-4 py-2 rounded-lg text-sm transition-all duration-200 ${activeTab === 'dashboard' ? 'text-blue-600 bg-blue-50/80' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              Dashboard
            </button>
          </nav>
          
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-slate-800">{currentUser.displayName || 'User'}</span>
              <span className="text-xs text-slate-500 font-medium">{currentUser.email}</span>
            </div>
            {currentUser.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="w-9 h-9 rounded-full border border-slate-200 shadow-sm" />
            ) : (
              <div className="w-9 h-9 bg-gradient-to-tr from-blue-500 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
                {currentUser.email?.charAt(0).toUpperCase()}
              </div>
            )}
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-500 transition-colors p-2 hover:bg-slate-100 rounded-lg" title="Log Out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 overflow-hidden flex flex-col min-h-0">
        
        {/* ==================== 1. ATS Checker Overhaul ==================== */}
        {activeTab === 'home' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col justify-center max-w-5xl mx-auto w-full overflow-y-auto no-scrollbar py-4"
          >
            <div className="text-center mb-8 shrink-0">
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
                AI-Powered <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Resume ATS Scanner</span>
              </h1>
              <p className="text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Check parser readiness, benchmark key competencies, identify technical vulnerabilities, and optimize sections dynamically using next-gen model validation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
              {/* Left Column: Upload Resume */}
              <div className="md:col-span-6 flex flex-col">
                <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col p-6 overflow-hidden">
                  <h3 className="font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> 1. Select Resume Document
                  </h3>
                  <div 
                    className="flex-1 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center p-8 text-center hover:bg-slate-50/50 hover:border-blue-500 transition-all duration-300 cursor-pointer relative"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleFileDrop}
                    onClick={() => !isUploading && fileInputRef.current?.click()}
                  >
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4 shadow-inner">
                      {isUploading ? <Loader2 size={32} className="animate-spin text-blue-600" /> : <FileUp size={32} />}
                    </div>
                    
                    {file ? (
                      <div className="space-y-3 z-20" onClick={(e) => e.stopPropagation()}>
                        <h4 className="font-bold text-slate-800 text-base max-w-[280px] truncate mx-auto">{file.name}</h4>
                        <p className="text-xs text-green-600 font-semibold flex items-center justify-center gap-1">
                          <CheckCircle size={14}/> Loaded Successfully
                        </p>
                        <button 
                          onClick={() => {
                            setFile(null);
                            setTargetRole('');
                            setJobDescription('');
                          }}
                          className="mt-2 text-rose-500 hover:text-rose-600 font-bold text-xs bg-rose-50 hover:bg-rose-100/80 px-3.5 py-1.5 rounded-lg transition-all"
                        >
                          Clear & Reset
                        </button>
                      </div>
                    ) : (

                      <>
                        <h4 className="font-bold text-slate-800 text-sm mb-1">Drag & Drop Resume</h4>
                        <p className="text-xs text-slate-500 mb-4">Accepts PDF, DOCX, or DOC formats</p>
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold text-xs shadow-sm transition-all duration-200">
                          Browse File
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
                </div>
              </div>

              {/* Right Column: Job details */}
              <div className="md:col-span-6 flex flex-col">
                <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span> 2. Job Target Profile
                    </h3>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Target Job Title</label>
                      <input 
                        type="text" 
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all text-sm font-medium"
                        placeholder="e.g. Senior Frontend Developer"
                        disabled={isUploading}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Job Description / Requirements (Highly Recommended)</label>
                      <textarea 
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        rows={4}
                        className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all text-sm resize-none"
                        placeholder="Paste the target job description or core skill requirements here to get highly customized keyword match insights..."
                        disabled={isUploading}
                      />
                    </div>
                  </div>

                  <button 
                    onClick={handleUpload} 
                    disabled={!file || isUploading} 
                    className={`w-full mt-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all duration-300 flex items-center justify-center gap-2 ${file && !isUploading ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white hover:shadow-lg hover:shadow-indigo-500/10 active:scale-[0.99]' : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'}`}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Analyzing Core Vectors... (Est: {Math.max(15 - scanTimer, 0)}s)</span>
                      </>
                    ) : (
                      <>
                        <Zap size={16} />
                        <span>Initiate ATS Analysis</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom feature cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 shrink-0">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0"><Award size={20}/></div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Dual-Pass Radial Grades</h4>
                  <p className="text-[11px] text-slate-500 leading-snug">Calculates general readability plus custom criteria matching.</p>
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 bg-red-50 text-red-600 rounded-lg flex items-center justify-center shrink-0"><AlertTriangle size={20}/></div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Vulnerability Detection</h4>
                  <p className="text-[11px] text-slate-500 leading-snug">Highlights parsing flaws, layouts, and formatting problems.</p>
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 bg-green-50 text-green-600 rounded-lg flex items-center justify-center shrink-0"><Zap size={20}/></div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-0.5">Direct AI Synthesized Rewrites</h4>
                  <p className="text-[11px] text-slate-500 leading-snug">Get customized inline phrasing adjustments for high impact.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== 2. Scan Results Overhaul ==================== */}
        {activeTab === 'report' && analysisResult && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col min-h-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-none">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">ATS Assessment Analytics</h2>
                <p className="text-xs text-slate-500 font-medium">Target Title: <span className="text-slate-700 font-semibold">{targetRole || "General Professional"}</span></p>
              </div>
              <button 
                onClick={() => setActiveTab('home')} 
                className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg transition-all duration-200 flex items-center gap-1.5"
              >
                <Plus size={14}/> Analyze New Resume
              </button>
            </div>

            {/* Two-column Layout: Left (ATS Report) and Right (Mock Interview) */}
            <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0 overflow-hidden">
              
              {/* Left Column: ATS Report Content (Scrollable) */}
              <div className="flex-1 lg:w-[60%] overflow-y-auto pr-1 py-4 space-y-6 no-scrollbar">
                
                {/* Top Row: Overall Radial score + Sections */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  
                  {/* Overall Score Circle */}
                  <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Overall ATS Rating</h3>
                    <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100" />
                        <circle 
                          cx="80" 
                          cy="80" 
                          r="70" 
                          stroke="currentColor" 
                          strokeWidth="8" 
                          fill="transparent" 
                          strokeDasharray="439.8" 
                          strokeDashoffset={439.8 - (439.8 * (analysisResult.overallScore || analysisResult.atsScore || 0)) / 100} 
                          className={`${(analysisResult.overallScore || analysisResult.atsScore || 0) >= 75 ? 'text-emerald-500' : (analysisResult.overallScore || analysisResult.atsScore || 0) >= 55 ? 'text-amber-500' : 'text-rose-500'} transition-all duration-1000 ease-out`} 
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-4xl font-black text-slate-800 tracking-tight">{analysisResult.grade || 'B'}</span>
                        <span className="text-[11px] text-slate-500 font-bold mt-0.5">SCORE: {analysisResult.overallScore || analysisResult.atsScore || 0}/100</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed px-4">
                      Rating computed against compliance criteria including keyword match vector and header layouts.
                    </p>
                  </div>

                  {/* Section Scores Grid */}
                  <div className="lg:col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
                    <h3 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-2">
                      <BarChart2 size={18} className="text-blue-600"/> Structural Analysis Breakdown
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 flex-1 justify-center">
                      {Object.entries({
                        "Contact Info": analysisResult.sectionScores?.contactInfo ?? 70,
                        "Education Details": analysisResult.sectionScores?.education ?? 70,
                        "Skills Competency": analysisResult.sectionScores?.skills ?? 70,
                        "Project Portfolios": analysisResult.sectionScores?.projects ?? 70,
                        "Professional Experience": analysisResult.sectionScores?.experience ?? 70,
                        "Certifications": analysisResult.sectionScores?.certifications ?? 70,
                        "Formatting / Alignment": analysisResult.sectionScores?.formatting ?? 70,
                        "ATS Compatibility": analysisResult.sectionScores?.atsCompatibility ?? 70,
                      }).map(([key, value]) => (
                        <div key={key} className="flex flex-col justify-center">
                          <div className="flex justify-between mb-1.5">
                            <span className="text-xs font-semibold text-slate-600 capitalize">{key}</span>
                            <span className="text-xs font-bold text-slate-800">{value}/100</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-1000 ${value >= 80 ? 'bg-emerald-500' : value >= 55 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                              style={{ width: `${value}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Tabbed Insight Panels */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  {/* Secondary navigation header */}
                  <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 flex-wrap gap-1">
                    {[
                      { id: 'strengths', label: 'Strengths Insights', icon: Award },
                      { id: 'keywords', label: 'Keyword Match', icon: Target },
                      { id: 'improvements', label: 'Improvements', icon: AlertTriangle },
                      { id: 'rewrites', label: 'Phrasing Rewrites', icon: Zap },
                      { id: 'prep', label: 'Interview readiness', icon: BookOpen },
                    ].map((subtab) => {
                      const Icon = subtab.icon;
                      return (
                        <button
                          key={subtab.id}
                          onClick={() => setActiveReportSubTab(subtab.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${activeReportSubTab === subtab.id ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
                        >
                          <Icon size={14}/> {subtab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Sub Tab Contents */}
                  <div className="p-6 min-h-[220px]">
                    <AnimatePresence mode="wait">
                      
                      {/* Sub Tab: Strengths */}
                      {activeReportSubTab === 'strengths' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, y: -5 }}
                          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                        >
                          {[
                            { title: "💡 Technical Vector", text: analysisResult.strengths?.technical || "Focuses on core engineering capabilities and tool stack." },
                            { title: "📁 Project Highlight", text: analysisResult.strengths?.project || "Highlights project implementation, key libraries and business outcomes." },
                            { title: "🗣️ Professional Persona", text: analysisResult.strengths?.communication || "Features collaboration, status updates and technical writeups." },
                            { title: "👑 Leadership Competency", text: analysisResult.strengths?.leadership || "Demonstrates ownership, mentoring, and standard development processes." },
                          ].map((str, index) => (
                            <div key={index} className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col justify-between">
                              <h4 className="font-bold text-xs text-slate-800 mb-2">{str.title}</h4>
                              <p className="text-xs text-slate-600 leading-relaxed font-medium">{str.text}</p>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {/* Sub Tab: Keyword Match */}
                      {activeReportSubTab === 'keywords' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-6"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-bold text-sm text-slate-800">Job Description Keyword Comparison</h4>
                            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                              SKILL MATCH: {analysisResult.keywordAnalysis?.skillMatchPercentage || 0}%
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                              <h5 className="text-[10px] font-bold uppercase tracking-wider text-rose-500 mb-3">Missing Critical Keywords</h5>
                              <div className="flex flex-wrap gap-1.5">
                                {analysisResult.keywordAnalysis?.missingSkills && analysisResult.keywordAnalysis.missingSkills.length > 0 ? (
                                  analysisResult.keywordAnalysis.missingSkills.map((sk: string, i: number) => (
                                    <span key={i} className="px-2 py-1 bg-rose-50 text-rose-600 rounded-md text-xs border border-rose-100 font-semibold">{sk}</span>
                                  ))
                                ) : (
                                  <span className="text-xs text-slate-500">No critical skills detected as missing. Excellent alignment!</span>
                                )}
                              </div>
                            </div>
                            <div>
                              <h5 className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 mb-3">Matched Core Keywords</h5>
                              <div className="flex flex-wrap gap-1.5">
                                {analysisResult.keywordAnalysis?.matchedSkills && analysisResult.keywordAnalysis.matchedSkills.length > 0 ? (
                                  analysisResult.keywordAnalysis.matchedSkills.map((sk: string, i: number) => (
                                    <span key={i} className="px-2 py-1 bg-emerald-50/50 text-emerald-700 rounded-md text-xs border border-emerald-100 font-semibold">{sk}</span>
                                  ))
                                ) : (
                                  <span className="text-xs text-slate-500">None detected. Consider pasting raw Job Description on checking.</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* Sub Tab: Improvements */}
                      {activeReportSubTab === 'improvements' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4"
                        >
                          {[
                            { list: analysisResult.improvements?.highPriority || [], title: "High Priority Issues", badge: "bg-rose-50 text-rose-600 border-rose-100" },
                            { list: analysisResult.improvements?.mediumPriority || [], title: "Medium Priority Areas", badge: "bg-amber-50 text-amber-600 border-amber-100" },
                            { list: analysisResult.improvements?.lowPriority || [], title: "Minor Enhancement Points", badge: "bg-slate-50 text-slate-600 border-slate-200" },
                          ].map((category, idx) => (
                            <div key={idx} className="space-y-2">
                              <h5 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 text-[9px] rounded-md border font-extrabold ${category.badge}`}>{category.title}</span>
                              </h5>
                              {category.list.length > 0 ? (
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-4">
                                  {category.list.map((item: string, i: number) => (
                                    <li key={i} className="text-xs text-slate-600 list-disc font-medium leading-relaxed">{item}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-xs text-slate-400 pl-4">None flagged.</p>
                              )}
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {/* Sub Tab: Rewrites */}
                      {activeReportSubTab === 'rewrites' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-3"
                        >
                          <h4 className="font-bold text-xs text-slate-800 border-b border-slate-100 pb-2">Impact-Oriented Sentence Rewrites</h4>
                          {analysisResult.rewriteSuggestions && analysisResult.rewriteSuggestions.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {analysisResult.rewriteSuggestions.map((sug: string, i: number) => (
                                <div key={i} className="p-3 bg-indigo-50/20 rounded-xl border border-indigo-100/50 flex gap-3">
                                  <span className="bg-indigo-100 text-indigo-700 w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs shrink-0">{i+1}</span>
                                  <p className="text-xs text-slate-700 leading-relaxed font-medium">{sug}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Your resume uses strong action verbs and quantified achievements. No rewrites needed.</p>
                          )}
                        </motion.div>
                      )}

                      {/* Sub Tab: Interview Readiness */}
                      {activeReportSubTab === 'prep' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <h4 className="font-bold text-sm text-slate-800">Interview Simulation Parameters</h4>
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                                READINESS: {analysisResult.interviewPrep?.readinessScore || 70}%
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                              <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Recommended Study Topics</h5>
                              <ul className="space-y-1.5 pl-4 list-decimal text-xs text-slate-600 font-medium">
                                {analysisResult.interviewPrep?.recommendedLearning && analysisResult.interviewPrep.recommendedLearning.length > 0 ? (
                                  analysisResult.interviewPrep.recommendedLearning.map((topic: string, i: number) => (
                                    <li key={i}>{topic}</li>
                                  ))
                                ) : (
                                  <li>System design fundamentals</li>
                                )}
                              </ul>
                            </div>
                            <div>
                              <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Core Anticipated Questions</h5>
                              <ul className="space-y-1.5 text-xs text-slate-600 font-medium">
                                {analysisResult.interviewPrep?.suggestedQuestions && analysisResult.interviewPrep.suggestedQuestions.length > 0 ? (
                                  analysisResult.interviewPrep.suggestedQuestions.map((q: string, i: number) => (
                                    <li key={i} className="flex gap-2 items-start bg-slate-50 p-2 rounded-lg border border-slate-100">
                                      <span className="text-indigo-500">❓</span> <span>{q}</span>
                                    </li>
                                  ))
                                ) : (
                                  <li>Describe a challenging technical project outcome.</li>
                                )}
                              </ul>
                            </div>
                          </div>
                        </motion.div>
                      )}

                    </AnimatePresence>
                  </div>
                </div>

              </div>

              {/* Right Column: Live Mock Interview Chatbot (40% width) */}
              <div className="w-full lg:w-[40%] flex flex-col border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white min-h-0 flex-none lg:flex">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3.5 flex items-center justify-between flex-none">
                  <div className="flex items-center gap-2">
                    <div className="bg-white/20 p-1.5 rounded-lg backdrop-blur-sm">
                      <Brain size={16} />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-xs leading-none">Mock Interview Bot</h3>
                      <span className="text-[9px] text-indigo-100 font-semibold opacity-95">Based on Resume</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => initializeReportMockSession(targetRole)} 
                    className="text-[10px] font-extrabold bg-white/25 hover:bg-white/35 text-white px-2 py-1 rounded transition-all flex items-center gap-0.5 border border-white/10"
                    title="Restart mock interview session"
                  >
                    <RefreshCw size={10}/> Reset
                  </button>
                </div>
                
                {/* Messages Area (WhatsApp style, cream background, scrollable) */}
                <div 
                  className="flex-1 p-3 overflow-y-auto bg-[#efeae2] flex flex-col gap-3 no-scrollbar min-h-0"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {reportChatLog.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} items-start`}>
                      {msg.role === 'ai' && (
                        <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mr-1.5 shadow-inner">
                          <Brain size={12} className="animate-pulse" />
                        </div>
                      )}
                      <div className={`max-w-[85%] px-3 py-2 rounded-xl shadow-sm text-xs leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-[#d9fdd3] text-[#111b21] rounded-tr-none border border-[#c4eab6]' 
                          : 'bg-white text-[#111b21] rounded-tl-none border border-slate-100 font-medium w-full'
                      }`}>
                        {msg.role === 'ai' ? renderAiReportBubble(msg.text) : msg.text}
                      </div>
                    </div>
                  ))}
                  {isReportChatLoading && (
                    <div className="flex justify-start items-center">
                      <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mr-1.5 shadow-inner">
                        <Brain size={12} className="animate-pulse" />
                      </div>
                      <div className="bg-white px-3.5 py-2 rounded-xl shadow-sm border border-slate-100 rounded-tl-none flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      </div>
                    </div>
                  )}
                  <div ref={reportMessagesEndRef} />
                </div>

                {/* Input Bar */}
                <div className="p-2 bg-white border-t border-slate-200 flex gap-1.5 flex-none items-center">
                  <input 
                    type="text" 
                    value={reportChatInput}
                    onChange={(e) => setReportChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendReportMessage()}
                    placeholder={isReportChatLoading ? "Evaluating response..." : isReportListening ? "Listening... Speak now..." : "Speak or reply here..."}
                    disabled={isReportChatLoading}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium disabled:opacity-75 disabled:cursor-not-allowed"
                  />
                  <button 
                    onClick={toggleListening}
                    disabled={isReportChatLoading}
                    className={`p-2 rounded-xl transition-all duration-200 shrink-0 border ${isReportListening ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    title={isReportListening ? "Stop listening" : "Start voice input"}
                  >
                    {isReportListening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                  <button 
                    onClick={handleSendReportMessage} 
                    disabled={isReportChatLoading}
                    className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/10 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isReportChatLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== 3. Mock Interview Section ==================== */}
        {activeTab === 'interviews' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col min-h-0 max-w-4xl mx-auto w-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 flex items-center justify-between flex-none">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base leading-none">AI Coach Chatroom</h3>
                  <span className="text-[10px] text-indigo-100 font-semibold opacity-95">ROLE TARGET: {targetRole || 'General Professional'}</span>
                </div>
              </div>
              <button 
                onClick={startNewSession} 
                className="text-xs font-bold bg-white/25 hover:bg-white/35 text-white px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 border border-white/10"
              >
                <Plus size={14}/> Start New Session
              </button>
            </div>
            
            {/* Messages Area (WhatsApp style, hides scrollbar, handles scrolling) */}
            <div 
              className="flex-1 p-4 overflow-y-auto bg-[#efeae2] flex flex-col gap-4 no-scrollbar min-h-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {chatLog.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} items-start`}>
                  {msg.role === 'ai' && (
                    <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mr-2 shadow-inner">
                      <Zap size={14} className="fill-blue-50" />
                    </div>
                  )}
                  <div className={`max-w-[70%] px-3.5 py-2 rounded-xl shadow-sm text-xs leading-relaxed whitespace-pre-line ${msg.role === 'user' ? 'bg-[#d9fdd3] text-[#111b21] rounded-tr-none border border-[#c4eab6]' : 'bg-white text-[#111b21] rounded-tl-none border border-slate-100 font-medium'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start items-center">
                  <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0 mr-2 shadow-inner">
                    <Zap size={14} className="fill-blue-50" />
                  </div>
                  <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100 rounded-tl-none flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 bg-white border-t border-slate-200 flex gap-2 flex-none items-center">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={isChatLoading ? "AI Coach is typing..." : isListening ? "Listening... Speak now..." : "Ask coach anything or reply here..."}
                disabled={isChatLoading}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium disabled:opacity-75 disabled:cursor-not-allowed"
              />
              <button 
                onClick={toggleListening}
                disabled={isChatLoading}
                className={`p-2.5 rounded-xl transition-all duration-200 shrink-0 border ${isListening ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'} disabled:opacity-50 disabled:cursor-not-allowed`}
                title={isListening ? "Stop listening" : "Start voice input"}
              >
                {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
              <button 
                onClick={handleSendMessage} 
                disabled={isChatLoading}
                className="bg-blue-600 text-white p-2.5 rounded-xl hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/10 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isChatLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>


          </motion.div>
        )}

        {/* ==================== 4. Dashboard Tab Overhaul ==================== */}
        {activeTab === 'dashboard' && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col min-h-0 space-y-6"
          >
            {/* Top row metrics cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 flex-none">
              {[
                { title: "Total Scans", value: totalScans, icon: History, color: "text-blue-600 bg-blue-50" },
                { title: "Avg Score", value: `${averageScore}/100`, icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
                { title: "Highest Score", value: `${highestScore}/100`, icon: Award, color: "text-amber-600 bg-amber-50" },
                { title: "Prep Sessions", value: totalSessions, icon: Activity, color: "text-indigo-600 bg-indigo-50" }
              ].map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${stat.color}`}>
                      <Icon size={20}/>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{stat.title}</p>
                      <h4 className="text-lg font-black text-slate-800 mt-0.5 leading-none">{stat.value}</h4>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Split layout: Score trend and histories */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
              
              {/* Left Column: Recharts Score Trend + Past Resumes Table */}
              <div className="lg:col-span-8 flex flex-col space-y-6 min-h-0">
                
                {/* Score Trend Chart */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col flex-none">
                  <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-1.5">
                    <TrendingUp size={16} className="text-emerald-500" /> ATS Benchmarks Over Time
                  </h3>
                  <div className="h-36 w-full">
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} domain={[0, 100]} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '10px' }}
                            labelClassName="font-extrabold"
                          />
                          <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorScore)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                        No history data to render chart. Run a scan to initiate.
                      </div>
                    )}
                  </div>
                </div>

                {/* Past Resumes List */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
                  <h3 className="font-bold text-slate-800 text-sm p-4 border-b border-slate-100 flex-none flex items-center gap-1.5">
                    <History size={16} className="text-blue-500" /> Assessment Archives
                  </h3>
                  <div className="flex-1 overflow-y-auto pr-1 no-scrollbar min-h-0">
                    {historyList.length > 0 ? (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-500 bg-slate-50/50 uppercase tracking-wider sticky top-0 z-10">
                            <th className="py-2.5 px-4">Filename</th>
                            <th className="py-2.5 px-4">Target Role</th>
                            <th className="py-2.5 px-4 text-center">Score</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-600">
                          {historyList.map((rep) => (
                            <tr key={rep.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3 px-4 font-bold text-slate-800 max-w-[150px] truncate">{rep.filename}</td>
                              <td className="py-3 px-4 truncate max-w-[180px]">{rep.targetRole}</td>
                              <td className="py-3 px-4 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${rep.overallScore >= 75 ? 'bg-emerald-50 text-emerald-700' : rep.overallScore >= 55 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                                  {rep.overallScore} ({rep.grade})
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button 
                                  onClick={() => handleViewPastReport(rep)}
                                  className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-0.5 justify-end ml-auto"
                                >
                                  Review <ChevronRight size={14}/>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="p-8 text-center text-slate-400 text-xs font-medium">
                        No previous ATS assessments detected. Try scanning a resume.
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Right Column: Previous Interviews Sidebar */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col min-h-0 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-none">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                    <MessageSquare size={16} className="text-indigo-500" /> Prep Logs
                  </h3>
                  <button 
                    onClick={startNewSession} 
                    className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                  >
                    <Plus size={12}/> New Session
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar min-h-0">
                  {sessionsList.length > 0 ? (
                    sessionsList.map((session) => (
                      <div 
                        key={session.id} 
                        onClick={() => loadSessionMessages(session.id)}
                        className="p-3 bg-slate-50/70 border border-slate-200/50 rounded-xl hover:bg-indigo-50 hover:border-indigo-200 transition-all duration-200 cursor-pointer flex justify-between items-center group"
                      >
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800 text-xs truncate group-hover:text-indigo-700">{session.targetRole}</h4>
                          <p className="text-[10px] text-slate-400 mt-1 font-semibold">
                            {new Date(session.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <ChevronRight size={14} className="text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-400 text-xs font-semibold py-8">
                      No preparation chat records. Start a chat above.
                    </div>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}

      </main>
    </div>
  );
}
