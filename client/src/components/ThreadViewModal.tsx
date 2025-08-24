import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, X, MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Thread {
  id: string;
  prompt: string;
  latitude: number;
  longitude: number;
  locationName?: string;
  responseCount: number;
  heartEchoCount: number;
  createdAt: string;
}

interface Response {
  id: string;
  threadId: string;
  response: string;
  userId: string;
  createdAt: string;
  heartEchoCount: number;
}

interface ThreadViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  thread: Thread | null;
  userId?: string;
}

export default function ThreadViewModal({ 
  isOpen, 
  onClose, 
  thread, 
  userId 
}: ThreadViewModalProps) {
  const [newResponse, setNewResponse] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch responses for the thread
  const { data: responses, isLoading: loadingResponses } = useQuery<Response[]>({
    queryKey: [`/api/threads/${thread?.id}/responses`],
    enabled: !!thread?.id && isOpen,
  });

  const createResponseMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', `/api/threads/${thread?.id}/responses`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Response Added",
        description: "Your memory has been added to the thread.",
      });
      queryClient.invalidateQueries({ 
        queryKey: [`/api/threads/${thread?.id}/responses`] 
      });
      if (thread) {
        queryClient.invalidateQueries({ 
          queryKey: [`/api/threads/nearby?lat=${thread.latitude}&lng=${thread.longitude}`] 
        });
      }
      setNewResponse("");
    },
    onError: () => {
      toast({
        title: "Failed to Add Response",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const createHeartEchoMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/heart-echoes', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Heart Echo Sent",
        description: "Your heart echo ripples across the city.",
      });
      queryClient.invalidateQueries({ 
        queryKey: [`/api/threads/${thread?.id}/responses`] 
      });
    },
    onError: () => {
      toast({
        title: "Failed to Send Heart Echo",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleAddResponse = () => {
    if (!newResponse.trim()) {
      toast({
        title: "Response Required",
        description: "Please enter a response.",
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

    createResponseMutation.mutate({
      response: newResponse.trim(),
      userId
    });
  };

  const handleHeartEcho = (responseId?: string) => {
    if (!userId || !thread) {
      toast({
        title: "Authentication Required",
        description: "Please refresh the page and try again.",
        variant: "destructive"
      });
      return;
    }

    createHeartEchoMutation.mutate({
      threadId: thread.id,
      responseId,
      userId,
      latitude: thread.latitude,
      longitude: thread.longitude
    });
  };

  const handleClose = () => {
    if (!createResponseMutation.isPending && !createHeartEchoMutation.isPending) {
      setNewResponse("");
      onClose();
    }
  };

  if (!thread) return null;

  const getBorderColor = (index: number) => {
    const colors = ['border-sunset/40', 'border-coral/40', 'border-amber/40'];
    return colors[index % colors.length];
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="glass-strong border border-glass-border text-white max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl">
        <DialogTitle className="sr-only">Memory Thread: {thread.prompt}</DialogTitle>
        <DialogDescription className="sr-only">View and respond to this memory thread with your own experiences</DialogDescription>
        
        {/* Enhanced Thread Header */}
        <div className="p-8 border-b border-glass-border relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-sunset/5 via-coral/5 to-purple/5" />
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-sunset via-coral to-purple rounded-2xl flex items-center justify-center animate-glow">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                disabled={createResponseMutation.isPending || createHeartEchoMutation.isPending}
                data-testid="button-close-thread-modal"
                className="btn-glass p-2 rounded-xl hover-lift"
              >
                <X className="w-5 h-5 text-warm-gray" />
              </Button>
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-gradient-magical mb-3">Memory Thread</h3>
              <p data-testid="text-thread-prompt" className="text-xl text-warm-gray/90 italic leading-relaxed">"{thread.prompt}"</p>
            </div>
          </div>
        </div>

        {/* Enhanced Memory Responses */}
        <div className="p-8 space-y-6 max-h-96 overflow-y-auto custom-scrollbar">
          {loadingResponses ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-3 border-sunset/30 border-t-sunset rounded-full animate-spin mx-auto mb-4" />
              <p className="text-warm-gray text-lg font-light">Loading memories...</p>
            </div>
          ) : responses && responses.length > 0 ? (
            responses.map((response: Response, index: number) => (
              <div 
                key={response.id}
                data-testid={`response-${response.id}`}
                className="memory-card p-6 hover-lift animate-scale-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex items-start space-x-4">
                  <div className={`w-1 h-16 rounded-full bg-gradient-to-b ${
                    index % 3 === 0 ? 'from-sunset to-coral' : 
                    index % 3 === 1 ? 'from-coral to-purple' : 
                    'from-purple to-sunset'
                  }`} />
                  <div className="flex-1">
                    <p className="text-white text-lg italic leading-relaxed mb-4">"{response.response}"</p>
                    <div className="flex items-center justify-between">
                      <span className="text-warm-gray/70 text-sm font-light">
                        {formatDistanceToNow(new Date(response.createdAt), { addSuffix: true })}
                      </span>
                      <button 
                        onClick={() => handleHeartEcho(response.id)}
                        disabled={createHeartEchoMutation.isPending}
                        data-testid={`button-heart-response-${response.id}`}
                        className="btn-glass px-3 py-2 rounded-xl hover-lift group flex items-center space-x-2"
                      >
                        <Heart className="w-4 h-4 text-warm-gray group-hover:text-sunset transition-colors" />
                        <span className="text-sm font-medium">{response.heartEchoCount}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gradient-to-br from-sunset/20 to-coral/20 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <MessageCircle className="w-8 h-8 text-warm-gray/50" />
              </div>
              <p className="text-warm-gray/70 text-lg font-light">No memories shared yet.</p>
              <p className="text-warm-gray/50 text-sm mt-2">Be the first to add one!</p>
            </div>
          )}
        </div>

        {/* Enhanced Add Response */}
        <div className="p-8 border-t border-glass-border bg-gradient-to-t from-charcoal/30 to-transparent">
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="block text-lg font-medium text-warm-gray">Share Your Memory</label>
              <Textarea
                data-testid="input-thread-response"
                placeholder="Share your memory in a beautiful phrase..."
                value={newResponse}
                onChange={(e) => setNewResponse(e.target.value)}
                disabled={createResponseMutation.isPending}
                className="w-full px-6 py-4 glass border border-glass-border rounded-2xl text-white placeholder-warm-gray/60 focus:border-sunset focus:outline-none resize-none h-24 text-lg font-light transition-all duration-300"
              />
            </div>
            
            <div className="flex space-x-4">
              <Button
                onClick={() => handleHeartEcho()}
                disabled={createHeartEchoMutation.isPending}
                data-testid="button-heart-thread"
                className="btn-glass px-6 py-3 hover-lift group flex items-center space-x-2"
              >
                <Heart className="w-5 h-5 text-warm-gray group-hover:text-sunset transition-colors" />
                <span className="font-medium">Heart Echo</span>
              </Button>
              <Button
                onClick={handleAddResponse}
                disabled={createResponseMutation.isPending || !newResponse.trim()}
                data-testid="button-add-response"
                className="flex-1 btn-magical px-6 py-3 text-white font-medium hover-lift"
              >
                {createResponseMutation.isPending ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Adding...</span>
                  </div>
                ) : (
                  "Add to Thread"
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
