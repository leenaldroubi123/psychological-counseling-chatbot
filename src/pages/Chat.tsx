
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChatProvider } from "@/contexts/ChatContext";
import ChatSidebar from "@/components/ChatSidebar";
import ChatArea from "@/components/ChatArea";
import ProfileDialog from "@/components/ProfileDialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Globe, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const Chat = () => {
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        navigate("/auth");
      } else {
        setUser(data.user);
      }
    };
    
    checkAuth();
  }, [navigate]);

  return (
    <ChatProvider>
      <div className="h-screen w-full flex bg-background">
        {/* Sidebar - Fixed position */}
        <ChatSidebar />
        
        {/* Main Chat Area - Flexible layout */}
        <div className="flex-1 flex flex-col ml-64 min-h-0">
          {/* Header - Fixed at top */}
          <header className="border-b px-6 py-4 flex items-center justify-between flex-shrink-0 bg-background z-10">
            <h1 className="text-xl font-semibold">LunaChat</h1>
            
            <div className="flex items-center gap-2">
              {/* Language Selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Globe className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setLanguage("en")}>
                    <span className={language === "en" ? "font-bold" : ""}>English</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLanguage("tr")}>
                    <span className={language === "tr" ? "font-bold" : ""}>Türkçe</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLanguage("ar")}>
                    <span className={language === "ar" ? "font-bold" : ""}>العربية</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
              
              {/* User Profile */}
              <ProfileDialog />
            </div>
          </header>
          
          {/* Chat Content - Flexible and scrollable */}
          <div className="flex-1 min-h-0 bg-background">
            <ChatArea />
          </div>
        </div>
      </div>
    </ChatProvider>
  );
};

export default Chat;