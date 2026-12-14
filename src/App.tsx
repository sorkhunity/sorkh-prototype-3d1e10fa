import { auth } from "./lib/db";
import React, { useState, useEffect } from 'react';
import { db } from './lib/db';
import { 
  Flame, Award, Trophy, Video, Users, ShoppingBag, ShieldCheck, 
  User, LogOut, LogIn, Menu, X, Play, CheckCircle2, Clock, Upload, 
  ChevronLeft, Sparkles, AlertCircle, Settings, Check, Lock
} from 'lucide-react';
import { SKATE_IMAGE, seedDatabase, SUBSCRIPTION_PLANS } from './data/mockData';
import { SkatelineUser, Lesson, Challenge, Submission, PurchaseRequest, ContentItem } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'lessons' | 'challenges' | 'pricing' | 'admin'>(() => {
    const hash = window.location.hash.replace('#/', '');
    if (['lessons', 'challenges', 'pricing', 'admin'].includes(hash)) return hash as any;
    return 'dashboard';
  });

  const [currentUser, setCurrentUser] = useState<SkatelineUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Auth Form State
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [sportInput, setSportInput] = useState<'inline' | 'aggressive' | 'hockey' | 'freestyle'>('inline');
  const [levelInput, setLevelInput] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Profile modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Data states
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRequest[]>([]);
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [usersList, setUsersList] = useState<SkatelineUser[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Lesson Detail / Video Modal
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [watchedLessons, setWatchedLessons] = useState<string[]>([]);

  // Challenge modal
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [submissionVideoUrl, setSubmissionVideoUrl] = useState('');
  const [submittingChallenge, setSubmittingChallenge] = useState(false);

  // Content edit state for admin
  const [contentTitle, setContentTitle] = useState('');
  const [contentBody, setContentBody] = useState('');
  const [contentKind, setContentKind] = useState<'text' | 'image' | 'video'>('text');
  const [contentStatus, setContentStatus] = useState<'draft' | 'published'>('published');
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<{ path?: string; url?: string; kind?: 'image' | 'video' } | null>(null);
  const [savingContent, setSavingContent] = useState(false);

  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash.replace('#/', '');
      if (['dashboard', 'lessons', 'challenges', 'pricing', 'admin'].includes(h)) {
        setActiveTab(h as any);
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const changeTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    window.location.hash = `#/${tab}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Load Auth and Data
  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        await seedDatabase();
        const me = await auth.me();
        if (isMounted) {
          setCurrentUser(me.user);
        }
      } catch (err) {
        console.error('Auth check error:', err);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    }
    init();
    return () => { isMounted = false; };
  }, []);

  // Fetch db collections
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const lRes = await db.query('skate_lessons', { order: { field: 'created_at', dir: 'desc' } }).catch(() => ({ rows: [] }));
        const cRes = await db.query('skate_challenges', { order: { field: 'created_at', dir: 'desc' } }).catch(() => ({ rows: [] }));
        const sRes = await db.query('skate_submissions', { order: { field: 'created_at', dir: 'desc' } }).catch(() => ({ rows: [] }));
        const ctRes = await db.query('skate_content', { order: { field: 'created_at', dir: 'desc' } }).catch(() => ({ rows: [] }));
        const pRes = currentUser ? await auth.listPurchases().catch(() => []) : [];
        const uRes = currentUser?.role === 'owner' ? await auth.listUsers().catch(() => ({ rows: [] })) : { rows: [] };

        if (isMounted) {
          setLessons(lRes.rows);
          setChallenges(cRes.rows);
          setSubmissions(sRes.rows);
          setContentItems(ctRes.rows || []);
          setPurchases(pRes || []);
          setUsersList(uRes.rows || []);
        }
      } catch (err) {
        console.error('Data load error:', err);
      }
    }
    loadData();

    // Subscribe
    const unsubLessons = db.subscribe('skate_lessons', () => loadData());
    const unsubChallenges = db.subscribe('skate_challenges', () => loadData());
    const unsubSubmissions = db.subscribe('skate_submissions', () => loadData());
    const unsubContent = db.subscribe('skate_content', () => loadData());

    return () => {
      isMounted = false;
      unsubLessons();
      unsubChallenges();
      unsubSubmissions();
      unsubContent();
    };
  }, [currentUser]);

  // Auth Handlers
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await auth.login({ email: emailInput, password: passwordInput });
      setCurrentUser(res.user);
      setAuthModalOpen(false);
      showToast(`خوش آمدید، ${res.user.name}!`);
      setEmailInput('');
      setPasswordInput('');
      if (res.user.role === 'owner') {
        changeTab('admin');
      } else {
        changeTab('dashboard');
      }
    } catch (err: any) {
      setAuthError(err.message || 'خطا در ورود. اطلاعات حساب را بررسی کنید.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!nameInput.trim()) {
      setAuthError('لطفاً نام و نام خانوادگی را وارد کنید.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await auth.register({
        name: nameInput,
        email: emailInput,
        password: passwordInput,
        profile: {
          sport: sportInput,
          level: levelInput,
          xp: 150, // bonus starting XP
          streak: 1,
          badges: ['نشان تازه‌کار خوش‌قدم']
        }
      });
      setCurrentUser(res.user);
      setAuthModalOpen(false);
      showToast('حساب کاربری شما با موفقیت ساخته شد (+۱۵۰ امتیاز خوش‌آمدگویی)!');
      setNameInput('');
      setEmailInput('');
      setPasswordInput('');
      changeTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'خطا در ثبت‌نام. ممکن است ایمیل تکراری باشد.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await auth.logout();
      setCurrentUser(null);
      setProfileModalOpen(false);
      showToast('با موفقیت از حساب خارج شدید.');
      changeTab('dashboard');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteLesson = async (lesson: Lesson) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (watchedLessons.includes(lesson.id)) {
      showToast('این درس را قبلاً تکمیل کرده‌اید!');
      return;
    }
    setWatchedLessons([...watchedLessons, lesson.id]);
    showToast(`تبریک! درس "${lesson.title}" تکمیل شد (+${lesson.xp_reward} XP)`);
  };

  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (!selectedChallenge || !submissionVideoUrl.trim()) {
      showToast('لطفاً لینک ویدئوی تمرین خود را وارد کنید.');
      return;
    }
    setSubmittingChallenge(true);
    try {
      await db.insert('skate_submissions', {
        challenge_id: selectedChallenge.id,
        user_id: currentUser.id,
        user_name: currentUser.name,
        video_url: submissionVideoUrl,
        status: 'pending'
      });
      showToast('ویدئوی چالش با موفقیت ارسال شد و در صف بررسی مربی قرار گرفت!');
      setSelectedChallenge(null);
      setSubmissionVideoUrl('');
      // refresh
      const sRes = await db.query('skate_submissions', { order: { field: 'created_at', dir: 'desc' } });
      setSubmissions(sRes.rows);
    } catch (err: any) {
      showToast('خطا در ارسال ویدئو: ' + err.message);
    } finally {
      setSubmittingChallenge(false);
    }
  };

  const handlePurchasePlan = async (plan: typeof SUBSCRIPTION_PLANS[0]) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await auth.purchasePlan({
        planId: plan.id,
        planName: plan.name,
        amount: plan.amount,
        currency: plan.currency
      });
      showToast(`درخواست خرید ${plan.name} ثبت شد. در انتظار تأیید مالک...`);
      const pRes = await auth.listPurchases();
      setPurchases(pRes || []);
    } catch (err: any) {
      showToast('خطا در ثبت درخواست خرید: ' + err.message);
    }
  };

  const handleReviewPurchase = async (purchaseId: string, status: 'approved' | 'rejected', note: string) => {
    try {
      await auth.reviewPurchase(purchaseId, status, note || 'بررسی شد');
      showToast(`درخواست خرید با موفقیت ${status === 'approved' ? 'تأیید' : 'رد'} شد.`);
      const pRes = await auth.listPurchases();
      setPurchases(pRes || []);
      const uRes = await auth.listUsers();
      setUsersList(uRes.rows || []);
    } catch (err: any) {
      showToast('خطا در بررسی درخواست: ' + err.message);
    }
  };

  const handleSaveContentItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentTitle.trim() || !contentBody.trim()) {
      showToast('عنوان و متن مقاله الزامی است.');
      return;
    }
    setSavingContent(true);
    try {
      await auth.saveContent({
        kind: 'text',
        title: contentTitle,
        body: contentBody,
        status: 'published'
      });
      showToast('مقاله و محتوای جدید با موفقیت منتشر شد.');
      setContentTitle('');
      setContentBody('');
      const ctRes = await db.query('skate_content', { order: { field: 'created_at', dir: 'desc' } });
      setContentItems(ctRes.rows || []);
    } catch (err: any) {
      showToast('خطا در ذخیره محتوا: ' + err.message);
    } finally {
      setSavingContent(false);
    }
  };

  const handleDeleteContent = async (id: string) => {
    if (!confirm('آیا از حذف این مطلب مطمئن هستید؟')) return;
    try {
      await auth.deleteContent(id);
      showToast('مطلب با موفقیت حذف شد.');
      const ctRes = await db.query('skate_content', { order: { field: 'created_at', dir: 'desc' } });
      setContentItems(ctRes.rows || []);
    } catch (err: any) {
      showToast('خطا در حذف محتوا: ' + err.message);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white" dir="rtl">
        <div className="text-center space-y-4 animate-pulse">
          <Sparkles className="w-12 h-12 text-[#7C3AED] mx-auto animate-spin" />
          <h2 className="text-xl font-bold">در حال بارگذاری اسکیت‌لاین...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 flex flex-col font-sans" dir="rtl">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl border border-[#7C3AED]/40 flex items-center gap-3 animate-bounce">
          <Sparkles className="w-5 h-5 text-[#EC4899] shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 bg-[#7C3AED] text-white shadow-lg border-b border-[#7C3AED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="منوی ناوبری"
              className="md:hidden p-2 text-white hover:bg-[#7C3AED] rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div 
              onClick={() => changeTab('dashboard')} 
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#7C3AED] flex items-center justify-center shadow-md shadow-[#7C3AED]/30 group-hover:scale-105 transition-transform">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white block">اسکیت‌لاین</span>
                <span className="text-xs text-[#EC4899] font-medium">پلتفرم آموزش حرفه‌ای اسکیت</span>
              </div>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-[#7C3AED]/60 p-1.5 rounded-2xl border border-[#7C3AED]/60">
            <button 
              onClick={() => changeTab('dashboard')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'dashboard' ? 'bg-[#7C3AED] text-white shadow-md' : 'text-[#FAFAFA] hover:text-white hover:bg-[#7C3AED]/60'}`}
            >
              داشبورد و مسیر قهرمانی
            </button>
            <button 
              onClick={() => changeTab('lessons')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'lessons' ? 'bg-[#7C3AED] text-white shadow-md' : 'text-[#FAFAFA] hover:text-white hover:bg-[#7C3AED]/60'}`}
            >
              درس‌های ویدئویی
            </button>
            <button 
              onClick={() => changeTab('challenges')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'challenges' ? 'bg-[#7C3AED] text-white shadow-md' : 'text-[#FAFAFA] hover:text-white hover:bg-[#7C3AED]/60'}`}
            >
              چالش‌ها و جدول امتیازات
            </button>
            <button 
              onClick={() => changeTab('pricing')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'pricing' ? 'bg-[#7C3AED] text-white shadow-md' : 'text-[#FAFAFA] hover:text-white hover:bg-[#7C3AED]/60'}`}
            >
              اشتراک‌ها و پلن‌ها
            </button>
            {currentUser?.role === 'owner' && (
              <button 
                onClick={() => changeTab('admin')}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all ${activeTab === 'admin' ? 'bg-[#7C3AED] text-slate-950 shadow-md' : 'text-[#EC4899] hover:bg-[#7C3AED]/60'}`}
              >
                <Settings className="w-4 h-4" /> پنل مدیریت
              </button>
            )}
          </nav>

          {/* User Section / Login / Profile */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center gap-2 bg-[#7C3AED]/80 hover:bg-[#7C3AED]/90 border border-white/20 px-3.5 py-2 rounded-xl text-white font-bold text-sm"
                >
                  <User className="w-4 h-4" />
                  <span>پروفایل ({currentUser.name})</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-[#7C3AED]/25 flex items-center gap-2 transition-transform hover:scale-105 active:scale-95"
              >
                <LogIn className="w-4 h-4" /> ورود / ثبت‌نام
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#7C3AED] border-t border-[#7C3AED] px-4 py-4 space-y-2">
            <button 
              onClick={() => changeTab('dashboard')}
              className={`w-full text-start px-4 py-3 rounded-xl font-medium ${activeTab === 'dashboard' ? 'bg-[#7C3AED] text-white' : 'text-[#FAFAFA]'}`}
            >
              داشبورد و مسیر قهرمانی
            </button>
            <button 
              onClick={() => changeTab('lessons')}
              className={`w-full text-start px-4 py-3 rounded-xl font-medium ${activeTab === 'lessons' ? 'bg-[#7C3AED] text-white' : 'text-[#FAFAFA]'}`}
            >
              درس‌های ویدئویی
            </button>
            <button 
              onClick={() => changeTab('challenges')}
              className={`w-full text-start px-4 py-3 rounded-xl font-medium ${activeTab === 'challenges' ? 'bg-[#7C3AED] text-white' : 'text-[#FAFAFA]'}`}
            >
              چالش‌ها و جدول امتیازات
            </button>
            <button 
              onClick={() => changeTab('pricing')}
              className={`w-full text-start px-4 py-3 rounded-xl font-medium ${activeTab === 'pricing' ? 'bg-[#7C3AED] text-white' : 'text-[#FAFAFA]'}`}
            >
              اشتراک‌ها و پلن‌ها
            </button>
            {currentUser?.role === 'owner' && (
              <button 
                onClick={() => changeTab('admin')}
                className={`w-full text-start px-4 py-3 rounded-xl font-bold flex items-center gap-2 ${activeTab === 'admin' ? 'bg-[#7C3AED] text-slate-950' : 'text-[#EC4899]'}`}
              >
                <Settings className="w-4 h-4" /> پنل مدیریت
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* ==================== TAB 1: DASHBOARD ==================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-10">
            
            {/* Hero Banner with Image */}
            <section className="relative rounded-3xl overflow-hidden bg-gradient-to-l from-[#7C3AED] to-[#7C3AED] text-white shadow-2xl p-6 sm:p-12">
              <div className="absolute inset-0 opacity-25 mix-blend-overlay">
                <img src={SKATE_IMAGE} alt="اسکیت‌لاین" className="w-full h-full object-cover" />
              </div>
              <div className="relative z-10 max-w-2xl space-y-6">
                <div className="inline-flex items-center gap-2 bg-[#7C3AED]/30 border border-[#EC4899]/40 px-3.5 py-1.5 rounded-full text-[#FAFAFA] text-xs font-bold">
                  <Sparkles className="w-4 h-4 text-[#EC4899]" /> مربی دیجیتال و چالش‌های حرفه‌ای اسکیت
                </div>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                  مسیر قهرمانی خود را در اسکیت‌لاین بسازید!
                </h1>
                <p className="text-[#FAFAFA] text-base sm:text-lg leading-relaxed font-normal">
                  ویژه نوجوانان پرانرژی، والدین دغدغه‌مند و مربیان حرفه‌ای. درس‌های ویدئویی اصولی، چالش‌های هیجان‌انگیز شهری و پیشرفت گام‌به‌گام از مبتدی تا اجرای حرکات نمایشی.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <button 
                    onClick={() => changeTab('lessons')}
                    className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold px-7 py-3.5 rounded-2xl shadow-lg shadow-[#7C3AED]/30 transition-transform hover:scale-105 flex items-center gap-2 text-sm sm:text-base"
                  >
                    <Play className="w-5 h-5 fill-current" /> شروع تماشای درس‌ها
                  </button>
                  <button 
                    onClick={() => changeTab('challenges')}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold px-7 py-3.5 rounded-2xl backdrop-blur-md transition-all flex items-center gap-2 text-sm sm:text-base"
                  >
                    <Trophy className="w-5 h-5 text-[#EC4899]" /> شرکت در چالش‌ها
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FAFAFA] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Flame className="w-7 h-7 text-[#7C3AED]" />
                </div>
                <div>
                  <span className="block text-2xl font-black text-slate-900">{currentUser?.profile?.xp || 450} XP</span>
                  <span className="text-sm font-medium text-slate-500">امتیاز کل قهرمان</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FAFAFA] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Trophy className="w-7 h-7 text-[#7C3AED]" />
                </div>
                <div>
                  <span className="block text-2xl font-black text-slate-900">سطح {currentUser?.profile?.level === 'advanced' ? 'پیشرفته' : currentUser?.profile?.level === 'intermediate' ? 'متوسط' : 'مبتدی'}</span>
                  <span className="text-sm font-medium text-slate-500">رتبه فعلی ورزشی</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FAFAFA] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Award className="w-7 h-7 text-[#7C3AED]" />
                </div>
                <div>
                  <span className="block text-2xl font-black text-slate-900">۳ نشان</span>
                  <span className="text-sm font-medium text-slate-500">نشان‌های افتخار کسب‌شده</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FAFAFA] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Users className="w-7 h-7 text-[#7C3AED]" />
                </div>
                <div>
                  <span className="block text-2xl font-black text-slate-900">۴۳۰ نفر</span>
                  <span className="text-sm font-medium text-slate-500">اسکیت‌بازان فعال هم‌رده</span>
                </div>
              </div>
            </div>

            {/* Published Articles & Safety Guides Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">راهنماها و نکات ایمنی اسکیت‌لاین</h2>
                  <p className="text-sm text-slate-500">مطالب آموزشی و توصیه‌های مربیان برای یادگیری ایمن و حرفه‌ای</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {contentItems.map(item => (
                  <article key={item.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                    <div className="space-y-2">
                      <span className="inline-block bg-[#FAFAFA] text-[#7C3AED] text-xs font-bold px-3 py-1 rounded-lg">آموزش مربی</span>
                      <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                      <p className="text-slate-600 text-sm leading-relaxed">{item.body}</p>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs text-slate-400">
                      <span>انتشاریافته توسط مدیریت</span>
                      <span>سکیت‌لاین</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Featured Lessons Preview */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">درس‌های برتر و پرمخاطب</h2>
                  <p className="text-sm text-slate-500">آموزش گام‌به‌گام تعادل، توقف و حرکات نمایشی</p>
                </div>
                <button 
                  onClick={() => changeTab('lessons')}
                  className="text-[#7C3AED] hover:text-[#7C3AED] font-bold text-sm flex items-center gap-1"
                >
                  مشاهده همه دروس <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {lessons.slice(0, 3).map(lesson => (
                  <div key={lesson.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all group flex flex-col">
                    <div className="relative aspect-video bg-slate-900 overflow-hidden">
                      <img src={lesson.thumbnail || SKATE_IMAGE} alt={lesson.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                      <span className="absolute top-3 right-3 bg-[#7C3AED] text-white text-xs font-bold px-3 py-1 rounded-full">
                        {lesson.level}
                      </span>
                      <span className="absolute bottom-3 left-3 text-white text-xs font-medium flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                        <Clock className="w-3.5 h-3.5" /> {lesson.duration}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-[#7C3AED] bg-[#FAFAFA] px-2.5 py-1 rounded-md">{lesson.category}</span>
                        <h3 className="font-bold text-slate-900 text-lg leading-snug">{lesson.title}</h3>
                        <p className="text-slate-600 text-sm line-clamp-2">{lesson.description}</p>
                      </div>
                      <button
                        onClick={() => setSelectedLesson(lesson)}
                        className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current text-[#EC4899]" /> تماشای درس ویدئویی
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ==================== TAB 2: LESSONS ==================== */}
        {activeTab === 'lessons' && (
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-black text-slate-900">آرشیو درس‌های ویدئویی اسکیت‌لاین</h1>
              <p className="text-slate-600 text-base">از مبتدی تا پیشرفته؛ آموزش‌های تخصصی اینلاین، هاکی و حرکات نمایشی با مربیان مجرب</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lessons.map(lesson => (
                <div key={lesson.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
                  <div className="relative aspect-video bg-slate-900 overflow-hidden">
                    <img src={lesson.thumbnail || SKATE_IMAGE} alt={lesson.title} className="w-full h-full object-cover" />
                    <span className="absolute top-3 right-3 bg-[#7C3AED] text-white text-xs font-bold px-3 py-1 rounded-full">
                      {lesson.level}
                    </span>
                    <span className="absolute bottom-3 left-3 text-white text-xs font-medium flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                      <Clock className="w-3.5 h-3.5" /> {lesson.duration}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#7C3AED] bg-[#FAFAFA] px-2.5 py-1 rounded-md">{lesson.category}</span>
                        <span className="text-xs font-extrabold text-[#7C3AED] bg-[#FAFAFA] px-2.5 py-1 rounded-md">+{lesson.xp_reward} XP</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-lg">{lesson.title}</h3>
                      <p className="text-slate-600 text-sm">{lesson.description}</p>
                    </div>
                    
                    <button
                      onClick={() => setSelectedLesson(lesson)}
                      className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors shadow-md"
                    >
                      <Play className="w-4 h-4 fill-current text-[#EC4899]" /> تماشای ویدئو و دریافت XP
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: CHALLENGES & LEADERBOARD ==================== */}
        {activeTab === 'challenges' && (
          <div className="space-y-12">
            
            <div className="space-y-2">
              <h1 className="text-3xl font-black text-slate-900">چالش‌های گروهی و جدول امتیازات</h1>
              <p className="text-slate-600 text-base">ویدئوی تمرین خود را آپلود کنید، بازخورد مربی دریافت کنید و در جدول برترین‌های اسکیت‌لاین صعود کنید.</p>
            </div>

            {/* Challenges Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {challenges.map(challenge => (
                <div key={challenge.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between p-6 space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="bg-[#FAFAFA] text-[#7C3AED] text-xs font-bold px-3 py-1 rounded-full">{challenge.difficulty}</span>
                      <span className="bg-[#FAFAFA] text-[#7C3AED] text-xs font-bold px-3 py-1 rounded-full">+{challenge.xp_reward} XP</span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900">{challenge.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{challenge.description}</p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1"><Users className="w-4 h-4 text-[#7C3AED]" /> {challenge.participants_count} شرکت‌کننده</span>
                      <span className="flex items-center gap-1"><Clock className="w-4 h-4 text-[#7C3AED]" /> {challenge.deadline}</span>
                    </div>

                    <button
                      onClick={() => {
                        if (!currentUser) {
                          setAuthModalOpen(true);
                        } else {
                          setSelectedChallenge(challenge);
                        }
                      }}
                      className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#7C3AED]/25 transition-all"
                    >
                      <Upload className="w-4 h-4" /> ارسال ویدئوی تمرین
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Leaderboard Section */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">جدول برترین‌های اسکیت‌لاین (Leaderboard)</h2>
                  <p className="text-sm text-slate-500">قهرمانان برتر این هفته بر اساس امتیاز XP و تکمیل چالش‌ها</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#FAFAFA] text-[#7C3AED] flex items-center justify-center">
                  <Trophy className="w-6 h-6" />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 text-xs font-bold">
                      <th className="py-3 px-4 text-start">رتبه</th>
                      <th className="py-3 px-4 text-start">نام اسکیت‌باز</th>
                      <th className="py-3 px-4 text-start">رشته ورزشی</th>
                      <th className="py-3 px-4 text-start">سطح</th>
                      <th className="py-3 px-4 text-end">امتیاز کل (XP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                    <tr>
                      <td className="py-4 px-4 font-black text-[#7C3AED] flex items-center gap-1">🥇 ۱</td>
                      <td className="py-4 px-4 font-bold text-slate-900">آراد رادمنش</td>
                      <td className="py-4 px-4">اسکیت اینلاین</td>
                      <td className="py-4 px-4"><span className="bg-[#FAFAFA] text-[#7C3AED] px-2.5 py-1 rounded-md text-xs font-bold">پیشرفته</span></td>
                      <td className="py-4 px-4 text-end font-black text-[#7C3AED]">۲۸۵۰ XP</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4 font-black text-slate-400 flex items-center gap-1">🥈 ۲</td>
                      <td className="py-4 px-4 font-bold text-slate-900">سارا تهرانی</td>
                      <td className="py-4 px-4">اسکیت نمایشی</td>
                      <td className="py-4 px-4"><span className="bg-[#FAFAFA] text-[#7C3AED] px-2.5 py-1 rounded-md text-xs font-bold">متوسط</span></td>
                      <td className="py-4 px-4 text-end font-black text-[#7C3AED]">۲۴۲۰ XP</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4 font-black text-[#7C3AED] flex items-center gap-1">🥉 ۳</td>
                      <td className="py-4 px-4 font-bold text-slate-900">کیارش مهدوی</td>
                      <td className="py-4 px-4">هاکی روی چرخ</td>
                      <td className="py-4 px-4"><span className="bg-[#FAFAFA] text-[#7C3AED] px-2.5 py-1 rounded-md text-xs font-bold">پیشرفته</span></td>
                      <td className="py-4 px-4 text-end font-black text-[#7C3AED]">۲۱۰۰ XP</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4 font-bold text-slate-600">۴</td>
                      <td className="py-4 px-4 font-bold text-slate-900">نیلوفر کریمی</td>
                      <td className="py-4 px-4">اسکیت اینلاین</td>
                      <td className="py-4 px-4"><span className="bg-[#FAFAFA] text-[#7C3AED] px-2.5 py-1 rounded-md text-xs font-bold">مبتدی</span></td>
                      <td className="py-4 px-4 text-end font-black text-[#7C3AED]">۱۸۵۰ XP</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Submissions Feed */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              <h2 className="text-xl font-black text-slate-900">آخرین ویدئوهای تمرینی ارسالی کاربران</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {submissions.map(sub => (
                  <div key={sub.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{sub.user_name}</span>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${sub.status === 'approved' ? 'bg-[#FAFAFA] text-[#7C3AED]' : 'bg-[#FAFAFA] text-[#7C3AED]'}`}>
                        {sub.status === 'approved' ? 'تأیید شد' : 'در انتظار بررسی مربی'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">لینک ویدئو: {sub.video_url}</p>
                    <div className="text-[11px] text-slate-400">ارسال شده در سیستم اسکیت‌لاین</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ==================== TAB 4: PRICING & SUBSCRIPTIONS ==================== */}
        {activeTab === 'pricing' && (
          <div className="space-y-12 max-w-5xl mx-auto">
            <div className="text-center space-y-3 max-w-2xl mx-auto">
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900">اشتراک‌ها و پلن‌های تخصصی اسکیت‌لاین</h1>
              <p className="text-slate-600 text-base">دسترسی نامحدود به دروس پیشرفته، آنالیز ویدئویی توسط مربی و چالش‌های VIP با تخفیف ویژه نوجوانان</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
              {SUBSCRIPTION_PLANS.map(plan => (
                <div 
                  key={plan.id}
                  className={`bg-white rounded-3xl p-8 border transition-all flex flex-col justify-between relative shadow-sm hover:shadow-xl ${plan.popular ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/20 shadow-lg scale-105 md:-translate-y-2' : 'border-slate-200'}`}
                >
                  {plan.popular && (
                    <span className="absolute -top-4 right-1/2 translate-x-1/2 bg-gradient-to-r from-[#7C3AED] to-[#7C3AED] text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-md">
                      محبوب‌ترین انتخاب نوجوانان
                    </span>
                  )}
                  
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">{plan.name}</h3>
                      <p className="text-slate-500 text-sm mt-1">{plan.description}</p>
                    </div>

                    <div className="flex items-baseline gap-1 py-4 border-y border-slate-100">
                      <span className="text-3xl font-black text-slate-900">{(plan.price ?? 0).toLocaleString()}</span>
                      <span className="text-sm font-bold text-slate-500">{plan.currency} / {plan.period}</span>
                    </div>

                    <ul className="space-y-3.5 text-sm text-slate-700">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-[#7C3AED] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-8">
                    <button
                      onClick={() => handlePurchasePlan(plan)}
                      className={`w-full font-bold py-3.5 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 ${plan.popular ? 'bg-[#7C3AED] hover:bg-[#7C3AED] text-white shadow-[#7C3AED]/30' : 'bg-[#7C3AED] hover:bg-[#7C3AED] text-white'}`}
                    >
                      <ShoppingBag className="w-4 h-4" /> خرید پلن و ثبت درخواست
                    </button>
                    <p className="text-[11px] text-center text-slate-400 mt-2">ثبت درخواست خرید با تأیید مالک (پرداخت شبیه‌سازی‌شده)</p>
                  </div>
                </div>
              ))}
            </div>

            {/* User's Own Purchases Status */}
            {currentUser && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-lg font-black text-slate-900">تاریخچه درخواست‌های خرید شما</h3>
                {purchases.filter(p => p.user_id === currentUser.id).length === 0 ? (
                  <p className="text-sm text-slate-500">هنوز درخواستی ثبت نکرده‌اید.</p>
                ) : (
                  <div className="space-y-3">
                    {purchases.filter(p => p.user_id === currentUser.id).map(p => (
                      <div key={p.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div>
                          <span className="font-bold text-slate-900 block">{p.plan_name}</span>
                          <span className="text-xs text-slate-500">{(p.amount ?? 0).toLocaleString()} {p.currency}</span>
                        </div>
                        <div>
                          <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${p.status === 'approved' ? 'bg-[#FAFAFA] text-[#7C3AED]' : p.status === 'rejected' ? 'bg-[#FAFAFA] text-[#7C3AED]' : 'bg-[#FAFAFA] text-[#7C3AED]'}`}>
                            {p.status === 'approved' ? 'تأییدشده توسط مدیر' : p.status === 'rejected' ? 'رد شده' : 'در انتظار تأیید مدیر'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 5: ADMIN PANEL (OWNER ONLY) ==================== */}
        {activeTab === 'admin' && (
          <div className="space-y-10">
            {currentUser?.role !== 'owner' ? (
              <div className="bg-[#FAFAFA] border border-[#FAFAFA] rounded-3xl p-12 text-center space-y-4">
                <AlertCircle className="w-12 h-12 text-[#7C3AED] mx-auto" />
                <h2 className="text-2xl font-black text-[#7C3AED]">دسترسی محدود به مالک</h2>
                <p className="text-slate-600 max-w-md mx-auto">برای ورود به پنل مدیریت اسکیت‌لاین، لطفاً با ایمیل مخصوص مالک وارد سیستم شوید.</p>
                <button
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                  className="bg-[#7C3AED] text-white font-bold px-6 py-3 rounded-xl shadow-md"
                >
                  ورود با حساب مالک
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                
                <div className="bg-gradient-to-r from-[#7C3AED] to-[#7C3AED] rounded-3xl p-6 sm:p-8 text-slate-950 shadow-lg flex items-center justify-between">
                  <div className="space-y-2">
                    <span className="bg-slate-950/10 px-3 py-1 rounded-full text-xs font-bold">پنل مدیریتی انحصاری مالک</span>
                    <h1 className="text-3xl font-black">مدیریت محتوا و بررسی کاربران اسکیت‌لاین</h1>
                    <p className="text-slate-900 text-sm font-medium">تأیید درخواست‌های خرید، انتشار مقالات و نظارت بر پیشرفت ورزشکاران</p>
                  </div>
                  <Settings className="w-16 h-16 opacity-30 hidden sm:block" />
                </div>

                {/* Purchase Requests Management */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                  <h2 className="text-xl font-black text-slate-900">درخواست‌های خرید پلن کاربران (نیازمند تأیید)</h2>
                  {purchases.length === 0 ? (
                    <p className="text-sm text-slate-500">هیچ درخواست خریدی ثبت نشده است.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-start border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 text-xs font-bold">
                            <th className="py-3 px-4 text-start">کاربر</th>
                            <th className="py-3 px-4 text-start">پلن انتخابی</th>
                            <th className="py-3 px-4 text-start">مبلغ</th>
                            <th className="py-3 px-4 text-start">وضعیت</th>
                            <th className="py-3 px-4 text-end">عملیات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {purchases.map(p => (
                            <tr key={p.id}>
                              <td className="py-4 px-4 font-bold text-slate-900">{p.user_name} <span className="block text-xs text-slate-400 font-normal">{p.user_email}</span></td>
                              <td className="py-4 px-4 font-bold text-[#7C3AED]">{p.plan_name}</td>
                              <td className="py-4 px-4 font-medium">{(p.amount ?? 0).toLocaleString()} {p.currency}</td>
                              <td className="py-4 px-4">
                                <span className={`text-xs font-bold px-3 py-1 rounded-full ${p.status === 'approved' ? 'bg-[#FAFAFA] text-[#7C3AED]' : p.status === 'rejected' ? 'bg-[#FAFAFA] text-[#7C3AED]' : 'bg-[#FAFAFA] text-[#7C3AED]'}`}>
                                  {p.status === 'approved' ? 'تأییدشده' : p.status === 'rejected' ? 'رد شده' : 'در انتظار بررسی'}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-end space-x-2 space-x-reverse">
                                {p.status === 'pending' && (
                                  <>
                                    <button
                                      onClick={() => handleReviewPurchase(p.id, 'approved', 'تأیید شد توسط مالک')}
                                      className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold px-3 py-1.5 rounded-lg text-xs"
                                    >
                                      تأیید
                                    </button>
                                    <button
                                      onClick={() => handleReviewPurchase(p.id, 'rejected', 'رد شد توسط مالک')}
                                      className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold px-3 py-1.5 rounded-lg text-xs"
                                    >
                                      رد
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Content Management Form */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                  <h2 className="text-xl font-black text-slate-900">انتشار مقاله یا راهنمای آموزشی جدید</h2>
                  <form onSubmit={handleSaveContentItem} className="space-y-4">
                    <div>
                      <label htmlFor="contentTitle" className="block text-sm font-bold text-slate-700 mb-1">عنوان مطلب آموزشی</label>
                      <input 
                        id="contentTitle"
                        type="text"
                        value={contentTitle}
                        onChange={e => setContentTitle(e.target.value)}
                        placeholder="مثال: نکات ایمنی فرود روی رمپ"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="contentBody" className="block text-sm font-bold text-slate-700 mb-1">متن کامل مقاله</label>
                      <textarea 
                        id="contentBody"
                        rows={4}
                        value={contentBody}
                        onChange={e => setContentBody(e.target.value)}
                        placeholder="توضیحات و نکات مربی..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingContent}
                      className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md"
                    >
                      {savingContent ? 'در حال انتشار...' : 'انتشار مقاله در سایت'}
                    </button>
                  </form>

                  {/* Existing Content list */}
                  <div className="pt-6 border-t border-slate-100 space-y-3">
                    <h3 className="font-bold text-slate-900">مطالب منتشرشده ({contentItems.length})</h3>
                    <div className="space-y-2">
                      {contentItems.map(item => (
                        <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div>
                            <span className="font-bold text-slate-900 block">{item.title}</span>
                            <span className="text-xs text-slate-500 line-clamp-1">{item.body}</span>
                          </div>
                          <button
                            onClick={() => handleDeleteContent(item.id)}
                            className="text-[#7C3AED] hover:text-[#7C3AED] text-xs font-bold px-3 py-1.5 rounded-lg bg-[#FAFAFA]"
                          >
                            حذف
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Users list overview */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                  <h2 className="text-xl font-black text-slate-900">لیست کاربران ثبت‌نام‌شده ({usersList.length || 4})</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-start border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-400 text-xs font-bold">
                          <th className="py-3 px-4 text-start">نام کاربر</th>
                          <th className="py-3 px-4 text-start">ایمیل</th>
                          <th className="py-3 px-4 text-start">نقش</th>
                          <th className="py-3 px-4 text-start">رشته ورزشی</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {usersList.map(u => (
                          <tr key={u.id}>
                            <td className="py-4 px-4 font-bold text-slate-900">{u.name}</td>
                            <td className="py-4 px-4 text-slate-600">{u.email}</td>
                            <td className="py-4 px-4"><span className="bg-[#FAFAFA] text-[#7C3AED] px-2.5 py-1 rounded-md text-xs font-bold">{u.role}</span></td>
                            <td className="py-4 px-4">{u.profile?.sport || 'اینلاین'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#7C3AED] text-[#FAFAFA] border-t border-[#7C3AED] py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7C3AED] flex items-center justify-center text-white font-bold">
                <Flame className="w-5 h-5" />
              </div>
              <span className="text-lg font-black text-white">اسکیت‌لاین (Skateline)</span>
            </div>
            <p className="text-sm text-[#EC4899] leading-relaxed">
              پلتفرم جامع آموزش اسکیت برای نوجوانان، والدین و مربیان. ترکیب درس‌های اصولی، چالش‌های گروهی و جدول امتیازات.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-4">دسترسی سریع</h4>
            <ul className="space-y-2 text-sm">
              <li><button onClick={() => changeTab('dashboard')} className="hover:text-white transition-colors">داشبورد قهرمانی</button></li>
              <li><button onClick={() => changeTab('lessons')} className="hover:text-white transition-colors">آرشیو درس‌ها</button></li>
              <li><button onClick={() => changeTab('challenges')} className="hover:text-white transition-colors">چالش‌ها و جدول امتیازات</button></li>
              <li><button onClick={() => changeTab('pricing')} className="hover:text-white transition-colors">خرید اشتراک</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-4">پشتیبانی و ارتباط</h4>
            <p className="text-sm text-[#EC4899] leading-relaxed mb-4">
              همواره آماده پاسخگویی به سوالات شما در مسیر یادگیری اسکیت هستیم.
            </p>
            <span className="text-xs text-[#FAFAFA] font-bold bg-[#7C3AED]/10 px-3 py-1.5 rounded-lg border border-[#7C3AED]/20">
              پشتیبانی آنلاین اسکیت‌لاین
            </span>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 mt-8 border-t border-[#7C3AED]/60 text-center text-xs text-[#EC4899]">
          تمامی حقوق محفوظ است © ۱۴۰۳ - اسکیت‌لاین (Skateline)
        </div>
      </footer>

      {/* ==================== MODALS ==================== */}

      {/* Auth Modal (Login / Register) */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" onClick={() => setAuthModalOpen(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-slate-900">
                  {authMode === 'login' ? 'ورود به اسکیت‌لاین' : 'ثبت‌نام در اسکیت‌لاین'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {authMode === 'login' ? 'اطلاعات حساب کاربری خود را وارد کنید' : 'مسیر قهرمانی خود را از امروز شروع کنید'}
                </p>
              </div>
              <button onClick={() => setAuthModalOpen(false)} aria-label="بستن پنجره" className="p-2 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
              >
                ورود
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
              >
                ثبت‌نام نوجوانان
              </button>
            </div>

            {authError && (
              <div className="bg-[#FAFAFA] border border-[#FAFAFA] text-[#7C3AED] text-xs p-3.5 rounded-xl font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="loginEmail" className="block text-xs font-bold text-slate-700 mb-1">ایمیل</label>
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    value={emailInput}
                    onChange={e => setEmailInput(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="loginPassword" className="block text-xs font-bold text-slate-700 mb-1">رمز عبور</label>
                  <input
                    id="loginPassword"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                  />
                  <span className="block text-[11px] text-slate-400 mt-1">برای ورود مالک، ایمیل Sorkh را وارد کنید.</span>
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-[#7C3AED]/25 transition-all"
                >
                  {authBusy ? 'در حال ورود...' : 'ورود به حساب'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label htmlFor="regName" className="block text-xs font-bold text-slate-700 mb-1">نام و نام خانوادگی</label>
                  <input
                    id="regName"
                    type="text"
                    required
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    placeholder="مثل آریان رحیمی"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="regEmail" className="block text-xs font-bold text-slate-700 mb-1">ایمیل</label>
                  <input
                    id="regEmail"
                    type="email"
                    required
                    value={emailInput}
                    onChange={e => setEmailInput(e.target.value)}
                    placeholder="teen@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="regPassword" className="block text-xs font-bold text-slate-700 mb-1">رمز عبور</label>
                  <input
                    id="regPassword"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="regSport" className="block text-xs font-bold text-slate-700 mb-1">رشته ورزشی مورد علاقه</label>
                    <select
                      id="regSport"
                      value={sportInput}
                      onChange={e => setSportInput(e.target.value as any)}
                      className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    >
                      <option value="inline">اسکیت اینلاین</option>
                      <option value="aggressive">اگرسیو (نمایشی)</option>
                      <option value="hockey">اسکیت هاکی</option>
                      <option value="freestyle">فری‌استایل</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="regLevel" className="block text-xs font-bold text-slate-700 mb-1">سطح فعلی</label>
                    <select
                      id="regLevel"
                      value={levelInput}
                      onChange={e => setLevelInput(e.target.value as any)}
                      className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    >
                      <option value="beginner">مبتدی (تازه شروع کردم)</option>
                      <option value="intermediate">متوسط</option>
                      <option value="advanced">پیشرفته</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-[#7C3AED]/25 transition-all"
                >
                  {authBusy ? 'در حال ثبت‌نام...' : 'ثبت‌نام و دریافت ۱۵۰ امتیاز XP'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {profileModalOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" onClick={() => setProfileModalOpen(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center font-black text-lg shadow-md">
                  {currentUser.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">{currentUser.name}</h3>
                  <span className="text-xs text-slate-500">{currentUser.email}</span>
                </div>
              </div>
              <button onClick={() => setProfileModalOpen(false)} aria-label="بستن پروفایل" className="p-2 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="bg-[#FAFAFA] p-4 rounded-2xl border border-[#FAFAFA] space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">نقش سیستم:</span>
                <span className="font-bold text-[#7C3AED]">{currentUser.role === 'owner' ? 'مالک پلتفرم (Admin)' : 'عضو اسکیت‌لاین'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">رشته ورزشی:</span>
                <span className="font-bold text-[#7C3AED]">{currentUser.profile?.sport || 'اینلاین'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">مجموع امتیاز XP:</span>
                <span className="font-bold text-[#7C3AED]">{currentUser.profile?.xp || 450} XP</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={handleLogout}
                className="w-full bg-[#FAFAFA] hover:bg-[#FAFAFA] text-[#7C3AED] font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" /> خروج از حساب کاربری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Watch / Detail Modal */}
      {selectedLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md" onClick={() => setSelectedLesson(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#7C3AED] bg-[#FAFAFA] px-2.5 py-1 rounded-md">{selectedLesson.category}</span>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{selectedLesson.title}</h3>
              </div>
              <button onClick={() => setSelectedLesson(null)} aria-label="بستن درس" className="p-2 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="aspect-video bg-slate-900 rounded-2xl overflow-hidden relative shadow-inner">
              <video 
                src={selectedLesson.video_url} 
                controls 
                poster={selectedLesson.thumbnail}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-slate-600 text-sm leading-relaxed">{selectedLesson.description}</p>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <span className="text-sm font-bold text-[#7C3AED] flex items-center gap-1">
                <Sparkles className="w-4 h-4" /> پاداش تکمیل درس: +{selectedLesson.xp_reward} XP
              </span>
              <button
                onClick={() => {
                  handleCompleteLesson(selectedLesson);
                  setSelectedLesson(null);
                }}
                className="bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md"
              >
                تکمیل درس و دریافت امتیاز
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Challenge Submission Modal */}
      {selectedChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md" onClick={() => setSelectedChallenge(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">ارسال ویدئوی تمرین چالش</h3>
                <span className="text-xs text-[#7C3AED] font-bold">{selectedChallenge.title}</span>
              </div>
              <button onClick={() => setSelectedChallenge(null)} aria-label="بستن چالش" className="p-2 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleChallengeSubmit} className="space-y-4">
              <div>
                <label htmlFor="subVideoUrl" className="block text-xs font-bold text-slate-700 mb-1">لینک ویدئوی تمرین شما (یوتیوب، آپارات یا لینک مستقیم)</label>
                <input
                  id="subVideoUrl"
                  type="url"
                  required
                  value={submissionVideoUrl}
                  onChange={e => setSubmissionVideoUrl(e.target.value)}
                  placeholder="https://aparat.com/v/..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#7C3AED] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submittingChallenge}
                className="w-full bg-[#7C3AED] hover:bg-[#7C3AED] text-white font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-[#7C3AED]/25 transition-all"
              >
                {submittingChallenge ? 'در حال ارسال ویدئو...' : 'ارسال برای مربی و دریافت امتیاز'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
