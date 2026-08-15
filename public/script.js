document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const fileNameDisplay = document.getElementById('file-name-display');
  const analyzeBtn = document.getElementById('analyze-btn');
  const jobDescription = document.getElementById('job-description');
  const loadingIndicator = document.getElementById('loading-indicator');
  const resultsDashboard = document.getElementById('results-dashboard');
  
  // Navigation Elements
  const navAnalyze = document.getElementById('nav-analyze');
  const navHistory = document.getElementById('nav-history');
  const navChat = document.getElementById('nav-chat');
  const navInterview = document.getElementById('nav-interview');
  const analyzeView = document.getElementById('analyze-view');
  const historyView = document.getElementById('history-view');
  const chatView = document.getElementById('chat-view');
  const interviewView = document.getElementById('interview-view');
  const loginView = document.getElementById('login-view');
  
  // History Elements
  const historyList = document.getElementById('history-list');
  const historySearch = document.getElementById('history-search');
  
  // Auth Elements
  const navLinks = document.getElementById('nav-links');
  const userProfile = document.getElementById('user-profile');
  const userAvatar = document.getElementById('user-avatar');
  const userName = document.getElementById('user-name');
  const logoutBtn = document.getElementById('logout-btn');

  let currentFile = null;
  let allHistory = [];
  let currentUser = null;
  let isLoginMode = true;

  // Auth UI Toggle
  const authTitle = document.getElementById('auth-title');
  const authSubtitle = document.getElementById('auth-subtitle');
  const toggleAuth = document.getElementById('toggle-auth');
  const signupFields = document.getElementById('signup-fields');
  const authSubmitBtn = document.getElementById('auth-submit-btn');
  const authForm = document.getElementById('auth-form');
  const authError = document.getElementById('auth-error');

  toggleAuth.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    authError.classList.add('hidden');
    if (isLoginMode) {
      authTitle.textContent = 'Welcome Back';
      authSubtitle.textContent = 'Please sign in to access your AI Resume Analyzer';
      toggleAuth.textContent = 'Need an account? Sign up';
      authSubmitBtn.textContent = 'Login';
      signupFields.classList.add('hidden');
      document.getElementById('auth-firstname').required = false;
    } else {
      authTitle.textContent = 'Create Account';
      authSubtitle.textContent = 'Sign up to start analyzing resumes';
      toggleAuth.textContent = 'Already have an account? Log in';
      authSubmitBtn.textContent = 'Sign Up';
      signupFields.classList.remove('hidden');
      document.getElementById('auth-firstname').required = true;
    }
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');
    
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const firstName = document.getElementById('auth-firstname').value;
    const lastName = document.getElementById('auth-lastname').value;

    const endpoint = isLoginMode ? '/auth/login' : '/auth/register';
    const body = isLoginMode ? { email, password } : { email, password, firstName, lastName };

    try {
      authSubmitBtn.disabled = true;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      // Success, check auth status again
      checkAuth();
    } catch (err) {
      authError.textContent = err.message;
      authError.classList.remove('hidden');
    } finally {
      authSubmitBtn.disabled = false;
    }
  });

  // --- Auth Check ---
  async function checkAuth() {
    try {
      const res = await fetch('/auth/current_user');
      currentUser = await res.json();

      if (currentUser) {
        // Logged in
        loginView.classList.add('hidden');
        loginView.classList.remove('active');
        analyzeView.classList.add('active');
        analyzeView.classList.remove('hidden');
        
        navLinks.style.display = 'block';
        userProfile.style.display = 'flex';
        userAvatar.src = currentUser.image;
        userName.textContent = currentUser.firstName;
      } else {
        // Not logged in
        loginView.classList.add('active');
        loginView.classList.remove('hidden');
        analyzeView.classList.remove('active');
        analyzeView.classList.add('hidden');
        navLinks.style.display = 'none';
        userProfile.style.display = 'none';
      }
    } catch (err) {
      console.error('Auth check failed', err);
    }
  }

  // Run on load
  checkAuth();

  logoutBtn.addEventListener('click', async () => {
    await fetch('/auth/logout');
    window.location.reload();
  });

  // --- Navigation ---
  const switchView = (viewId) => {
    document.querySelectorAll('.view-section').forEach(el => {
      el.classList.add('hidden');
      el.classList.remove('active');
    });
    
    const targetView = document.getElementById(viewId);
    targetView.classList.remove('hidden');
    targetView.classList.add('active');
    
    document.querySelectorAll('.nav-links button').forEach(el => el.classList.remove('active'));
    
    if (viewId === 'analyze-view') navAnalyze.classList.add('active');
    if (viewId === 'history-view') {
      navHistory.classList.add('active');
      loadHistory();
    }
    if (viewId === 'chat-view') navChat.classList.add('active');
    if (viewId === 'interview-view') navInterview.classList.add('active');
  };

  navAnalyze.addEventListener('click', () => switchView('analyze-view'));
  navHistory.addEventListener('click', () => switchView('history-view'));
  navChat.addEventListener('click', () => switchView('chat-view'));
  navInterview.addEventListener('click', () => switchView('interview-view'));

  // --- RAG Chat Implementation ---
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');
  const chatSubmitBtn = document.getElementById('chat-submit-btn');

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = chatInput.value.trim();
    if (!question) return;

    chatInput.value = '';
    
    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'message user-message';
    userMsg.style.cssText = 'background: rgba(99, 102, 241, 0.2); padding: 1rem; border-radius: 8px; align-self: flex-end; max-width: 80%; border: 1px solid rgba(99, 102, 241, 0.4);';
    userMsg.textContent = question;
    chatMessages.appendChild(userMsg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Show loading
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'message ai-message loading-msg';
    loadingMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%;';
    loadingMsg.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> AI is thinking...';
    chatMessages.appendChild(loadingMsg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
      const response = await fetch('/api/rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to query');

      loadingMsg.remove();

      const aiMsg = document.createElement('div');
      aiMsg.className = 'message ai-message';
      aiMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%; border: 1px solid var(--glass-border);';
      // Format markdown-like bold text
      aiMsg.innerHTML = data.answer.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
      chatMessages.appendChild(aiMsg);
      
    } catch (err) {
      const errMsg = document.createElement('div');
      errMsg.className = 'message error-message';
      errMsg.style.cssText = 'background: rgba(239, 68, 68, 0.1); color: var(--danger); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%;';
      errMsg.textContent = 'Error: ' + err.message;
      chatMessages.appendChild(errMsg);
    } finally {
      chatSubmitBtn.disabled = false;
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  });

  // --- Drag and Drop Handlers ---
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles(files);
  });

  fileInput.addEventListener('change', function() {
    handleFiles(this.files);
  });

  function handleFiles(files) {
    if (files.length > 0) {
      currentFile = files[0];
      
      // Validate file type
      const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(currentFile.type)) {
        alert('Invalid file type. Please upload PDF, DOCX, JPG, or PNG.');
        currentFile = null;
        fileNameDisplay.textContent = '';
        analyzeBtn.disabled = true;
        return;
      }
      
      // Validate file size (10MB)
      if (currentFile.size > 10 * 1024 * 1024) {
        alert('File is too large. Maximum size is 10MB.');
        currentFile = null;
        fileNameDisplay.textContent = '';
        analyzeBtn.disabled = true;
        return;
      }

      fileNameDisplay.textContent = `Selected File: ${currentFile.name}`;
      analyzeBtn.disabled = false;
    }
  }

  // --- Analysis ---
  analyzeBtn.addEventListener('click', async () => {
    if (!currentFile) return;

    const formData = new FormData();
    formData.append('resume', currentFile);
    formData.append('jobDescription', jobDescription.value);

    // Update UI
    analyzeBtn.disabled = true;
    loadingIndicator.classList.remove('hidden');
    resultsDashboard.classList.add('hidden');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to analyze resume');
      }

      displayResults(result);

    } catch (error) {
      console.error('Error:', error);
      alert(error.message);
    } finally {
      loadingIndicator.classList.add('hidden');
      analyzeBtn.disabled = false;
    }
  });

  // --- Display Results ---
  function displayResults(data) {
    resultsDashboard.classList.remove('hidden');
    resultsDashboard.scrollIntoView({ behavior: 'smooth' });

    // Scores
    animateValue('ats-score-value', 0, data.atsScore, 1000);
    animateValue('match-score-value', 0, data.matchPercentage, 1000);
    
    document.getElementById('ats-progress').style.background = `conic-gradient(var(--success) ${data.atsScore * 3.6}deg, rgba(255,255,255,0.1) 0deg)`;
    document.getElementById('match-progress').style.background = `conic-gradient(var(--primary) ${data.matchPercentage * 3.6}deg, rgba(255,255,255,0.1) 0deg)`;

    // Summary
    document.getElementById('resume-summary').textContent = data.resumeSummary || 'No summary generated.';

    // Tags
    const foundSkillsContainer = document.getElementById('skills-found-list');
    foundSkillsContainer.innerHTML = '';
    (data.skillsFound || []).forEach(skill => {
      const span = document.createElement('span');
      span.className = 'tag found';
      span.textContent = skill;
      foundSkillsContainer.appendChild(span);
    });

    const missingSkillsContainer = document.getElementById('missing-skills-list');
    missingSkillsContainer.innerHTML = '';
    (data.missingSkills || []).forEach(skill => {
      const span = document.createElement('span');
      span.className = 'tag missing';
      span.textContent = skill;
      missingSkillsContainer.appendChild(span);
    });

    // Lists
    populateList('strengths-list', data.strengths);
    populateList('weaknesses-list', data.weaknesses);
    populateList('suggestions-list', data.suggestions);
  }

  function populateList(elementId, items) {
    const ul = document.getElementById(elementId);
    ul.innerHTML = '';
    if (!items || items.length === 0) {
      ul.innerHTML = '<li>None found.</li>';
      return;
    }
    items.forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      ul.appendChild(li);
    });
  }

  function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      obj.innerHTML = Math.floor(progress * (end - start) + start);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }

  // --- PDF Generation ---
  document.getElementById('download-report-btn').addEventListener('click', () => {
    const element = document.getElementById('report-content');
    const opt = {
      margin:       10,
      filename:     'Resume-Analysis-Report.pdf',
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Temporarily adjust styles for PDF export
    element.style.background = '#1e293b';
    element.style.color = '#fff';
    element.style.padding = '20px';
    
    html2pdf().set(opt).from(element).save().then(() => {
      // Revert styles
      element.style.background = '';
      element.style.color = '';
      element.style.padding = '';
    });
  });

  // --- History ---
  async function loadHistory() {
    try {
      const response = await fetch('/api/history');
      allHistory = await response.json();
      renderHistory(allHistory);
    } catch (error) {
      console.error('Failed to load history', error);
    }
  }

  function renderHistory(items) {
    historyList.innerHTML = '';
    if (items.length === 0) {
      historyList.innerHTML = '<p>No history found.</p>';
      return;
    }

    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'history-item';
      
      const date = new Date(item.createdAt).toLocaleDateString();
      
      div.innerHTML = `
        <button class="delete-btn" onclick="deleteHistory('${item._id}')" title="Delete">
          <i class="fa-solid fa-trash"></i>
        </button>
        <h4><i class="fa-solid fa-file"></i> ${item.fileName}</h4>
        <div class="date"><i class="fa-solid fa-clock"></i> ${date}</div>
        <div class="scores">
          <span class="score-badge">ATS: ${item.atsScore}%</span>
          <span class="score-badge">JD Match: ${item.matchPercentage}%</span>
        </div>
        <button class="btn secondary-btn" onclick="viewHistoryItem('${item._id}')" style="width:100%; padding:0.5rem; font-size:0.9rem;">
          View Details
        </button>
      `;
      
      historyList.appendChild(div);
    });
  }

  historySearch.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allHistory.filter(item => item.fileName.toLowerCase().includes(term));
    renderHistory(filtered);
  });

  // Expose to window for inline onclick
  window.deleteHistory = async (id) => {
    if (!confirm('Are you sure you want to delete this analysis?')) return;
    
    try {
      await fetch(`/api/history/${id}`, { method: 'DELETE' });
      loadHistory();
    } catch (error) {
      console.error('Error deleting history', error);
    }
  };

  window.viewHistoryItem = (id) => {
    const item = allHistory.find(x => x._id === id);
    if (item) {
      displayResults(item);
      navAnalyze.click();
    }
  };

  // --- INTERVIEW PREPARATION FUNCTIONALITY ---
  const startInterviewBtn = document.getElementById('start-interview-btn');
  const interviewMessages = document.getElementById('interview-messages');
  const interviewForm = document.getElementById('interview-form');
  const interviewInput = document.getElementById('interview-input');
  const interviewSubmitBtn = document.getElementById('interview-submit-btn');
  
  let interviewHistory = [];

  if (startInterviewBtn) {
    startInterviewBtn.addEventListener('click', async () => {
      interviewMessages.innerHTML = '';
      interviewHistory = [];
      interviewInput.disabled = true;
      interviewSubmitBtn.disabled = true;
      startInterviewBtn.style.display = 'none';
      
      const loadingMsg = document.createElement('div');
      loadingMsg.className = 'message ai-message loading-msg';
      loadingMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%; border: 1px solid var(--glass-border);';
      loadingMsg.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Reviewing your profile and starting interview...';
      interviewMessages.appendChild(loadingMsg);

      try {
        const response = await fetch('/api/interview/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        loadingMsg.remove();
        
        const aiMsg = document.createElement('div');
        aiMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%; border: 1px solid var(--glass-border);';
        aiMsg.textContent = data.message;
        interviewMessages.appendChild(aiMsg);
        
        interviewHistory.push({ role: 'ai', content: data.message });
        interviewInput.disabled = false;
        interviewSubmitBtn.disabled = false;
        interviewInput.focus();
      } catch (error) {
        loadingMsg.innerHTML = `<span style="color: var(--danger);"><i class="fa-solid fa-circle-exclamation"></i> Error: ${error.message}</span>`;
        startInterviewBtn.style.display = 'inline-block';
      }
    });

    interviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const answer = interviewInput.value.trim();
      if (!answer) return;

      interviewInput.value = '';
      interviewInput.disabled = true;
      interviewSubmitBtn.disabled = true;

      const userMsg = document.createElement('div');
      userMsg.style.cssText = 'background: rgba(99, 102, 241, 0.2); padding: 1rem; border-radius: 8px; align-self: flex-end; max-width: 80%; border: 1px solid rgba(99, 102, 241, 0.4);';
      userMsg.textContent = answer;
      interviewMessages.appendChild(userMsg);
      interviewMessages.scrollTop = interviewMessages.scrollHeight;

      const loadingMsg = document.createElement('div');
      loadingMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%; border: 1px solid var(--glass-border);';
      loadingMsg.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing answer...';
      interviewMessages.appendChild(loadingMsg);
      interviewMessages.scrollTop = interviewMessages.scrollHeight;

      try {
        const response = await fetch('/api/interview/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ history: interviewHistory, answer })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        loadingMsg.remove();

        const aiMsg = document.createElement('div');
        aiMsg.style.cssText = 'background: var(--surface); padding: 1rem; border-radius: 8px; align-self: flex-start; max-width: 80%; border: 1px solid var(--glass-border); display: flex; flex-direction: column; gap: 1rem;';
        
        const payload = data.message;
        
        let htmlContent = '';
        if (typeof payload === 'object' && payload.feedback) {
          // Render structured feedback
          htmlContent = `
            <div style="background: rgba(0,0,0,0.3); border: 1px solid var(--glass-border); border-radius: 8px; padding: 1rem;">
              <h4 style="color: var(--primary); margin-bottom: 0.5rem;"><i class="fa-solid fa-chart-line"></i> Answer Analysis</h4>
              <ul style="list-style: none; padding: 0; margin-bottom: 1rem; color: #cbd5e1; font-size: 0.95rem;">
                <li style="margin-bottom: 0.5rem;"><strong>Relevance:</strong> ${payload.feedback.relevance}</li>
                <li style="margin-bottom: 0.5rem;"><strong>Communication:</strong> ${payload.feedback.communication}</li>
                <li style="margin-bottom: 0.5rem;"><strong>Proficiency:</strong> ${payload.feedback.proficiency}</li>
              </ul>
              
              <h4 style="color: var(--success); margin-bottom: 0.5rem;"><i class="fa-solid fa-lightbulb"></i> Better Answer</h4>
              <p style="color: #cbd5e1; font-size: 0.95rem; font-style: italic;">"${payload.betterAnswer}"</p>
            </div>
            <div style="margin-top: 0.5rem; font-weight: 500;">
              ${payload.nextQuestion}
            </div>
          `;
          interviewHistory.push({ role: 'user', content: answer });
          interviewHistory.push({ role: 'ai', content: payload.nextQuestion });
        } else {
          // Fallback if not structured
          const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
          htmlContent = text.replace(/\n/g, '<br>');
          interviewHistory.push({ role: 'user', content: answer });
          interviewHistory.push({ role: 'ai', content: text });
        }
        
        aiMsg.innerHTML = htmlContent;
        interviewMessages.appendChild(aiMsg);
        interviewMessages.scrollTop = interviewMessages.scrollHeight;
        
        interviewInput.disabled = false;
        interviewSubmitBtn.disabled = false;
        interviewInput.focus();
      } catch (error) {
        loadingMsg.innerHTML = `<span style="color: var(--danger);"><i class="fa-solid fa-circle-exclamation"></i> Error: ${error.message}</span>`;
        interviewInput.disabled = false;
        interviewSubmitBtn.disabled = false;
      }
    });
  }
});
