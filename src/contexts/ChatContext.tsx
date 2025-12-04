
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Message {
  id: string;
  content: string;
  is_user: boolean;
  created_at: string;
}

interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface ChatContextType {
  messages: Message[];
  sessions: ChatSession[];
  currentSessionId: string | null;
  isLoading: boolean;
  voiceMode: boolean;
  createSession: (content: string) => Promise<string>;
  sendMessage: (content: string) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  updateSessionTitle: (sessionId: string, newTitle: string) => Promise<void>;
  clearMessages: () => void;
  sendAudioMessage: (audioBlob: Blob) => Promise<void>;
  textToSpeech: (text: string) => Promise<string>;
  setVoiceMode: (mode: boolean) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState(false);

  // Fetch user on mount
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUserId(data.user.id);
        fetchSessions(data.user.id);
      }
    };

    fetchUser();


    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_IN" && session?.user) {
          setUserId(session.user.id);
          fetchSessions(session.user.id);
        } else if (event === "SIGNED_OUT") {
          setUserId(null);
          setSessions([]);
          setMessages([]);
          setCurrentSessionId(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Fetch chat sessions for a user
  const fetchSessions = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error: any) {
      console.error("Error fetching sessions:", error.message);
    }
  };

  // Create a new chat session
  const createSession = async (firstMessage: string): Promise<string> => {
    if (!userId) throw new Error("User not authenticated");
    
    try {
      setIsLoading(true);
      
      // Create a new session with a temporary title
      const { data: sessionData, error: sessionError } = await supabase
        .from("chat_sessions")
        .insert([
          {
            user_id: userId,
            title: "New conversation", // Temporary title that will be updated on first message
          },
        ])
        .select();

      if (sessionError) throw sessionError;
      
      const newSessionId = sessionData[0].id;
      
      // Add the session to the state
      setSessions((prev) => [sessionData[0], ...prev]);
      
      // Set as current session
      setCurrentSessionId(newSessionId);
      setMessages([]);
      
      return newSessionId;
    } catch (error: any) {
      toast.error("Failed to create a new chat session");
      console.error("Error creating session:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Load messages from a specific session
  const loadSession = async (sessionId: string) => {
    try {
      setIsLoading(true);
      setCurrentSessionId(sessionId);
      
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });
        
      if (error) throw error;
      
      setMessages(data || []);
    } catch (error: any) {
      toast.error("Failed to load chat history");
      console.error("Error loading session:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete a chat session and its messages
  const deleteSession = async (sessionId: string) => {
    try {
      setIsLoading(true);
      
      // Delete messages first (due to foreign key constraint)
      const { error: messagesError } = await supabase
        .from("chat_messages")
        .delete()
        .eq("session_id", sessionId);
        
      if (messagesError) throw messagesError;
      
      // Then delete the session
      const { error: sessionError } = await supabase
        .from("chat_sessions")
        .delete()
        .eq("id", sessionId);
        
      if (sessionError) throw sessionError;
      
      // Update state
      setSessions((prev) => prev.filter((session) => session.id !== sessionId));
      
      if (currentSessionId === sessionId) {
        setCurrentSessionId(null);
        setMessages([]);
      }
      
      toast.success("Chat session deleted");
    } catch (error: any) {
      toast.error("Failed to delete chat session");
      console.error("Error deleting session:", error);
    } finally {
      setIsLoading(false);
    }
  };

   // Update session title
  const updateSessionTitle = async (sessionId: string, newTitle: string) => {
    try {
      setIsLoading(true);
      
      const { error } = await supabase
        .from("chat_sessions")
        .update({ title: newTitle, updated_at: new Date().toISOString() })
        .eq("id", sessionId);
        
      if (error) throw error;
      
      // Update state
      setSessions((prev) => 
        prev.map((session) => 
          session.id === sessionId 
            ? { ...session, title: newTitle, updated_at: new Date().toISOString() }
            : session
        )
      );
      
      toast.success("Chat renamed successfully");
    } catch (error: any) {
      toast.error("Failed to rename chat session");
      console.error("Error renaming session:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Send a text message to the backend
 const sendMessage = async (content: string, fromVoiceInput: boolean = false) => {
  if (!content.trim()) return;

  try {
    setIsLoading(true);

    let sessionId = currentSessionId;
    let isFirstMessage = false;

    // Eğer session yoksa oluştur
    if (!sessionId) {
      sessionId = await createSession(""); // sadece session aç
      isFirstMessage = true;
    } else {
      const userMessages = messages.filter((msg) => msg.is_user);
      isFirstMessage = userMessages.length === 0;
    }

    // Kullanıcı mesajını sadece sesli mesaj DEĞİLSE Supabase'e kaydet
if (!fromVoiceInput) {
  const { data: savedUserMessage, error: userSaveError } = await supabase
    .from("chat_messages")
    .insert([
      {
        content,
        is_user: true,
        session_id: sessionId,
      },
    ])
    .select()
    .single();

  if (userSaveError) throw userSaveError;

  setMessages((prev) => [...prev, savedUserMessage]);
} else {
  // 👇 Sesli mesajı da ekrana yaz
  setMessages((prev) => [
    ...prev,
    {
      id: crypto.randomUUID(),
      content,
      is_user: true,
      created_at: new Date().toISOString(),
    },
  ]);
}

    // Eğer ilk mesajsa, session başlığını güncelle
    if (isFirstMessage) {
      const title = content.length > 50 ? content.substring(0, 50) + "..." : content;

      await supabase
        .from("chat_sessions")
        .update({ title })
        .eq("id", sessionId);

      setSessions((prev) =>
        prev.map((session) =>
          session.id === sessionId ? { ...session, title } : session
        )
      );
    }

    // Flask backend'e gönder
    const response = await fetch("http://localhost:5000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: content, session_id: sessionId }),
    });

    if (!response.ok) throw new Error("Failed to get response from the chatbot");

    const data = await response.json();

    // Bot cevabını sadece UI'ye ekle (Supabase'e insert yapma!)
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        content: data.response,
        is_user: false,
        created_at: new Date().toISOString(),
      },
    ]);

    // TTS (isteğe bağlı)
    if (voiceMode && data.response && fromVoiceInput) {
      try {
        const audioUrl = await textToSpeech(data.response);
        const audio = new Audio(audioUrl);
        audio.play().catch(console.error);
        audio.onended = () => URL.revokeObjectURL(audioUrl);
      } catch (error) {
        console.error("Error playing TTS:", error);
      }
    }

    // Session updated_at güncelle
    await supabase
      .from("chat_sessions")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", sessionId);

    setCurrentSessionId(sessionId);
  } catch (error: any) {
    toast.error("Failed to send message");
    console.error("Error sending message:", error);
  } finally {
    setIsLoading(false);
  }
};

  
      
const sendAudioMessage = async (audioBlob: Blob) => {
  try {
    setIsLoading(true);
    setVoiceMode(true); // Enable voice mode when audio is used

    // Log blob MIME type
    console.log("Blob MIME type:", audioBlob.type);
    console.log("currentSessionId", currentSessionId);


    // Create form data with audio
    const formData = new FormData();
    formData.append("audio", audioBlob, "recording.wav"); // dosya adı önemli!
    if (currentSessionId) {
     formData.append("session_id", currentSessionId);
       } else {
        console.warn("⚠️ currentSessionId is missing. Not sending session_id.");
     }



    // Send to Flask backend
    const response = await fetch("http://localhost:5000/speech-to-text", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Failed to convert speech to text");
    }

    const data = await response.json();

    if (data.text) {
      await sendMessage(data.text, true);
    }
  } catch (error: any) {
    toast.error("Failed to process voice message");
    console.error("Error processing voice:", error);
  } finally {
    setIsLoading(false);
  }
};


  // Convert text to speech
  const textToSpeech = async (text: string): Promise<string> => {
    try {
      const response = await fetch("http://localhost:5000/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to convert text to speech");
      }
      
      // Create a blob URL from the audio response
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      return audioUrl;
    } catch (error: any) {
      toast.error("Failed to convert text to speech");
      console.error("Error converting to speech:", error);
      throw error;
    }
  };

  // Clear current messages (used when switching sessions)
  const clearMessages = () => {
    setMessages([]);
    setCurrentSessionId(null);
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        sessions,
        currentSessionId,
        isLoading,
        voiceMode,
        createSession,
        sendMessage,
        loadSession,
        deleteSession,
        updateSessionTitle,
        clearMessages,
        sendAudioMessage,
        textToSpeech,
        setVoiceMode,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  
  return context;
};
