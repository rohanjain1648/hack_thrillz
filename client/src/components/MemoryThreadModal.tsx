import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, X, Plus } from "lucide-react";

interface Location {
  latitude: number;
  longitude: number;
}

interface MemoryThreadModalProps {
  isOpen: boolean;
  onClose: () => void;
  userLocation: Location | null;
  userId?: string;
}

export default function MemoryThreadModal({ 
  isOpen, 
  onClose, 
  userLocation, 
  userId 
}: MemoryThreadModalProps) {
  const [prompt, setPrompt] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createThreadMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/threads', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Memory Thread Created",
        description: "Your memory prompt has been shared with the world.",
      });
      if (userLocation) {
        queryClient.invalidateQueries({ 
          queryKey: [`/api/threads/nearby?lat=${userLocation.latitude}&lng=${userLocation.longitude}`] 
        });
      }
      setPrompt("");
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Creation Failed",
        description: "Failed to create memory thread. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = () => {
    if (!prompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please enter a memory prompt.",
        variant: "destructive"
      });
      return;
    }

    if (!userLocation) {
      toast({
        title: "Location Required",
        description: "Location access is required to create memory threads.",
        variant: "destructive"
      });
      return;
    }

    if (!userId) {
      toast({
        title: "Authentication Required",
        description: "Please refresh the page and try again.",
        variant: "destructive"
      });
      return;
    }

    createThreadMutation.mutate({
      prompt: prompt.trim(),
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      locationName: "Current Location", // Could be enhanced with reverse geocoding
      userId
    });
  };

  const handleClose = () => {
    if (!createThreadMutation.isPending) {
      setPrompt("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="glass-strong border border-glass-border text-white max-w-lg shadow-2xl">
        <DialogTitle className="sr-only">Create Memory Thread</DialogTitle>
        <DialogDescription className="sr-only">Create a new memory thread to share experiences and gather responses from others</DialogDescription>
        <div className="p-8 space-y-8">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-sunset via-coral to-purple rounded-3xl flex items-center justify-center mx-auto animate-glow">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="font-display text-3xl font-bold text-gradient-magical mb-3">Create Memory Thread</h3>
              <p className="text-warm-gray/80 text-lg font-light">Ask a question that will spark beautiful memories</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="block text-lg font-medium text-warm-gray">Memory Prompt</label>
              <Textarea
                data-testid="input-memory-prompt"
                placeholder="What's your most cherished memory of this place?"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full px-6 py-4 glass border border-glass-border rounded-2xl text-white placeholder-warm-gray/60 focus:border-sunset focus:outline-none resize-none h-32 text-lg font-light transition-all duration-300"
                disabled={createThreadMutation.isPending}
              />
            </div>
            
            <div className="memory-card p-4 flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-sunset to-coral rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-warm-gray text-sm font-medium">Current Location</p>
                <p className="text-warm-gray/70 text-xs font-mono">
                  {userLocation 
                    ? `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}`
                    : "Location not available"
                  }
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={createThreadMutation.isPending}
              data-testid="button-cancel-memory"
              className="flex-1 btn-glass px-6 py-4 text-warm-gray hover-lift"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createThreadMutation.isPending || !prompt.trim()}
              data-testid="button-create-thread"
              className="flex-1 btn-magical px-6 py-4 text-white font-medium text-lg hover-lift"
            >
              {createThreadMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating...</span>
                </div>
              ) : (
                "Create Thread"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
