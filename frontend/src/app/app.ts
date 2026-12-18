import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AcademyService,
  DiscipleshipApplication,
  LiveSessionRecord
} from './services/academy.service';
import { Component, DestroyRef, OnDestroy, inject, signal } from '@angular/core';

type SectionType = 'home' | 'services' | 'about' | 'live' | 'prayer' | 'contact' | 'admin';
type AuthModalType = 'login' | 'register' | null;

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role?: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  private academyService = inject(AcademyService);
  private destroyRef = inject(DestroyRef);

  activeSection = signal<SectionType>('home');
  authModal = signal<AuthModalType>(null);
  mobileMenuOpen = signal(false);

  mediaVideos = [
    {
      title: 'Andreas Discipleship Training — Intro & Vision',
      subtitle: 'Growing in Christ. Living on Mission.',
      src: '/videos/promo.mp4'
    }
  ];

  trainingImages = [
    {
      src: '/images/training-1.jepg',
      alt: 'Discipleship Training Session 1',
      caption: 'Discipleship & Word Study'
    },
    {
      src: '/images/training-2.jpeg',
      alt: 'Discipleship Training Session 2',
      caption: 'Mentorship & Group Fellowship'
    }
  ];

  currentSlide = signal(0);
  private slideTimer: ReturnType<typeof setInterval> | null = setInterval(() => {
    if (this.activeSection() === 'home' && this.trainingImages.length > 1) {
      this.nextSlide();
    }
  }, 4000);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopAutoSlide();
    });
    this.loadLiveSessionsFromDb();
  }

  private startAutoSlide() {
    this.stopAutoSlide();
    this.slideTimer = setInterval(() => {
      if (this.activeSection() === 'home' && this.trainingImages.length > 1) {
        this.nextSlide();
      }
    }, 4000);
  }

  private stopAutoSlide() {
    if (this.slideTimer !== null) {
      clearInterval(this.slideTimer);
      this.slideTimer = null;
    }
  }

  ngOnDestroy() {
    this.stopAutoSlide();
  }

  prevSlide() {
    const total = this.trainingImages.length;
    if (!total) return;
    this.currentSlide.set((this.currentSlide() - 1 + total) % total);
    this.startAutoSlide();
  }

  nextSlide() {
    const total = this.trainingImages.length;
    if (!total) return;
    this.currentSlide.set((this.currentSlide() + 1) % total);
    this.startAutoSlide();
  }

  goToSlide(index: number) {
    this.currentSlide.set(index);
    this.startAutoSlide();
  }

  liveSessions = signal<LiveSessionRecord[]>([
    {
      sessionKey: 'session-1',
      title: 'Andreas Discipleship — Listening to God’s Word (John 10:27)',
      instructor: 'Rev. Bhaskar Gershom Pandiri',
      schedule: 'Every Friday • 7:30 PM – 8:45 PM IST',
      status: 'Live Soon',
      joinUrl: 'https://meet.google.com/new',
      platform: 'Google Meet / Online',
      notes:
        '1. Read John 10:1–30 before class. 2. Bring a notebook to record key Spirit-led observations. 3. Prepare one practical step of obedience for the week.'
    },
    {
      sessionKey: 'session-2',
      title: 'Following Christ & Disciple-Making Foundations (2 Timothy 2:2)',
      instructor: 'Rev. Bhaskar Gershom Pandiri',
      schedule: 'Every Sunday • 4:00 PM – 5:15 PM IST',
      status: 'Upcoming',
      joinUrl: 'https://zoom.us/join',
      platform: 'Zoom / Online',
      notes:
        'Focus on mentoring others, faithful teaching, and building small group fellowship in your local church.'
    }
  ]);

  selectedLiveNotes = signal<string>(this.liveSessions()[0]?.notes || '');
  editingSessionId = 'session-1';
  liveEditorForm = {
    title: this.liveSessions()[0]?.title || '',
    schedule: this.liveSessions()[0]?.schedule || '',
    joinUrl: this.liveSessions()[0]?.joinUrl || '',
    status: this.liveSessions()[0]?.status || 'Live Soon',
    notes: this.liveSessions()[0]?.notes || ''
  };
  liveSavedMessage = signal<string | null>(null);

  newSessionForm = {
    title: '',
    instructor: 'Rev. Bhaskar Gershom Pandiri',
    schedule: '',
    status: 'Upcoming',
    platform: 'Google Meet / Online',
    joinUrl: '',
    notes: ''
  };
  creatingSession = signal(false);
  deletingSessionKey = signal<string | null>(null);

  loadLiveSessionsFromDb() {
    this.academyService.getLiveSessions().subscribe({
      next: (sessions) => {
        if (!Array.isArray(sessions) || !sessions.length) {
          this.liveSessions.set([]);
          this.selectedLiveNotes.set('');
          return;
        }
        this.liveSessions.set(sessions);
        const currentEdit =
          sessions.find((s) => s.sessionKey === this.editingSessionId) || sessions[0];
        this.editingSessionId = currentEdit.sessionKey;
        this.liveEditorForm = {
          title: currentEdit.title,
          schedule: currentEdit.schedule,
          joinUrl: currentEdit.joinUrl,
          status: currentEdit.status,
          notes: currentEdit.notes
        };
        this.selectedLiveNotes.set(currentEdit.notes);
      },
      error: (err) => {
        console.error('Failed to load live sessions from MongoDB:', err);
      }
    });
  }

  selectSessionForEdit(sessionKey: string) {
    const found =
      this.liveSessions().find((s) => s.sessionKey === sessionKey) || this.liveSessions()[0];
    if (!found) return;
    this.editingSessionId = found.sessionKey;
    this.liveEditorForm = {
      title: found.title,
      schedule: found.schedule,
      joinUrl: found.joinUrl,
      status: found.status,
      notes: found.notes
    };
    this.liveSavedMessage.set(null);
  }

  saveLiveSessionUpdate() {
    const key = this.editingSessionId;
    if (!key) return;

    const payload = {
      title: this.liveEditorForm.title.trim(),
      schedule: this.liveEditorForm.schedule.trim(),
      joinUrl: this.liveEditorForm.joinUrl.trim(),
      status: this.liveEditorForm.status,
      notes: this.liveEditorForm.notes.trim()
    };

    this.academyService.updateLiveSession(key, payload).subscribe({
      next: () => {
        this.loadLiveSessionsFromDb();
        this.liveSavedMessage.set('Live Class వివరాలు MongoDB లో సేవ్ అయ్యాయి!');
      },
      error: (err) => {
        this.liveSavedMessage.set(
          err.error?.message || 'MongoDB లో సేవ్ చేయడంలో సమస్య వచ్చింది.'
        );
      }
    });
  }

  createNewLiveSession() {
    if (
      !this.newSessionForm.title.trim() ||
      !this.newSessionForm.schedule.trim() ||
      !this.newSessionForm.joinUrl.trim() ||
      !this.newSessionForm.notes.trim()
    ) {
      this.liveSavedMessage.set('దయచేసి Title, Schedule, Join Link, మరియు Notes నింపండి.');
      return;
    }

    this.creatingSession.set(true);
    this.liveSavedMessage.set(null);

    const payload = {
      title: this.newSessionForm.title.trim(),
      instructor: this.newSessionForm.instructor.trim() || 'Rev. Bhaskar Gershom Pandiri',
      schedule: this.newSessionForm.schedule.trim(),
      status: this.newSessionForm.status,
      platform: this.newSessionForm.platform.trim() || 'Google Meet / Online',
      joinUrl: this.newSessionForm.joinUrl.trim(),
      notes: this.newSessionForm.notes.trim()
    };

    this.academyService.createLiveSession(payload).subscribe({
      next: (res) => {
        this.creatingSession.set(false);
        const createdKey = res?.data?.sessionKey;
        if (createdKey) {
          this.editingSessionId = createdKey;
        }
        this.newSessionForm = {
          title: '',
          instructor: 'Rev. Bhaskar Gershom Pandiri',
          schedule: '',
          status: 'Upcoming',
          platform: 'Google Meet / Online',
          joinUrl: '',
          notes: ''
        };
        this.loadLiveSessionsFromDb();
        this.liveSavedMessage.set('కొత్త Live Bible Class MongoDB లో సేవ్ అయింది!');
      },
      error: (err) => {
        this.creatingSession.set(false);
        this.liveSavedMessage.set(
          err.error?.message || 'కొత్త Live session సేవ్ చేయడంలో సమస్య వచ్చింది.'
        );
      }
    });
  }

  deleteLiveSession(sessionKey: string, title?: string) {
    if (!sessionKey) return;
    const label = title ? `"${title}"` : 'ఈ Live Class';
    if (!confirm(`${label} ను MongoDB నుండి తొలగించాలనుకుంటున్నారా?`)) {
      return;
    }

    this.deletingSessionKey.set(sessionKey);
    this.liveSavedMessage.set(null);

    this.academyService.deleteLiveSession(sessionKey).subscribe({
      next: () => {
        this.deletingSessionKey.set(null);
        if (this.editingSessionId === sessionKey) {
          this.editingSessionId = '';
        }
        this.loadLiveSessionsFromDb();
        this.liveSavedMessage.set('Live Class MongoDB నుండి తొలగించబడింది!');
      },
      error: (err) => {
        this.deletingSessionKey.set(null);
        this.liveSavedMessage.set(
          err.error?.message || 'Live Class తొలగించడంలో సమస్య వచ్చింది.'
        );
      }
    });
  }

  journeySteps = [
    {
      step: 1,
      title: 'TO LISTEN',
      subtitle: 'BE STILL & HEAR',
      description:
        "We begin by listening to God's voice through His Word and the leading of the Holy Spirit.",
      verse: 'John 10:27',
      color: 'from-lime-600 to-green-700'
    },
    {
      step: 2,
      title: 'TO FOLLOW',
      subtitle: 'OBEY & WALK',
      description:
        'We respond in faith and obedience, following Jesus in our daily lives.',
      verse: 'Luke 9:23',
      color: 'from-teal-600 to-emerald-700'
    },
    {
      step: 3,
      title: 'TO PROCLAIM',
      subtitle: 'SHARE & SPEAK',
      description:
        'We boldly share the Good News of Jesus with our words and actions.',
      verse: 'Mark 16:15',
      color: 'from-sky-600 to-blue-700'
    },
    {
      step: 4,
      title: 'TO BRING ALONG',
      subtitle: 'DISCIPLE & MULTIPLY',
      description:
        'We invest in others, walking with them and helping them grow as disciples who make disciples.',
      verse: '2 Timothy 2:2',
      color: 'from-blue-800 to-indigo-950'
    }
  ];

  servicesList = [
    {
      title: 'Andreas Discipleship Training Program',
      desc: 'Four-step intentional discipleship training — To Listen, To Follow, To Proclaim, and To Bring Along.'
    },
    {
      title: 'Biblical Word & Spirit Mentorship',
      desc: 'Structured Scripture study, spiritual formation, and personal mentoring for believers and emerging leaders.'
    },
    {
      title: 'Church & Community Missions',
      desc: 'Practical evangelism, community outreach, and multiplying disciple-making groups across churches.'
    }
  ];

  formData: DiscipleshipApplication = {
    fullName: '',
    phone: '',
    email: '',
    city: '',
    churchName: '',
    pastorName: '',
    mode: 'Online',
    motivation: ''
  };

  prayerForm = {
    name: '',
    phone: '',
    request: ''
  };
  prayerSubmitted = signal(false);

  loginForm = {
    emailOrPhone: '',
    password: ''
  };

  registerForm = {
    fullName: '',
    phone: '',
    email: '',
    password: ''
  };

  currentUser = signal<AuthUser | null>(this.readStoredUser());
  authLoading = signal(false);
  authError = signal<string | null>(null);

  isSubmitting = signal(false);
  submitSuccess = signal<string | null>(null);
  submitError = signal<string | null>(null);

  // Admin Dashboard state
  isAdminLoggedIn = signal(false);
  adminPinInput = '';
  adminError = signal<string | null>(null);
  activeAdminTab = signal<'applications' | 'prayers' | 'live'>('applications');
  applicationsList = signal<any[]>([]);
  prayersList = signal<any[]>([]);
  loadingAdmin = signal(false);

  private readStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem('jga_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  navigateTo(section: SectionType) {
    this.activeSection.set(section);
    this.mobileMenuOpen.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openAuth(mode: AuthModalType) {
    this.authError.set(null);
    this.authModal.set(mode);
    this.mobileMenuOpen.set(false);
  }

  closeAuth() {
    this.authError.set(null);
    this.authModal.set(null);
  }

  logoutUser() {
    localStorage.removeItem('jga_user');
    this.currentUser.set(null);
  }

  onLoginSubmit() {
    if (!this.loginForm.emailOrPhone || !this.loginForm.password) return;
    this.authLoading.set(true);
    this.authError.set(null);

    this.academyService.loginUser(this.loginForm).subscribe({
      next: (res) => {
        this.authLoading.set(false);
        this.currentUser.set(res.user);
        localStorage.setItem('jga_user', JSON.stringify(res.user));
        this.loginForm = { emailOrPhone: '', password: '' };
        this.closeAuth();
      },
      error: (err) => {
        this.authLoading.set(false);
        this.authError.set(err.error?.message || 'లాగిన్ విఫలమైంది.');
      }
    });
  }

  onRegisterSubmit() {
    if (
      !this.registerForm.fullName ||
      !this.registerForm.phone ||
      !this.registerForm.email ||
      !this.registerForm.password
    ) {
      this.authError.set('దయచేసి Name, Phone, Email, Password అన్నీ నింపండి.');
      return;
    }

    this.authLoading.set(true);
    this.authError.set(null);

    this.academyService.registerUser(this.registerForm).subscribe({
      next: (res) => {
        this.authLoading.set(false);
        this.currentUser.set(res.user);
        localStorage.setItem('jga_user', JSON.stringify(res.user));
        this.registerForm = { fullName: '', phone: '', email: '', password: '' };
        this.closeAuth();
      },
      error: (err) => {
        this.authLoading.set(false);
        const serverMsg = err?.error?.message;
        const statusText = err?.status ? ` (Status: ${err.status})` : '';
        this.authError.set(
          serverMsg ||
            `రిజిస్ట్రేషన్ విఫలమైంది${statusText}. Backend server రన్ అవుతుందో చెక్ చేయండి.`
        );
      }
    });
  }

  unlockAdmin() {
    if (this.adminPinInput.trim() === '1234') {
      this.isAdminLoggedIn.set(true);
      this.adminError.set(null);
      this.loadAdminData();
    } else {
      this.adminError.set('తప్పు Admin PIN. దయచేసి సరైన PIN ఎంటర్ చేయండి.');
    }
  }

  loadAdminData() {
    this.loadingAdmin.set(true);
    this.academyService.getApplications().subscribe({
      next: (apps) => {
        this.applicationsList.set(Array.isArray(apps) ? apps : []);
      },
      error: () => {
        this.applicationsList.set([]);
      }
    });

    this.academyService.getPrayers().subscribe({
      next: (prayers) => {
        this.prayersList.set(Array.isArray(prayers) ? prayers : []);
        this.loadingAdmin.set(false);
      },
      error: () => {
        this.prayersList.set([]);
        this.loadingAdmin.set(false);
      }
    });
  }

  markAsPrayed(id: string) {
    if (!id) return;
    this.academyService.markPrayerAsPrayed(id).subscribe({
      next: () => this.loadAdminData(),
      error: () => alert('Status అప్‌డేట్ చేయడంలో సమస్య వచ్చింది.')
    });
  }

  deleteApp(id: string) {
    if (!id) return;
    this.academyService.deleteApplication(id).subscribe({
      next: () => this.loadAdminData(),
      error: () => alert('Application తొలగించడంలో సమస్య వచ్చింది.')
    });
  }

  submitPrayer() {
    if (!this.prayerForm.name || !this.prayerForm.request) return;

    this.academyService.submitPrayer(this.prayerForm).subscribe({
      next: () => {
        this.prayerSubmitted.set(true);
        this.prayerForm = { name: '', phone: '', request: '' };
      },
      error: (err) => {
        alert(err.error?.message || 'ప్రార్థన విన్నపం పంపడంలో సమస్య వచ్చింది.');
      }
    });
  }

  onSubmit() {
    this.isSubmitting.set(true);
    this.submitSuccess.set(null);
    this.submitError.set(null);

    this.academyService.submitApplication(this.formData).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.submitSuccess.set(
          `మీ అప్లికేషన్ విజయవంతంగా నమోదైంది! Reference ID: ${res.applicationId}`
        );
        this.formData = {
          fullName: '',
          phone: '',
          email: '',
          city: '',
          churchName: '',
          pastorName: '',
          mode: 'Online',
          motivation: ''
        };
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.submitError.set(
          err.error?.message ||
            'సబ్మిట్ చేయడంలో సమస్య వచ్చింది. Backend server రన్ అవుతుందో లేదో చూడండి.'
        );
      }
    });
  }
}