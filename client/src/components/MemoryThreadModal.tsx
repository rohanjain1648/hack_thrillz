import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, X } from "lucide-react";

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
      <DialogContent className="bg-charcoal border border-sunset/20 text-white max-w-md">
        <DialogTitle className="sr-only">Create Memory Thread</DialogTitle>
        <DialogDescription className="sr-only">Create a new memory thread to share experiences and gather responses from others</DialogDescription>
        <div className="p-6 space-y-6">
          <div className="flex items-start justify-between">
            <div className="text-center flex-1">
              <h3 className="font-display text-2xl text-white mb-2">Create Memory Thread</h3>
              <p className="text-warm-gray/70">Ask a question that will spark beautiful memories</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              disabled={createThreadMutation.isPending}
              data-testid="button-close-memory-modal"
              className="text-warm-gray hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-warm-gray mb-2">Memory Prompt</label>
              <Textarea
                data-testid="input-memory-prompt"
                placeholder="What's your most cherished memory of this place?"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full px-4 py-3 bg-midnight border border-sunset/30 rounded-xl text-white placeholder-warm-gray/50 focus:border-sunset focus:outline-none resize-none h-24"
                disabled={createThreadMutation.isPending}
              />
            </div>
            
            <div className="flex items-center space-x-3 p-3 bg-midnight/50 rounded-xl">
              <MapPin className="w-5 h-5 text-sunset" />
              <span className="text-warm-gray text-sm">
                {userLocation 
                  ? `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}`
                  : "Location not available"
                }
              </span>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={createThreadMutation.isPending}
              data-testid="button-cancel-memory"
              className="flex-1 px-4 py-3 text-warm-gray border border-warm-gray/30 hover:bg-warm-gray/10"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createThreadMutation.isPending || !prompt.trim()}
              data-testid="button-create-thread"
              className="flex-1 px-4 py-3 bg-gradient-to-r from-sunset to-coral text-white hover:shadow-lg hover:shadow-sunset/25"
            >
              {createThreadMutation.isPending ? "Creating..." : "Create Thread"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
