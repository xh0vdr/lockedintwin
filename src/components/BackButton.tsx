import { useCanGoBack, useRouter, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** History first; a fresh direct link still has a predictable exit. */
export function BackButton({ fallback = "/circle" }: { fallback?: "/" | "/circle" | "/drops" | "/messages" | "/profile"}) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  if (!canGoBack) return <Button asChild variant="outline" size="icon"><Link to={fallback} aria-label="Back"><ArrowLeft /></Link></Button>;
  return <Button variant="outline" size="icon" aria-label="Back" onClick={() => router.history.back()}><ArrowLeft /></Button>;
}