
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Globe, Moon, Sun } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const profileSchema = z.object({
  firstName: z.string().min(2, { message: "First name must be at least 2 characters" }),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters" }),
  age: z.coerce.number().int().min(18, { message: "You must be at least 18 years old" }),
});

const Profile = () => {
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();

  const texts = {
    en: {
      profile: "Your Profile",
      description: "View and edit your personal information",
      firstName: "First Name",
      lastName: "Last Name",
      age: "Age",
      update: "Update Profile",
      back: "Back to Chat",
      logout: "Log Out",
      success: "Profile updated successfully!",
      error: "Failed to update profile. Please try again."
    },
    tr: {
      profile: "Profiliniz",
      description: "Kişisel bilgilerinizi görüntüleyin ve düzenleyin",
      firstName: "Ad",
      lastName: "Soyad",
      age: "Yaş",
      update: "Profili Güncelle",
      back: "Sohbete Dön",
      logout: "Çıkış Yap",
      success: "Profil başarıyla güncellendi!",
      error: "Profil güncellenemedi. Lütfen tekrar deneyin."
    },
    ar: {
      profile: "ملفك الشخصي",
      description: "عرض وتعديل معلوماتك الشخصية",
      firstName: "الاسم الأول",
      lastName: "اسم العائلة",
      age: "العمر",
      update: "تحديث الملف الشخصي",
      back: "العودة إلى الدردشة",
      logout: "تسجيل الخروج",
      success: "تم تحديث الملف الشخصي بنجاح!",
      error: "فشل تحديث الملف الشخصي. يرجى المحاولة مرة أخرى."
    }
  };

  const currentText = texts[language];

  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      age: undefined,
    },
  });

  // Fetch current user data
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      
      if (data.user) {
        setUser(data.user);
        
        // Populate form with user metadata
        form.reset({
          firstName: data.user.user_metadata.first_name || "",
          lastName: data.user.user_metadata.last_name || "",
          age: data.user.user_metadata.age || undefined,
        });
      } else {
        navigate("/auth");
      }
    };

    fetchUser();
  }, [navigate]);

  const handleThemeToggle = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleUpdateProfile = async (data: z.infer<typeof profileSchema>) => {
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          first_name: data.firstName,
          last_name: data.lastName,
          age: data.age,
        },
      });

      if (error) throw error;

      toast.success(currentText.success);
    } catch (error: any) {
      toast.error(error.message || currentText.error);
      console.error("Profile update error:", error);
    }
  };

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/auth");
    } catch (error: any) {
      toast.error(error.message || "Failed to log out. Please try again.");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="container mx-auto max-w-4xl pt-8">
        <div className="flex justify-end mb-4 gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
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
          
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={handleThemeToggle}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </Button>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{currentText.profile}</CardTitle>
            <CardDescription>{currentText.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleUpdateProfile)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{currentText.firstName}</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{currentText.lastName}</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{currentText.age}</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-center mt-4">
                  <Button type="submit">{currentText.update}</Button>
                </div>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => navigate("/chat")}>{currentText.back}</Button>
            <Button variant="destructive" onClick={handleSignOut}>{currentText.logout}</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
