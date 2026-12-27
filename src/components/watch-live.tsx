import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

/** Opens the livestream link the admin has marked active; renders nothing when there is none. */
export function WatchLiveButton({ className = "" }: { className?: string }) {
  const { data } = useQuery({
    queryKey: ["live-link"],
    queryFn: async () => {
      const { data, error } = await supabase.from("live_links").select("url").eq("is_active", true).limit(1).maybeSingle();
      if (error) throw error;
      return data?.url ?? null;
    },
  });
  if (!data || !/^https:\/\//i.test(data)) return null;
  return (
    <Button asChild variant="outline" className={className}>
      <a href={data} target="_blank" rel="noopener noreferrer">
        <Radio /> Watch Live
      </a>
    </Button>
  );
}
