import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Home,
  History,
  PlusCircle,
  User,
  Droplets,
  Moon,
  ChevronRight,
  Bell,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit2,
  Search,
  Calendar as CalendarIcon,
  Sun,
  Cloud,
  Smile,
  Meh,
  Frown,
  Heart,
  Briefcase,
  Activity,
  TreePine,
  Plane,
  Check,
  X,
  ArrowLeft,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType
} from './firebase';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  limit,
  Timestamp,
  getDocs
} from 'firebase/firestore';
import { format, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, addMonths, subMonths, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Mood, UserProfile, JournalEntry, Category, Quote as QuoteType } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utility ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Button = ({
  children,
  className,
  variant = 'primary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' }) => {
  const variants = {
    primary: 'bg-[var(--brand-green)] text-white hover:bg-[var(--brand-green-hover)]',
    secondary: 'bg-[var(--btn-secondary-bg)] text-[var(--btn-secondary-text)] hover:bg-[var(--btn-secondary-hover)]',
    outline: 'border border-[var(--brand-green)] text-[var(--brand-green)] hover:bg-[var(--bg-secondary)]',
    ghost: 'text-[var(--brand-green)] hover:bg-[var(--bg-secondary)]'
  };
  return (
    <button
      className={cn('px-6 py-3 rounded-2xl font-medium transition-all active:scale-95 disabled:opacity-50', variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className, ...props }: { children: React.ReactNode, className?: string, [key: string]: any }) => (
  <div className={cn('bg-[var(--bg-card)] rounded-3xl p-6 shadow-sm border border-[var(--border-color)]', className)} {...props}>
    {children}
  </div>
);

const MoodIcon = ({ mood, size = 24, active = false }: { mood: Mood, size?: number, active?: boolean }) => {
  const icons = {
    triste: <Frown size={size} className={active ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'} />,
    reflexivo: <Cloud size={size} className={active ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'} />,
    calmo: <Meh size={size} className={active ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'} />,
    feliz: <Smile size={size} className={active ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'} />,
    radiante: <Sun size={size} className={active ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'} />
  };
  return icons[mood];
};

const Navbar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'INÍCIO' },
    { id: 'history', icon: History, label: 'HISTÓRICO' },
    { id: 'profile', icon: User, label: 'PERFIL' }
  ];

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[80%] max-w-[320px] bg-[var(--navbar-bg)] backdrop-blur-xl border border-[var(--border-color)] rounded-[40px] px-6 py-3 shadow-2xl z-50 flex justify-around items-center">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-2",
            activeTab === tab.id ? "text-[var(--brand-green)]" : "text-[var(--text-muted)]"
          )}
        >
          <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
          <span className="text-[10px] font-bold tracking-wider">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};
const BottomSheet = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title?: string, children: React.ReactNode }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[var(--overlay-bg)] backdrop-blur-sm z-[60]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 bg-[var(--bg-card)] rounded-t-[40px] z-[70] p-8 pb-12 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="w-12 h-1.5 bg-[var(--text-faint)] rounded-full mx-auto mb-8" />
            {title && <h3 className="text-2xl font-serif font-bold text-[var(--text-primary)] mb-6">{title}</h3>}
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// --- Screens ---

const AuthScreen = ({ onLogin }: { onLogin: () => void }) => {
  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      onLogin();
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center p-8 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12"
      >
        <div className="w-20 h-20 bg-[var(--bg-secondary)] rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <div className="w-12 h-12 bg-[var(--brand-green)] rounded-full flex items-center justify-center text-white">
            <Heart size={24} fill="currentColor" />
          </div>
        </div>
        <h1 className="text-5xl font-serif font-bold text-[var(--text-primary)] mb-2 tracking-tight">Gratidão</h1>
        <p className="text-[var(--brand-green)] font-serif italic opacity-70">Cultive sua paz</p>
      </motion.div>

      <div className="w-full max-w-sm pt-8">
        <button
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-4 py-5 bg-[var(--bg-card)] rounded-3xl border border-[var(--border-color)] shadow-xl shadow-[var(--shadow-color)] hover:bg-[var(--bg-secondary)] transition-all active:scale-95"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
          <span className="text-base font-bold text-[var(--text-primary)]">Continuar com Google</span>
        </button>

        <p className="text-[10px] font-bold text-[var(--text-faint)] tracking-[0.2em] uppercase mt-12">
          Acesso seguro via Google Authentication
        </p>
      </div>
    </div>
  );
};

const HomeScreen = ({ user, profile, entries, onNavigate }: {
  user: FirebaseUser,
  profile: UserProfile | null,
  entries: JournalEntry[],
  onNavigate: (tab: string) => void
}) => {
  const [quote, setQuote] = useState<QuoteType | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  useEffect(() => {
    const fetchQuote = async () => {
      try {
        const quotesCol = collection(db, 'quotes');
        const qSnapshot = await getDocs(quotesCol);

        if (!qSnapshot.empty) {
          const allQuotes = qSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as QuoteType[];

          const randomIndex = Math.floor(Math.random() * allQuotes.length);
          setQuote(allQuotes[randomIndex]);
        } else {
          setQuote({
            text: "A gratidão é a memória do coração.",
            author: "Antístenes"
          });
        }
      } catch (error) {
        console.error("Erro ao buscar citação:", error);
        setQuote({
          text: "A gratidÃ£o transforma o que temos em suficiente.",
          author: "Melody Beattie"
        });
      }
    };

    fetchQuote();
  }, []);

  const latestEntry = entries[0];
  const todayEntry = entries.find(e => isSameDay(new Date(e.date), new Date()));

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-serif font-bold text-[var(--text-primary)]">Olá, {profile?.displayName?.split(' ')[0] || 'Visitante'}</h2>
          <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase mt-1">
            {format(new Date(), "EEEE, d 'DE' MMMM", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => onNavigate('profile')}
            className="w-12 h-12 rounded-2xl overflow-hidden shadow-sm border-2 border-[var(--img-border)] active:scale-95 transition-all"
          >
            <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="Profile" referrerPolicy="no-referrer" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4">
        <Card
          onClick={() => onNavigate('history')}
          className="bg-[var(--bg-accent)] border-none flex flex-col items-center text-center cursor-pointer active:scale-95 transition-all"
        >
          <div className="w-10 h-10 bg-[var(--brand-green-bg)] rounded-full flex items-center justify-center text-[var(--brand-green)] mb-2">
            <Activity size={20} />
          </div>
          <span className="text-2xl font-serif font-bold text-[var(--brand-green)]">{profile?.streak || 0} dias</span>
          <span className="text-[10px] font-bold text-[var(--brand-green)]/60 tracking-wider uppercase">Seguidos</span>
        </Card>
        <Card
          onClick={() => onNavigate('stats')}
          className="bg-[var(--bg-accent-purple)] border-none flex flex-col items-center text-center cursor-pointer active:scale-95 transition-all"
        >
          <div className="w-10 h-10 bg-[var(--brand-purple-bg)] rounded-full flex items-center justify-center text-[var(--brand-purple)] mb-2">
            <CalendarIcon size={20} />
          </div>
          <span className="text-2xl font-serif font-bold text-[var(--brand-purple)]">{profile?.totalGratitudes || 0}</span>
          <span className="text-[10px] font-bold text-[var(--brand-purple)]/60 tracking-wider uppercase">Gratidões em {format(new Date(), 'MMMM', { locale: ptBR })}</span>
        </Card>
      </div>

      <Card className="bg-[var(--bg-card)] border-none shadow-xl shadow-[var(--shadow-color)] relative overflow-hidden min-h-[160px] flex items-center justify-center">
        <div className="absolute -top-4 -left-4 text-[var(--bg-secondary)] opacity-50">
          <Quote size={80} />
        </div>
        <div className="relative z-10 text-center py-4 px-2">
          {quote ? (
            <>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={quote.text}
                className="text-lg font-serif italic text-[var(--text-primary)] leading-relaxed mb-4"
              >
                "{quote.text}"
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                key={quote.author}
                className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.3em] uppercase"
              >
                Autor: {quote.author}
              </motion.p>
            </>
          ) : (
            <div className="animate-pulse flex flex-col items-center gap-2">
              <div className="h-4 w-48 bg-[var(--skeleton-bg)] rounded-full"></div>
              <div className="h-2 w-24 bg-[var(--skeleton-bg-alt)] rounded-full"></div>
            </div>
          )}
        </div>
      </Card>

      <Card className="bg-[var(--brand-green)] text-white border-none relative overflow-hidden p-8">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="relative z-10 space-y-4">
          <h3 className="text-2xl font-serif font-bold leading-tight">Como você se sente agora?</h3>
          <p className="text-white/70 text-sm leading-relaxed">Um pequeno registro pode trazer uma grande clareza para o seu dia.</p>
          <Button
            variant="secondary"
            className="w-full flex items-center justify-center gap-2 py-4"
            onClick={() => onNavigate('register')}
          >
            <Edit2 size={18} />
            Fazer Registro Completo
          </Button>
        </div>
      </Card>

      <section className="space-y-4">
        <h3 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Últimas Reflexões</h3>
        {entries.length > 0 ? (
          <div className="space-y-4">
            {entries.slice(0, 3).map((entry) => (
              <Card
                key={entry.id}
                className="bg-[var(--bg-card-alt)] border-none cursor-pointer active:scale-[0.98] transition-all hover:bg-[var(--bg-secondary)]"
                onClick={() => setSelectedEntry(entry)}
              >
                <div className="space-y-4">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">
                    {isSameDay(new Date(entry.date), new Date()) ? 'HOJE' : format(new Date(entry.date), "EEEE, HH:mm", { locale: ptBR })}
                  </span>
                  <p className="text-lg font-serif italic text-[var(--text-primary)] leading-relaxed line-clamp-2">
                    "{entry.gratitudes[0] || entry.notes.substring(0, 100) + '...'}"
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {entry.categories.map(cat => (
                      <span key={cat} className="px-3 py-1 bg-[var(--bg-card)] rounded-full text-[10px] font-bold text-[var(--text-muted)] tracking-wider uppercase border border-[var(--border-color)]">
                        #{cat.toLowerCase()}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-center text-[var(--text-muted)] py-8 italic">Nenhuma reflexão ainda. Comece hoje!</p>
        )}
      </section>

      <BottomSheet
        isOpen={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        title="Detalhes da Reflexão"
      >
        {selectedEntry && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-[var(--bg-accent)] rounded-2xl flex items-center justify-center">
                  <MoodIcon mood={selectedEntry.mood} size={28} active />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Humor</p>
                  <h4 className="text-xl font-serif font-bold text-[var(--text-primary)] capitalize">{selectedEntry.mood}</h4>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">{format(new Date(selectedEntry.date), "EEEE", { locale: ptBR })}</p>
                <p className="text-sm font-serif font-bold text-[var(--text-primary)]">{format(new Date(selectedEntry.date), "d 'de' MMMM, HH:mm", { locale: ptBR })}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h5 className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Gratidões do Dia</h5>
              <div className="space-y-3">
                {selectedEntry.gratitudes.map((g, i) => (
                  <div key={i} className="flex gap-4 items-start bg-[var(--bg-secondary)] p-4 rounded-2xl">
                    <span className="w-6 h-6 rounded-full bg-[var(--brand-green)] text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                    <p className="font-serif italic text-[var(--text-primary)] leading-relaxed">{g}</p>
                  </div>
                ))}
              </div>
            </div>

            {selectedEntry.notes && (
              <div className="space-y-4">
                <h5 className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase flex items-center gap-2">
                  <Edit2 size={12} /> Nota Livre
                </h5>
                <div className="bg-[var(--bg-card-alt)] p-6 rounded-[32px] border border-[var(--border-color)] shadow-sm">
                  <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap italic">
                    "{selectedEntry.notes}"
                  </p>
                </div>
              </div>
            )}


            <div className="flex flex-wrap gap-2 pt-4">
              {selectedEntry.categories.map(cat => (
                <span key={cat} className="px-4 py-2 bg-[var(--bg-secondary)] rounded-full text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)]">
                  #{cat}
                </span>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
};

const CategoriesScreen = ({ categories, onAdd, onDelete, onBack }: {
  categories: Category[],
  onAdd: (name: string) => void,
  onDelete: (category: Category) => void,
  onBack: () => void
}) => {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState<Category | null>(null);

  const handleAdd = () => {
    if (newCategoryName.trim()) {
      onAdd(newCategoryName.trim());
      setNewCategoryName('');
    }
  };

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex items-center justify-center">
        <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Minhas Categorias</h2>
      </header>

      <section className="space-y-4">
        <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.3em] uppercase">Nova Categoria</h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ex: Viagens, Livros..."
            className="flex-1 px-6 py-4 bg-[var(--input-bg)] rounded-2xl border-none focus:ring-2 focus:ring-[var(--brand-green)]/20 transition-all outline-none italic text-[var(--text-secondary)]"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
          />
          <button
            onClick={handleAdd}
            disabled={!newCategoryName.trim()}
            className="p-4 bg-[var(--brand-green)] text-white rounded-2xl shadow-sm active:scale-95 transition-all disabled:opacity-50"
          >
            <Plus size={24} />
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.3em] uppercase">Categorias Existentes</h3>
        {categories.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {categories.map((cat) => (
              <Card key={cat.id || cat.name} className="flex items-center justify-between p-4 bg-[var(--bg-card)]">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-[var(--bg-secondary)] rounded-xl flex items-center justify-center text-[var(--brand-green)]">
                    <Heart size={20} />
                  </div>
                  <span className="font-serif font-bold text-[var(--text-secondary)]">{cat.name}</span>
                </div>
                <button
                  onClick={() => setIsConfirmingDelete(cat)}
                  className="p-2 text-red-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-center text-[var(--text-muted)] py-8 italic">Nenhuma categoria criada.</p>
        )}
      </section>

      <AnimatePresence>
        {isConfirmingDelete && (
          <div className="fixed inset-0 bg-[var(--overlay-bg)] backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[var(--modal-bg)] rounded-[40px] p-8 w-full max-w-sm shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <Trash2 size={32} />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Excluir Categoria?</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Esta categoria será removida de <strong>todos</strong> os seus registros de gratidão. Esta ação não pode ser desfeita.
                </p>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <button
                  onClick={() => {
                    onDelete(isConfirmingDelete);
                    setIsConfirmingDelete(null);
                  }}
                  className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold shadow-xl shadow-red-200 active:scale-95 transition-all"
                >
                  Sim, tenho certeza
                </button>
                <button
                  onClick={() => setIsConfirmingDelete(null)}
                  className="w-full py-4 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-2xl font-bold active:scale-95 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const NotificationsScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto text-center">
    <header className="flex items-center gap-4">
      <button onClick={onBack} className="p-3 bg-[var(--bg-card)] rounded-2xl shadow-sm border border-[var(--border-color)] text-[var(--text-muted)] active:scale-95 transition-all">
        <ArrowLeft size={20} />
      </button>
      <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Notificações</h2>
    </header>
    <div className="py-20 space-y-4 opacity-50">
      <Bell size={48} className="mx-auto text-[var(--brand-green)]" />
      <p className="font-serif italic text-[var(--text-secondary)]">Em breve: Configure seus lembretes e avisos aqui.</p>
    </div>
  </div>
);


const RegisterScreen = ({ categories: dynamicCategories, onSave, onNavigate }: {
  categories: Category[],
  onSave: (entry: Partial<JournalEntry>) => void,
  onNavigate: (tab: string) => void
}) => {
  const [mood, setMood] = useState<Mood>('calmo');
  const [gratitudes, setGratitudes] = useState(['', '', '']);
  const [notes, setNotes] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const moods: Mood[] = ['triste', 'reflexivo', 'calmo', 'feliz', 'radiante'];

  const handleSave = () => {
    onSave({
      mood,
      gratitudes: gratitudes.filter(g => g.trim() !== ''),
      notes,
      categories: selectedCategories,
      date: new Date().toISOString(),
      hydration_ml: 0,
      sleep_hours: 0
    });
  };

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex justify-center items-center">
        <h2 className="text-xl font-serif font-bold text-[var(--text-primary)]">
          {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
        </h2>
      </header>

      <section className="space-y-6">
        <h3 className="text-3xl font-serif font-bold text-[var(--text-primary)]">Como você se sente?</h3>
        <div className="bg-[var(--bg-secondary)] rounded-[32px] p-6 flex justify-between items-center">
          {moods.map((m) => (
            <button
              key={m}
              onClick={() => setMood(m)}
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center transition-all",
                mood === m ? "bg-[var(--brand-green-light)] scale-110 shadow-sm" : "opacity-50"
              )}
            >
              <MoodIcon mood={m} size={28} active={mood === m} />
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-3xl font-serif font-bold text-[var(--text-primary)]">Sou grato por...</h3>
          <p className="text-xs text-[var(--text-muted)] italic">Três pequenas coisas que iluminaram seu dia.</p>
        </div>
        <div className="space-y-3">
          {gratitudes.map((g, i) => (
            <input
              key={i}
              type="text"
              placeholder={i === 0 ? "1. Escreva aqui..." : i === 1 ? "2. E mais uma coisa..." : "3. Por último..."}
              className="w-full px-6 py-4 bg-[var(--input-bg)] rounded-2xl border-none focus:ring-2 focus:ring-[var(--brand-green)]/20 transition-all outline-none italic text-[var(--text-secondary)]"
              value={g}
              onChange={(e) => {
                const newG = [...gratitudes];
                newG[i] = e.target.value;
                setGratitudes(newG);
              }}
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Categorias</h3>
        <div className="flex flex-wrap gap-2">
          {dynamicCategories.map(cat => (
            <button
              key={cat.id || cat.name}
              onClick={() => {
                if (selectedCategories.includes(cat.name)) {
                  setSelectedCategories(selectedCategories.filter(c => c !== cat.name));
                } else {
                  setSelectedCategories([...selectedCategories, cat.name]);
                }
              }}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-bold transition-all border",
                selectedCategories.includes(cat.name)
                  ? "bg-[var(--brand-green)] text-white border-[var(--brand-green)]"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-transparent"
              )}
            >
              {cat.name} {selectedCategories.includes(cat.name) && <Check size={12} className="inline ml-1" />}
            </button>
          ))}
          <button
            onClick={() => onNavigate('categories')}
            className="w-10 h-10 rounded-full bg-[var(--bg-card)] border border-dashed border-[var(--text-faint)] flex items-center justify-center text-[var(--text-muted)] active:scale-95 transition-all"
          >
            <Plus size={20} />
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Notas livres</h3>
        <textarea
          placeholder="O que mais está em sua mente hoje?"
          className="w-full h-40 px-6 py-6 bg-[var(--input-bg)] rounded-[32px] border-none focus:ring-2 focus:ring-[var(--brand-green)]/20 transition-all outline-none resize-none text-[var(--text-secondary)]"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </section>

      <Button onClick={handleSave} className="w-full py-5 text-lg shadow-xl shadow-[var(--brand-green)]/20">Salvar Registro</Button>
    </div>
  );
};

const HistoryScreen = ({ entries, categories, onDelete }: { 
  entries: JournalEntry[], 
  categories: Category[],
  onDelete: (id: string) => void
}) => {
  const [view, setView] = useState<'lista' | 'calendario'>('lista');
  const [search, setSearch] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [selectedCategoryFilters, setSelectedCategoryFilters] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [entryToDelete, setEntryToDelete] = useState<JournalEntry | null>(null);

  const filteredEntries = entries.filter(e => {
    const matchesSearch = e.notes.toLowerCase().includes(search.toLowerCase()) ||
      e.gratitudes.some(g => g.toLowerCase().includes(search.toLowerCase()));

    const matchesCategories = selectedCategoryFilters.length === 0 ||
      e.categories.some(cat => selectedCategoryFilters.includes(cat));

    return matchesSearch && matchesCategories;
  });

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex justify-center items-center">
        <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Histórico</h2>
      </header>

      <div className="bg-[var(--bg-secondary)] p-1.5 rounded-2xl flex">
        <button
          onClick={() => setView('lista')}
          className={cn("flex-1 py-3 rounded-xl text-sm font-bold transition-all", view === 'lista' ? "bg-[var(--brand-green)] text-white shadow-sm" : "text-[var(--text-muted)]")}
        >
          Lista
        </button>
        <button
          onClick={() => setView('calendario')}
          className={cn("flex-1 py-3 rounded-xl text-sm font-bold transition-all", view === 'calendario' ? "bg-[var(--brand-green)] text-white shadow-sm" : "text-[var(--text-muted)]")}
        >
          Calendário
        </button>
      </div>

      {view === 'lista' ? (
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
            <input
              type="text"
              placeholder="Buscar nas memórias..."
              className="w-full pl-12 pr-6 py-4 bg-[var(--bg-secondary)] rounded-2xl border-none focus:ring-2 focus:ring-[var(--brand-green)]/20 outline-none text-[var(--text-primary)]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCategoryFilters([])}
              className={cn(
                "px-6 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all",
                selectedCategoryFilters.length === 0
                  ? "bg-[var(--brand-green)] text-white border-[var(--brand-green)]"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-transparent"
              )}
            >
              Todos
            </button>
            {categories.map(cat => (
              <button
                key={cat.id || cat.name}
                onClick={() => {
                  if (selectedCategoryFilters.includes(cat.name)) {
                    setSelectedCategoryFilters(selectedCategoryFilters.filter(c => c !== cat.name));
                  } else {
                    setSelectedCategoryFilters([...selectedCategoryFilters, cat.name]);
                  }
                }}
                className={cn(
                  "px-6 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all",
                  selectedCategoryFilters.includes(cat.name)
                    ? "bg-[var(--brand-green)] text-white border-[var(--brand-green)]"
                    : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-transparent"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="space-y-8 relative before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-px before:bg-[var(--border-color)]">
            {filteredEntries.map((entry, i) => (
              <div key={entry.id} className="relative pl-10">
                <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full bg-[var(--bg-card)] border-4 border-[var(--brand-green)] z-10 shadow-sm" />
                <Card
                  key={entry.id}
                  className="bg-[var(--bg-card-alt)] border-none cursor-pointer active:scale-[0.98] transition-all hover:bg-[var(--bg-secondary)]"
                  onClick={() => setSelectedEntry(entry)}
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">
                        {isSameDay(new Date(entry.date), new Date()) ? 'HOJE' : format(new Date(entry.date), "EEEE, HH:mm", { locale: ptBR })}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEntryToDelete(entry);
                        }}
                        className="p-1 text-[var(--text-faint)] hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-lg font-serif italic text-[var(--text-primary)] leading-relaxed line-clamp-2">
                      "{entry.gratitudes[0] || entry.notes.substring(0, 100) + '...'}"
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {entry.categories.map(cat => (
                        <span key={cat} className="px-3 py-1 bg-[var(--bg-card)] rounded-full text-[10px] font-bold text-[var(--text-muted)] tracking-wider uppercase border border-[var(--border-color)]">
                          #{cat.toLowerCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex justify-between items-center px-2">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="text-[var(--text-muted)]"><ArrowLeft size={20} /></button>
            <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">{format(currentMonth, "MMMM yyyy", { locale: ptBR })}</h3>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="text-[var(--text-muted)] rotate-180"><ArrowLeft size={20} /></button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => (
              <div key={d} className="text-[10px] font-bold text-[var(--text-faint)] py-2 uppercase tracking-widest">{d}</div>
            ))}
            {monthDays.map((day, i) => {
              const entry = entries.find(e => isSameDay(new Date(e.date), day));
              const isCurrentMonth = day.getMonth() === currentMonth.getMonth();
              const isToday = isSameDay(day, new Date());
              const isSelected = isSameDay(day, selectedDate);

              return (
                <div
                  key={i}
                  className="aspect-square flex flex-col items-center justify-center relative cursor-pointer"
                  onClick={() => setSelectedDate(day)}
                >
                  <span className={cn(
                    "text-sm font-medium w-8 h-8 flex items-center justify-center rounded-full transition-all",
                    !isCurrentMonth ? "text-[var(--text-faint)]" : "text-[var(--text-secondary)]",
                    isToday ? "bg-[var(--brand-green)] text-white shadow-lg" : "",
                    isSelected && !isToday ? "border-2 border-[var(--brand-green)] text-[var(--brand-green)]" : ""
                  )}>
                    {format(day, 'd')}
                  </span>
                  {entry && (
                    <div className="absolute bottom-1 w-1 h-1 rounded-full bg-[var(--brand-green)]" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-6 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[var(--brand-green)]" /> Feliz / Energizado
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-400" /> Calmo / Sereno
            </div>
          </div>

          <section className="space-y-4">
            <h4 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.3em] uppercase">Registros de {format(selectedDate, "d 'de' MMMM", { locale: ptBR })}</h4>
            {entries.filter(e => isSameDay(new Date(e.date), selectedDate)).length > 0 ? (
              entries.filter(e => isSameDay(new Date(e.date), selectedDate)).map(entry => (
                <Card
                  key={entry.id}
                  className="bg-[var(--bg-card-alt)] border-none cursor-pointer active:scale-[0.98] transition-all hover:bg-[var(--bg-secondary)]"
                  onClick={() => setSelectedEntry(entry)}
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">
                        {format(new Date(entry.date), "HH:mm")}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEntryToDelete(entry);
                        }}
                        className="p-1 text-[var(--text-faint)] hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-lg font-serif italic text-[var(--text-primary)] leading-relaxed line-clamp-2">
                      "{entry.gratitudes[0] || entry.notes.substring(0, 100) + '...'}"
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {entry.categories.map(cat => (
                        <span key={cat} className="px-3 py-1 bg-[var(--bg-card)] rounded-full text-[10px] font-bold text-[var(--text-muted)] tracking-wider uppercase border border-[var(--border-color)]">
                          #{cat.toLowerCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <p className="text-center text-[var(--text-faint)] py-12 italic border-2 border-dashed border-[var(--border-color)] rounded-[32px]">
                Nenhuma reflexão neste dia.
              </p>
            )}
          </section>
        </div>
      )}

      <AnimatePresence>
        {entryToDelete && (
          <div className="fixed inset-0 bg-[var(--overlay-bg)] backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[var(--modal-bg)] rounded-[40px] p-8 w-full max-w-sm shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <Trash2 size={32} />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Excluir Registro?</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Esta ação excluirá permanentemente sua memória de gratidão. Não é possível desfazer.
                </p>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <button
                  onClick={() => {
                    if (entryToDelete.id) {
                      onDelete(entryToDelete.id);
                    }
                    setEntryToDelete(null);
                  }}
                  className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold shadow-xl shadow-red-200 active:scale-95 transition-all"
                >
                  Confirmar Exclusão
                </button>
                <button
                  onClick={() => setEntryToDelete(null)}
                  className="w-full py-4 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-2xl font-bold active:scale-95 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BottomSheet
        isOpen={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        title="Detalhes da Reflexão"
      >
        {selectedEntry && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-[var(--bg-accent)] rounded-2xl flex items-center justify-center">
                  <MoodIcon mood={selectedEntry.mood} size={28} active />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Humor</p>
                  <h4 className="text-xl font-serif font-bold text-[var(--text-primary)] capitalize">{selectedEntry.mood}</h4>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">{format(new Date(selectedEntry.date), "EEEE", { locale: ptBR })}</p>
                <p className="text-sm font-serif font-bold text-[var(--text-primary)]">{format(new Date(selectedEntry.date), "d 'de' MMMM, HH:mm", { locale: ptBR })}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h5 className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Gratidões do Dia</h5>
              <div className="space-y-3">
                {selectedEntry.gratitudes.map((g, i) => (
                  <div key={i} className="flex gap-4 items-start bg-[var(--bg-secondary)] p-4 rounded-2xl">
                    <span className="w-6 h-6 rounded-full bg-[var(--brand-green)] text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                    <p className="font-serif italic text-[var(--text-primary)] leading-relaxed">{g}</p>
                  </div>
                ))}
              </div>
            </div>

            {selectedEntry.notes && (
              <div className="space-y-4">
                <h5 className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase flex items-center gap-2">
                  <Edit2 size={12} /> Nota Livre
                </h5>
                <div className="bg-[var(--bg-card-alt)] p-6 rounded-[32px] border border-[var(--border-color)] shadow-sm">
                  <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap italic">
                    "{selectedEntry.notes}"
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-4">
              {selectedEntry.categories.map(cat => (
                <span key={cat} className="px-4 py-2 bg-[var(--bg-secondary)] rounded-full text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)]">
                  #{cat}
                </span>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
};

const ProfileScreen = ({ user, profile, onLogout, onNavigate, darkMode, onToggleDark }: {
  user: FirebaseUser,
  profile: UserProfile | null,
  onLogout: () => void,
  onNavigate: (screen: string) => void,
  darkMode: boolean,
  onToggleDark: () => void
}) => {
  const menuItems = [
    { id: 'stats', icon: Activity, label: 'Minhas Estatísticas', color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 'categories', icon: Heart, label: 'Minhas Categorias', color: 'text-emerald-500', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex justify-center items-center h-12">
        <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Perfil</h2>
      </header>

      <div className="flex flex-col items-center text-center space-y-4">
        <div className="w-32 h-32 rounded-[40px] overflow-hidden border-4 border-[var(--img-border)] shadow-xl">
          <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="Profile" referrerPolicy="no-referrer" />
        </div>
        <div>
          <h3 className="text-3xl font-serif font-bold text-[var(--text-primary)]">{profile?.displayName || user.displayName || 'Usuário'}</h3>
        </div>
      </div>

      <div className="space-y-6">
        <h4 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.3em] uppercase">Configurações Gerais</h4>
        <Card className="p-2 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="w-full flex items-center justify-between p-4 hover:bg-[var(--bg-secondary)] rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-all group-hover:scale-110", item.bg, item.color)}>
                  <item.icon size={20} />
                </div>
                <span className="font-medium text-[var(--text-secondary)]">{item.label}</span>
              </div>
              <ChevronRight size={18} className="text-[var(--text-faint)]" />
            </button>
          ))}
          <div className="w-full flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-[var(--bg-secondary)] rounded-xl flex items-center justify-center text-[var(--text-secondary)]">
                <Moon size={20} />
              </div>
              <span className="font-medium text-[var(--text-secondary)]">Tema Escuro</span>
            </div>
            <div
              onClick={onToggleDark}
              className={cn(
                "w-12 h-7 rounded-full relative p-1 cursor-pointer transition-colors",
                darkMode ? "bg-[var(--brand-green)]" : "bg-[var(--toggle-bg)]"
              )}
            >
              <motion.div
                animate={{ x: darkMode ? 20 : 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className="w-5 h-5 bg-white rounded-full shadow-sm"
              />
            </div>
          </div>
        </Card>
      </div>

      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 py-4 text-red-400 font-bold hover:bg-red-50/50 rounded-2xl transition-all"
      >
        <LogOut size={20} />
        Sair da conta
      </button>

      <div className="text-center space-y-1 pt-4">
        <p className="text-[8px] font-bold text-[var(--text-faint)] tracking-[0.3em] uppercase">Versão 1.0.12 - Feito com intenção</p>
      </div>
    </div>
  );
};

const GoalsScreen = ({ profile, onUpdateGoals, onBack }: { profile: UserProfile | null, onUpdateGoals: (h: number, s: number) => void, onBack: () => void }) => {
  const [hydration, setHydration] = useState(profile?.hydrationGoal || 2.4);
  const [sleep, setSleep] = useState(profile?.sleepGoal || 8);

  return (
    <div className="pb-32 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex items-center gap-4">
        <button onClick={onBack} className="p-3 bg-[var(--bg-card)] rounded-2xl shadow-sm border border-[var(--border-color)] text-[var(--text-muted)]">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Configurações</h2>
      </header>

      <div className="space-y-4">
        <h3 className="text-3xl font-serif font-bold text-[var(--text-primary)]">Metas de Bem-estar</h3>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          O equilíbrio entre o corpo e a mente começa com pequenos rituais diários. Definir metas realistas de hidratação e descanso transforma sua rotina em um ato de autocuidado consciente.
        </p>
      </div>

      <div className="space-y-6">
        <Card className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center">
              <Droplets size={24} />
            </div>
            <div>
              <h4 className="font-serif font-bold text-lg text-[var(--text-primary)]">Meta de Hidratação Diária</h4>
              <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Recomendação: 2L a 3L</p>
            </div>
          </div>
          <div className="text-center space-y-6">
            <span className="text-6xl font-serif font-bold text-[var(--text-primary)]">{hydration.toFixed(1)}<span className="text-2xl ml-1">L</span></span>
            <div className="flex items-center gap-4">
              <button onClick={() => setHydration(Math.max(0, hydration - 0.1))} className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] shadow-sm">-</button>
              <input
                type="range"
                min="0" max="5" step="0.1"
                value={hydration}
                onChange={(e) => setHydration(parseFloat(e.target.value))}
                className="flex-1 h-1.5 bg-[var(--progress-track)] rounded-full appearance-none accent-[var(--brand-green)]"
              />
              <button onClick={() => setHydration(Math.min(5, hydration + 0.1))} className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] shadow-sm">+</button>
            </div>
          </div>
        </Card>

        <Card className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-50 text-purple-500 rounded-2xl flex items-center justify-center">
              <Moon size={24} />
            </div>
            <div>
              <h4 className="font-serif font-bold text-lg text-[var(--text-primary)]">Meta de Sono Ideal</h4>
              <p className="text-[10px] font-bold text-[var(--text-muted)] tracking-widest uppercase">Recomendação: 7H a 9H</p>
            </div>
          </div>
          <div className="text-center space-y-6">
            <span className="text-6xl font-serif font-bold text-[var(--text-primary)]">{sleep}<span className="text-2xl ml-1">h</span></span>
            <div className="flex items-center gap-4">
              <button onClick={() => setSleep(Math.max(0, sleep - 1))} className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] shadow-sm">-</button>
              <input
                type="range"
                min="0" max="12" step="1"
                value={sleep}
                onChange={(e) => setSleep(parseInt(e.target.value))}
                className="flex-1 h-1.5 bg-[var(--progress-track)] rounded-full appearance-none accent-[var(--brand-green)]"
              />
              <button onClick={() => setSleep(Math.min(12, sleep + 1))} className="w-10 h-10 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] shadow-sm">+</button>
            </div>
          </div>
        </Card>
      </div>

      <Button onClick={() => onUpdateGoals(hydration, sleep)} className="w-full py-5 text-lg shadow-xl shadow-[var(--brand-green)]/20">Salvar Alterações</Button>
      <p className="text-center text-[10px] font-bold text-[var(--text-faint)] tracking-widest uppercase">Última atualização: Hoje, 08:30</p>
    </div>
  );
};

const StatisticsScreen = ({ entries }: { entries: JournalEntry[] }) => {
  const [period, setPeriod] = useState<'Semana' | 'Mês' | 'Ano'>('Semana');

  const stats = useMemo(() => {
    const now = new Date();
    const filteredEntries = entries.filter(e => {
      const entryDate = new Date(e.date);
      if (period === 'Semana') return entryDate >= subDays(now, 7);
      if (period === 'Mês') return entryDate >= subDays(now, 30);
      if (period === 'Ano') return entryDate >= subDays(now, 365);
      return true;
    });

    // Mood data - Grouped by period
    const moodMap = { triste: 1, reflexivo: 2, calmo: 3, feliz: 4, radiante: 5 };

    let moodTrend: { name: string, mood: number }[] = [];

    if (period === 'Ano') {
      // Group by Month
      const groups: Record<string, { total: number, count: number }> = {};
      filteredEntries.forEach(e => {
        const monthKey = format(new Date(e.date), 'MMM', { locale: ptBR }).toUpperCase();
        if (!groups[monthKey]) groups[monthKey] = { total: 0, count: 0 };
        groups[monthKey].total += moodMap[e.mood];
        groups[monthKey].count += 1;
      });
      moodTrend = Object.entries(groups).map(([name, data]) => ({
        name,
        mood: parseFloat((data.total / data.count).toFixed(1))
      })).reverse();
    } else {
      // Group by Day (for Week and Month)
      const groups: Record<string, { total: number, count: number }> = {};
      filteredEntries.forEach(e => {
        const dayKey = format(new Date(e.date), 'dd/MM');
        if (!groups[dayKey]) groups[dayKey] = { total: 0, count: 0 };
        groups[dayKey].total += moodMap[e.mood];
        groups[dayKey].count += 1;
      });
      moodTrend = Object.entries(groups).map(([name, data]) => ({
        name,
        mood: parseFloat((data.total / data.count).toFixed(1))
      })).reverse();
    }

    // Category distribution
    const catCounts = filteredEntries.reduce((acc, entry) => {
      entry.categories.forEach(cat => {
        acc[cat] = (acc[cat] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    const categoryData = Object.entries(catCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Summary stats
    const totalGratitudes = filteredEntries.reduce((acc, e) => acc + e.gratitudes.length, 0);
    const topCategory = categoryData[0]?.name || 'Nenhuma';
    const avgGratitudes = filteredEntries.length > 0 ? (totalGratitudes / filteredEntries.length).toFixed(1) : 0;

    return { moodTrend, categoryData, totalGratitudes, topCategory, avgGratitudes, catCounts };
  }, [entries, period]);

  return (
    <div className="pb-40 pt-8 px-6 space-y-8 max-w-md mx-auto">
      <header className="flex items-center justify-center">
        <h2 className="text-2xl font-serif font-bold text-[var(--text-primary)]">Minhas Estatísticas</h2>
      </header>

      <div className="bg-[var(--bg-secondary)] p-1.5 rounded-2xl flex">
        {(['Semana', 'Mês', 'Ano'] as const).map(t => (
          <button
            key={t}
            onClick={() => setPeriod(t)}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              period === t ? "bg-[var(--bg-card)] text-[var(--brand-green)] shadow-sm" : "text-[var(--text-muted)]"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Tendência de Humor</h3>
        <Card className="h-64 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.moodTrend}>
              <defs>
                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4B5E40" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4B5E40" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#ccc' }} />
              <YAxis hide domain={[0, 6]} />
              <Tooltip />
              <Area type="monotone" dataKey="mood" stroke="#4B5E40" strokeWidth={3} fillOpacity={1} fill="url(#colorMood)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </section>

      <div className="grid grid-cols-2 gap-4">
        <Card className="space-y-2 bg-[var(--bg-accent)] border-none">
          <div className="flex items-center gap-2 text-[var(--brand-green)]">
            <Heart size={16} />
            <span className="text-[10px] font-bold tracking-widest uppercase">Total</span>
          </div>
          <p className="text-3xl font-serif font-bold text-[var(--brand-green)]">{stats.totalGratitudes}</p>
          <p className="text-[10px] font-bold text-[var(--brand-green)]/60 uppercase tracking-wider">Gratidões no período</p>
        </Card>
        <Card className="space-y-2 bg-[var(--bg-accent-purple)] border-none">
          <div className="flex items-center gap-2 text-[var(--brand-purple)]">
            <Activity size={16} />
            <span className="text-[10px] font-bold tracking-widest uppercase">Média de gratidões</span>
          </div>
          <p className="text-3xl font-serif font-bold text-[var(--brand-purple)]">{stats.avgGratitudes}</p>
          <p className="text-[10px] font-bold text-[var(--brand-purple)]/60 uppercase tracking-wider">Por registro</p>
        </Card>
      </div>

      <section className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Frequência por Categoria</h3>
        <Card className="p-6">
          <div className="space-y-4">
            {stats.categoryData.length > 0 ? stats.categoryData.map((item) => (
              <div key={item.name} className="space-y-2">
                <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <span>{item.name}</span>
                  <span>{item.count}</span>
                </div>
                <div className="w-full h-2 bg-[var(--progress-track)] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(item.count / stats.totalGratitudes) * 100}%` }}
                    className="h-full bg-[var(--brand-green)]"
                  />
                </div>
              </div>
            )) : (
              <p className="text-center text-[var(--text-muted)] italic text-sm py-4">Nenhum dado neste período</p>
            )}
          </div>
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-serif font-bold text-[var(--text-primary)]">Tags em Destaque</h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(stats.catCounts).length > 0 ? Object.entries(stats.catCounts).map(([tag, count]) => (
            <span key={tag} className="px-4 py-2 rounded-full text-[10px] font-bold border border-[var(--border-color)] bg-[var(--bg-card-alt)] text-[var(--text-secondary)] uppercase tracking-wider">
              #{tag} ({count})
            </span>
          )) : (
            <p className="text-center text-[var(--text-muted)] italic text-sm w-full py-4">Nenhuma tag utilizada</p>
          )}
        </div>
      </section>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  const calculateStreak = useCallback((journalEntries: JournalEntry[]) => {
    if (journalEntries.length === 0) return 0;
    const uniqueDays = Array.from(new Set(journalEntries.map(e => e.date.split('T')[0]))).sort().reverse();

    let streak = 0;
    let currentDate = new Date();
    const todayStr = currentDate.toISOString().split('T')[0];

    if (uniqueDays[0] !== todayStr) {
      const yesterday = subDays(new Date(), 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      if (uniqueDays[0] !== yesterdayStr) return 0;
      currentDate = yesterday;
    }

    for (const dayStr of uniqueDays) {
      const expectedDateStr = currentDate.toISOString().split('T')[0];
      if (dayStr === expectedDateStr) {
        streak++;
        currentDate = subDays(currentDate, 1);
      } else {
        break;
      }
    }
    return streak;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const profileRef = doc(db, 'users', u.uid);
        const profileSnap = await getDoc(profileRef);
        let currentProfile: UserProfile | null = null;

        if (profileSnap.exists()) {
          currentProfile = profileSnap.data() as UserProfile;
          setProfile(currentProfile);
        } else {
          currentProfile = {
            uid: u.uid,
            displayName: u.displayName,
            email: u.email,
            photoURL: u.photoURL,
            streak: 0,
            totalGratitudes: 0,
            hydrationGoal: 2.4,
            sleepGoal: 8,
            createdAt: new Date().toISOString()
          };
          await setDoc(profileRef, currentProfile);
          setProfile(currentProfile);
        }

        // Listen for entries
        const entriesQuery = query(
          collection(db, 'users', u.uid, 'entries'),
          orderBy('date', 'desc'),
          limit(50)
        );
        onSnapshot(entriesQuery, async (snap) => {
          const e = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as JournalEntry));
          setEntries(e);

          // Auto-correct streak if needed
          const correctStreak = calculateStreak(e);
          if (currentProfile && currentProfile.streak !== correctStreak) {
            await updateDoc(profileRef, { streak: correctStreak });
            setProfile(prev => prev ? { ...prev, streak: correctStreak } : null);
          }
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'entries'));

        // Listen for categories
        const categoriesQuery = query(
          collection(db, 'users', u.uid, 'categories'),
          orderBy('createdAt', 'asc')
        );
        onSnapshot(categoriesQuery, async (snap) => {
          const cats = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
          if (cats.length === 0) {
            const defaults = ['Família', 'Trabalho', 'Saúde', 'Natureza'];
            for (const name of defaults) {
              await addDoc(collection(db, 'users', u.uid, 'categories'), {
                uid: u.uid,
                name,
                icon: 'Heart',
                createdAt: new Date().toISOString()
              });
            }
          }
          setCategories(cats);
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'categories'));
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [calculateStreak]);

  const handleAddHydration = async (ml: number) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const todayEntry = entries.find(e => e.date.startsWith(today));

    if (todayEntry) {
      const entryRef = doc(db, 'users', user.uid, 'entries', todayEntry.id!);
      await updateDoc(entryRef, { hydration_ml: todayEntry.hydration_ml + ml });
    } else {
      const entriesRef = collection(db, 'users', user.uid, 'entries');
      await addDoc(entriesRef, {
        uid: user.uid,
        date: new Date().toISOString(),
        mood: 'calmo',
        gratitudes: [],
        notes: '',
        categories: [],
        hydration_ml: ml,
        sleep_hours: 0,
        createdAt: new Date().toISOString()
      });
    }
  };

  const handleSaveEntry = async (entry: Partial<JournalEntry>) => {
    if (!user) return;
    try {
      const entriesRef = collection(db, 'users', user.uid, 'entries');
      const now = new Date().toISOString();
      await addDoc(entriesRef, {
        ...entry,
        uid: user.uid,
        createdAt: now
      });

      const today = new Date();
      const lastEntry = entries[0];
      const hasEntryToday = lastEntry && isSameDay(new Date(lastEntry.date), today);

      const profileRef = doc(db, 'users', user.uid);
      const updates: any = {
        totalGratitudes: (profile?.totalGratitudes || 0) + 1,
      };

      if (!hasEntryToday) {
        const yesterday = subDays(today, 1);
        const hasEntryYesterday = lastEntry && isSameDay(new Date(lastEntry.date), yesterday);
        updates.streak = hasEntryYesterday ? (profile?.streak || 0) + 1 : 1;
      }

      await updateDoc(profileRef, updates);
      setActiveTab('home');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'entries');
    }
  };

  const handleUpdateGoals = async (h: number, s: number) => {
    if (!user) return;
    const profileRef = doc(db, 'users', user.uid);
    await updateDoc(profileRef, { hydrationGoal: h, sleepGoal: s });
    setProfile(prev => prev ? { ...prev, hydrationGoal: h, sleepGoal: s } : null);
    setActiveTab('profile');
  };

  const handleAddSleep = async (hours: number) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const todayEntry = entries.find(e => e.date.startsWith(today));

    if (todayEntry) {
      const entryRef = doc(db, 'users', user.uid, 'entries', todayEntry.id!);
      await updateDoc(entryRef, { sleep_hours: hours });
    } else {
      const entriesRef = collection(db, 'users', user.uid, 'entries');
      await addDoc(entriesRef, {
        uid: user.uid,
        date: new Date().toISOString(),
        mood: 'calmo',
        gratitudes: [],
        notes: '',
        categories: [],
        hydration_ml: 0,
        sleep_hours: hours,
        createdAt: new Date().toISOString()
      });
    }
  };

  const handleCreateCategory = async (name: string) => {
    if (!user) return;
    try {
      const categoriesRef = collection(db, 'users', user.uid, 'categories');
      await addDoc(categoriesRef, {
        uid: user.uid,
        name,
        icon: 'Heart',
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'categories');
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (!user || !category.id) return;
    try {
      // 1. Delete category document
      const categoryRef = doc(db, 'users', user.uid, 'categories', category.id);
      await deleteDoc(categoryRef);

      // 2. Remove category from all entries
      const entriesRef = collection(db, 'users', user.uid, 'entries');
      const q = query(entriesRef, where('categories', 'array-contains', category.name));
      const querySnapshot = await getDocs(q);

      for (const entryDoc of querySnapshot.docs) {
        const entryData = entryDoc.data() as JournalEntry;
        const updatedCategories = entryData.categories.filter(c => c !== category.name);
        await updateDoc(entryDoc.ref, { categories: updatedCategories });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'categories');
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    try {
      const entryRef = doc(db, 'users', user.uid, 'entries', entryId);
      const entrySnap = await getDoc(entryRef);

      if (entrySnap.exists()) {
        const entryData = entrySnap.data() as JournalEntry;
        const totalGratitudesInEntry = entryData.gratitudes.length;

        // 1. Delete the entry document
        await deleteDoc(entryRef);

        // 2. Update user profile (total gratitudes)
        const profileRef = doc(db, 'users', user.uid);
        const newTotal = Math.max(0, (profile?.totalGratitudes || 0) - totalGratitudesInEntry);
        await updateDoc(profileRef, { totalGratitudes: newTotal });
        setProfile(prev => prev ? { ...prev, totalGratitudes: newTotal } : null);

        // Streak will be auto-corrected by the onSnapshot listener in useEffect
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'entries');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-[var(--brand-green)]/20 border-t-[var(--brand-green)] rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={() => { }} />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] font-sans text-[var(--text-primary)] transition-colors duration-300">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'home' && (
            <HomeScreen
              user={user}
              profile={profile}
              entries={entries}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'history' && <HistoryScreen entries={entries} categories={categories} onDelete={handleDeleteEntry} />}
          {activeTab === 'register' && <RegisterScreen categories={categories} onSave={handleSaveEntry} onNavigate={setActiveTab} />}
          {activeTab === 'profile' && (
            <ProfileScreen
              user={user}
              profile={profile}
              onLogout={() => signOut(auth)}
              onNavigate={setActiveTab}
              darkMode={darkMode}
              onToggleDark={() => setDarkMode(!darkMode)}
            />
          )}
          {activeTab === 'goals' && (
            <GoalsScreen
              profile={profile}
              onUpdateGoals={handleUpdateGoals}
              onBack={() => setActiveTab('profile')}
            />
          )}
          {activeTab === 'stats' && <StatisticsScreen entries={entries} />}
          {activeTab === 'categories' && (
            <CategoriesScreen
              categories={categories}
              onAdd={handleCreateCategory}
              onDelete={handleDeleteCategory}
              onBack={() => setActiveTab('profile')}
            />
          )}
          {activeTab === 'notifications' && (
            <NotificationsScreen onBack={() => setActiveTab('profile')} />
          )}
        </motion.div>
      </AnimatePresence>

      {(activeTab === 'home' || activeTab === 'history' || activeTab === 'register' || activeTab === 'profile' || activeTab === 'categories' || activeTab === 'stats') && (
        <>
          <Navbar activeTab={activeTab === 'categories' ? '' : activeTab} setActiveTab={setActiveTab} />
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: activeTab === 'register' ? 0 : 1,
              opacity: activeTab === 'register' ? 0 : 1
            }}
            onClick={() => setActiveTab('register')}
            className="fixed bottom-32 right-6 w-16 h-16 bg-[var(--brand-purple)] rounded-full shadow-2xl z-50 flex items-center justify-center text-white active:scale-95 transition-all shadow-[var(--brand-purple)]/40"
          >
            <Plus size={32} />
          </motion.button>
        </>
      )}
    </div>
  );
}
