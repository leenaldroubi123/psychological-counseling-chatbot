
import { createContext, useState, useContext, useEffect, ReactNode } from "react";

type Language = "en" | "tr" | "ar";

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
}

const translations = {
  en: {
    welcome: "Welcome Back",
    createAccount: "Create Account",
    signIn: "Sign in to your account",
    signUp: "Create your account",
    email: "Email",
    password: "Password",
    firstName: "First Name",
    lastName: "Last Name",
    login: "Log In",
    signup: "Sign Up",
    haveAccount: "Already have an account?",
    needAccount: "Don't have an account?",
    startChat: "Start a new conversation",
    newChat: "New Chat",
    profile: "Profile",
    logout: "Logout",
    theme: "Theme",
    language: "Language"
  },
  tr: {
    welcome: "Tekrar Hoş Geldiniz",
    createAccount: "Hesap Oluştur",
    signIn: "Hesabınıza giriş yapın",
    signUp: "Hesabınızı oluşturun",
    email: "E-posta",
    password: "Şifre",
    firstName: "Ad",
    lastName: "Soyad",
    login: "Giriş Yap",
    signup: "Kaydol",
    haveAccount: "Zaten hesabınız var mı?",
    needAccount: "Hesabınız yok mu?",
    startChat: "Yeni konuşma başlat",
    newChat: "Yeni Sohbet",
    profile: "Profil",
    logout: "Çıkış",
    theme: "Tema",
    language: "Dil"
  },
  ar: {
    welcome: "مرحبًا بعودتك",
    createAccount: "إنشاء حساب",
    signIn: "تسجيل الدخول إلى حسابك",
    signUp: "إنشاء حسابك",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    firstName: "الاسم الأول",
    lastName: "اسم العائلة",
    login: "تسجيل الدخول",
    signup: "اشتراك",
    haveAccount: "لديك حساب بالفعل؟",
    needAccount: "ليس لديك حساب؟",
    startChat: "بدء محادثة جديدة",
    newChat: "محادثة جديدة",
    profile: "الملف الشخصي",
    logout: "تسجيل الخروج",
    theme: "المظهر",
    language: "اللغة"
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const savedLanguage = localStorage.getItem("language") as Language | null;
    if (savedLanguage === "en" || savedLanguage === "tr" || savedLanguage === "ar") {
      return savedLanguage;
    }
    const browserLanguage = navigator.language.split('-')[0];
    return browserLanguage === "tr" ? "tr" : browserLanguage === "ar" ? "ar" : "en";
  });

  useEffect(() => {
    localStorage.setItem("language", language);
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations[typeof language]] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
