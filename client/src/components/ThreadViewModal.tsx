import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, X } from "lucide-react";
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
      <DialogContent className="bg-charcoal border border-sunset/20 text-white max-w-lg max-h-[80vh] overflow-hidden">
        <DialogTitle className="sr-only">Memory Thread: {thread.prompt}</DialogTitle>
        <DialogDescription className="sr-only">View and respond to this memory thread with your own experiences</DialogDescription>
        {/* Thread Header */}
        <div className="p-6 border-b border-sunset/20">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-display text-xl text-white mb-2">Memory Thread</h3>
              <p data-testid="text-thread-prompt" className="text-warm-gray">"{thread.prompt}"</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              disabled={createResponseMutation.isPending || createHeartEchoMutation.isPending}
              data-testid="button-close-thread-modal"
              className="text-warm-gray hover:text-white"
            >
              <X className="w-6 h-6" />
            </Button>
          </div>
        </div>

        {/* Memory Responses */}
        <div className="p-6 space-y-4 max-h-96 overflow-y-auto custom-scrollbar">
          {loadingResponses ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-sunset border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-warm-gray">Loading memories...</p>
            </div>
          ) : responses && responses.length > 0 ? (
            responses.map((response: Response, index: number) => (
              <div 
                key={response.id}
                data-testid={`response-${response.id}`}
                className={`p-4 bg-midnight/50 rounded-xl border-l-4 ${getBorderColor(index)}`}
              >
                <p className="text-white italic">"{response.response}"</p>
                <div className="flex items-center justify-between mt-3 text-xs text-warm-gray/60">
                  <span>{formatDistanceToNow(new Date(response.createdAt), { addSuffix: true })}</span>
                  <button 
                    onClick={() => handleHeartEcho(response.id)}
                    disabled={createHeartEchoMutation.isPending}
                    data-testid={`button-heart-response-${response.id}`}
                    className="flex items-center space-x-1 hover:text-sunset transition-colors disabled:opacity-50"
                  >
                    <Heart className="w-4 h-4" />
                    <span>{response.heartEchoCount}</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-warm-gray">No memories shared yet. Be the first to add one!</p>
            </div>
          )}
        </div>

        {/* Add Response */}
        <div className="p-6 border-t border-sunset/20">
          <div className="space-y-4">
            <Textarea
              data-testid="input-thread-response"
              placeholder="Share your memory in a beautiful phrase..."
              value={newResponse}
              onChange={(e) => setNewResponse(e.target.value)}
              disabled={createResponseMutation.isPending}
              className="w-full px-4 py-3 bg-midnight border border-sunset/30 rounded-xl text-white placeholder-warm-gray/50 focus:border-sunset focus:outline-none resize-none h-20"
            />
            <div className="flex space-x-3">
              <Button
                onClick={() => handleHeartEcho()}
                disabled={createHeartEchoMutation.isPending}
                data-testid="button-heart-thread"
                className="px-4 py-3 bg-midnight border border-sunset/30 text-sunset hover:bg-sunset/10 transition-colors"
              >
                <Heart className="w-4 h-4 mr-2" />
                Heart Echo
              </Button>
              <Button
                onClick={handleAddResponse}
                disabled={createResponseMutation.isPending || !newResponse.trim()}
                data-testid="button-add-response"
                className="flex-1 px-4 py-3 bg-gradient-to-r from-sunset to-coral text-white hover:shadow-lg hover:shadow-sunset/25"
              >
                {createResponseMutation.isPending ? "Adding..." : "Add to Thread"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
