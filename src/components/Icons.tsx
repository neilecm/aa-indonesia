import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Film,
  Globe,
  Image as ImageIcon,
  Library,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Pin,
  Search,
  Server,
  Share2,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from "lucide-react";
import { buildWhatsAppDirectUrl } from "@/lib/whatsapp";

/**
 * Minimalist rounded-stroke WhatsApp icon matching Google Gemini's clean iconography.
 */
export function WhatsAppIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 20l1.4-4.1A8.5 8.5 0 1 1 8.1 19.6L3 20z" />
      <path d="M9.4 8.9c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.1-.2.3-.1.5.4.8 1.2 1.6 2 2 .2.1.4 0 .5-.1l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.4.7-.5.3-1.4.5-2.6 0-1.6-.6-3.3-2.3-3.9-3.9-.5-1.2-.3-2.1 0-2.6z" />
    </svg>
  );
}

/**
 * Clickable minimalist WhatsApp Web pill for any phone number.
 */
export function WhatsAppLink({
  phone,
  label,
  prefill,
  className = "",
}: {
  phone: string;
  label?: string;
  prefill?: string;
  className?: string;
}) {
  return (
    <a
      href={buildWhatsAppDirectUrl(phone, prefill)}
      target="_blank"
      rel="noreferrer"
      title={`Chat on WhatsApp (${phone})`}
      className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/75 px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 ${className}`}
    >
      <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
      <span>{label ?? phone}</span>
    </a>
  );
}

/**
 * Maps community slugs to minimalist stroke icons instead of emojis.
 */
export function CommunityGlyph({
  slug,
  className = "h-4 w-4 text-[#0b57d0]",
}: {
  slug?: string;
  className?: string;
}) {
  switch (slug) {
    case "jakarta-fellowship":
      return <Building2 strokeWidth={1.75} className={className} />;
    case "big-book-study":
      return <BookOpen strokeWidth={1.75} className={className} />;
    case "newcomers-corner":
      return <Sprout strokeWidth={1.75} className={className} />;
    case "book-club":
      return <Library strokeWidth={1.75} className={className} />;
    case "indonesia-loners":
      return <Compass strokeWidth={1.75} className={className} />;
    default:
      return <Users strokeWidth={1.75} className={className} />;
  }
}

export {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Film,
  Globe,
  ImageIcon,
  Library,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Pin,
  Search,
  Server,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  X,
};
