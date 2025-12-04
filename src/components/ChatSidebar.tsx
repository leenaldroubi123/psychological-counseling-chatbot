import { useState } from "react";
import { useChat } from "@/contexts/ChatContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, Plus, Search, Trash2, MoreVertical, Edit } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ChatSidebar = () => {
  const { sessions, loadSession, createSession, currentSessionId, deleteSession, updateSessionTitle } = useChat();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const handleNewChat = async () => {
    try {
      await createSession(""); // Pass an empty string as the initial content
    } catch (error) {
      console.error("Error creating new chat:", error);
    }
  };

  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setDeleteDialogOpen(true);
  };

  const handleRename = (sessionId: string, currentTitle: string) => {
    setSelectedSessionId(sessionId);
    setNewTitle(currentTitle);
    setRenameDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (selectedSessionId) {
      await deleteSession(selectedSessionId);
      setDeleteDialogOpen(false);
      setSelectedSessionId(null);
    }
  };

  const confirmRename = async () => {
    if (selectedSessionId && newTitle.trim()) {
      await updateSessionTitle(selectedSessionId, newTitle.trim());
      setRenameDialogOpen(false);
      setSelectedSessionId(null);
      setNewTitle("");
    }
  };

  return (
    <>
      <div className="w-64 border-r bg-background h-full flex flex-col fixed">
        {/* New Chat Button */}
        <div className="p-4 border-b sticky top-0 bg-background z-10">
          <Button onClick={handleNewChat} className="w-full justify-start gap-2 mb-3">
            <Plus className="h-4 w-4" />
            {t("newChat")}
          </Button>
          
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredSessions.map((session) => (
            <ContextMenu key={session.id}>
              <ContextMenuTrigger>
                <div
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer hover:bg-accent transition-colors mb-1 group ${
                    session.id === currentSessionId ? "bg-accent" : ""
                  }`}
                  onClick={() => loadSession(session.id)}
                >
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{session.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(session.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        handleRename(session.id, session.title);
                      }}>
                        <Edit className="h-4 w-4 mr-2" />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(session.id);
                        }}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem onClick={() => handleRename(session.id, session.title)}>
                  Rename
                </ContextMenuItem>
                <ContextMenuItem 
                  onClick={() => handleDelete(session.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          ))}
          
          {filteredSessions.length === 0 && searchTerm && (
            <div className="text-center text-muted-foreground text-sm p-4">
              No conversations found
            </div>
          )}
          
          {sessions.length === 0 && !searchTerm && (
            <div className="text-center text-muted-foreground text-sm p-4">
              No conversations yet
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Conversation</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this conversation? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Conversation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Enter new title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  confirmRename();
                }
              }}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={confirmRename} disabled={!newTitle.trim()}>
                Rename
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ChatSidebar;