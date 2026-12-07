import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';

export const EduReachCrest: React.FC<{ className?: string }> = ({ className = 'w-28 h-24' }) => (
  <svg
    viewBox="0 0 140 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Open Book */}
    <path
      d="M22 68C38 62 56 64 70 74C84 64 102 62 118 68V104C102 98 84 100 70 108C56 100 38 98 22 104V68Z"
      fill="#FFFFFF"
      stroke="#142B52"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path
      d="M70 74V108"
      stroke="#142B52"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M32 76C44 72 55 74 62 79M32 86C44 82 55 84 62 89M108 76C96 72 85 74 78 79M108 86C96 82 85 84 78 89"
      stroke="#4A90E2"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Graduation Cap */}
    <path
      d="M70 16L118 36L70 56L22 36L70 16Z"
      fill="#142B52"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M44 45V62C44 68 56 73 70 73C84 73 96 68 96 62V45"
      fill="#26408B"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Gold Tassel */}
    <path d="M104 42V74" stroke="#F5B82E" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="104" cy="76" r="5" fill="#F5B82E" />
  </svg>
);

export const SplashScreen: React.FC = () => {
  const { setStage, isAuthenticated } = useEduReach();

  useEffect(() => {
    if (isAuthenticated) {
      setStage('main');
      return;
    }
    const timer = window.setTimeout(() => {
      setStage('onboarding');
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, setStage]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-between bg-[#F5F7FA] dark:bg-[#0B1324] pb-10">
      {/* Curved Royal-Blue Top Arc matching Figma Splash */}
      <div className="w-full relative overflow-hidden">
        <div className="w-full h-56 sm:h-64 bg-gradient-to-br from-[#142B52] via-[#2B4499] to-[#3D52D5] rounded-b-[48%] flex flex-col items-center justify-end pb-6 shadow-sm">
          <EduReachCrest className="w-32 h-28" />
        </div>
        <button
          type="button"
          onClick={() => setStage('onboarding')}
          className="absolute top-4 right-5 text-xs font-medium text-white/90 hover:text-white min-h-[44px] px-3 whitespace-nowrap"
        >
          Skip intro
        </button>
      </div>

      <div className="flex flex-col items-center text-center max-w-md px-6 my-8">
        <h1 className="text-4xl font-bold tracking-tight text-[#142B52] dark:text-white mb-2">
          EduReach
        </h1>
        <p className="text-sm font-medium text-[#7B8794] dark:text-slate-300 tracking-wide">
          Learn · Access · Achieve
        </p>
      </div>

      <div className="w-full max-w-xs px-6 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => setStage('onboarding')}
          className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <p className="text-xs text-[#7B8794] dark:text-slate-400">
          Your next chapter starts here
        </p>
      </div>
    </main>
  );
};

interface Slide {
  title: string;
  description: string;
  buttonLabel: string;
  image: string;
  alt: string;
}

const ONBOARDING_SLIDES: Slide[] = [
  {
    title: 'Welcome to EduReach!',
    description:
      'Your gateway to scholarships, learning resources and education opportunities.',
    buttonLabel: 'Get Started',
    image: '/src/assets/images/onboarding_discover_1796640548125.jpg',
    alt: 'Students celebrating educational opportunities illustration',
  },
  {
    title: 'Discover opportunities.',
    description:
      'Find Scholarships, programs and opportunities tailored for you.',
    buttonLabel: 'Next',
    image: '/src/assets/images/onboarding_scholarships_1796640547850.jpg',
    alt: 'Student discovering scholarship opportunities illustration',
  },
  {
    title: 'Learn, Grow and succeed.',
    description:
      'Access quality learning resources, develop new skills and prepare yourself for a brighter future.',
    buttonLabel: 'Next',
    image: '/src/assets/images/onboarding_learning_1796640548014.jpg',
    alt: 'Students collaborating and learning together illustration',
  },
];

export const OnboardingScreen: React.FC = () => {
  const { setStage } = useEduReach();
  const [step, setStep] = useState(0);
  const current = ONBOARDING_SLIDES[step];
  const isLast = step === ONBOARDING_SLIDES.length - 1;

  return (
    <main className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1324] flex flex-col justify-between px-6 py-8">
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <span className="text-lg font-bold text-[#142B52] dark:text-white">
          EduReach
        </span>
        <button
          type="button"
          onClick={() => setStage('auth')}
          className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#7B8794] hover:text-[#142B52] dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap"
        >
          Skip
        </button>
      </div>

      <div className="w-full max-w-5xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 overflow-hidden">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F5F7FA] dark:bg-slate-800 flex items-center justify-center">
            <img
              src={current.image}
              alt={current.alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col items-start text-left max-w-lg">
          <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF] mb-2 tabular-nums">
            Step {step + 1} of {ONBOARDING_SLIDES.length}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#142B52] dark:text-white leading-tight mb-4">
            {current.title}
          </h1>
          <p className="text-base text-[#7B8794] dark:text-slate-300 leading-relaxed mb-8">
            {current.description}
          </p>

          <div className="flex items-center gap-2 mb-8" aria-label="Onboarding progress">
            {ONBOARDING_SLIDES.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === step
                    ? 'w-8 bg-[#3D52D5] dark:bg-[#4A90E2]'
                    : 'w-2.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="w-full flex items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="min-h-[48px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-[#202B3C] dark:text-slate-200 font-medium text-sm flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  setStage('auth');
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="flex-1 min-h-[48px] px-6 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>{current.buttonLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="w-full max-w-5xl mx-auto text-center lg:text-left text-xs text-[#7B8794] dark:text-slate-400">
        EduReach · Learn · Access · Achieve
      </div>
    </main>
  );
};
